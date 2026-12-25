from django.conf import settings
from django.contrib.auth import authenticate
from django.utils import timezone
from rest_framework import generics, permissions, status, views
from rest_framework.response import Response
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from apps.cart.services import merge_guest_cart_into_user
from apps.common.audit import log_audit
from apps.common.throttling import (
    LoginRateThrottle,
    PasswordResetRateThrottle,
    RegisterRateThrottle,
    ResendVerifyRateThrottle,
)
import hmac

from apps.notifications.services import (
    send_login_otp_email,
    send_password_reset_email,
    send_verification_email,
    send_welcome_email,
)

from .models import Address, EmailVerification, LoginOTP, PasswordResetToken, User, UserProfile, hash_token
from .serializers import (
    AddressSerializer,
    EmailOnlySerializer,
    LoginSerializer,
    ProfileUpdateSerializer,
    RegisterSerializer,
    ResetPasswordSerializer,
    UserSerializer,
    VerifyEmailSerializer,
)


def set_auth_cookies(response, access_token: str, refresh_token: str):
    response.set_cookie(
        key=settings.JWT_ACCESS_COOKIE,
        value=access_token,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,
        max_age=int(settings.SIMPLE_JWT["ACCESS_TOKEN_LIFETIME"].total_seconds()),
        path="/",
    )
    response.set_cookie(
        key=settings.JWT_REFRESH_COOKIE,
        value=refresh_token,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,
        max_age=int(settings.SIMPLE_JWT["REFRESH_TOKEN_LIFETIME"].total_seconds()),
        path="/",
    )


def clear_auth_cookies(response):
    response.delete_cookie(settings.JWT_ACCESS_COOKIE, path="/")
    response.delete_cookie(settings.JWT_REFRESH_COOKIE, path="/")


class RegisterView(views.APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [RegisterRateThrottle]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"]

        # Anti-enumeration: always return a generic success response.
        existing = User.objects.filter(email=email).first()
        if existing:
            if not existing.is_email_verified:
                _, raw_token = EmailVerification.issue(existing)
                send_verification_email(existing, raw_token)
            return Response(
                {
                    "message": "If this email is eligible, a verification link has been sent to your inbox.",
                },
                status=status.HTTP_201_CREATED,
            )

        user = serializer.save()
        _, raw_token = EmailVerification.issue(user)
        send_welcome_email(user)
        send_verification_email(user, raw_token)
        log_audit(user, "USER_REGISTERED", "User", user.id, {"email": user.email}, request)
        return Response(
            {
                "message": "If this email is eligible, a verification link has been sent to your inbox.",
                "verification_required": True,
            },
            status=status.HTTP_201_CREATED,
        )


class VerifyEmailView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = VerifyEmailSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        token_hash = hash_token(serializer.validated_data["token"])
        record = EmailVerification.objects.select_related("user").filter(token_hash=token_hash).first()
        if not record:
            return Response(
                {"error": True, "message": "Invalid or expired verification link."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if record.user.is_email_verified:
            return Response({"message": "Your email is already verified. You can sign in now."})
        if not record.is_valid:
            return Response(
                {"error": True, "message": "Invalid or expired verification link."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        record.used_at = timezone.now()
        record.save(update_fields=["used_at"])
        record.user.is_email_verified = True
        record.user.save(update_fields=["is_email_verified"])
        log_audit(record.user, "EMAIL_VERIFIED", "User", record.user.id, {}, request)
        return Response({"message": "Your email has been verified successfully. You can now sign in."})


class ResendVerificationView(views.APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ResendVerifyRateThrottle]

    def post(self, request):
        serializer = EmailOnlySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = User.objects.filter(email=serializer.validated_data["email"]).first()
        if user and not user.is_email_verified:
            _, raw_token = EmailVerification.issue(user)
            send_verification_email(user, raw_token)
        return Response(
            {"message": "If an unverified account matches that email, a new verification link has been sent."}
        )


class LoginView(views.APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [LoginRateThrottle]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"].strip().lower()
        password = serializer.validated_data["password"]
        user = authenticate(request, username=email, password=password)
        if not user or not user.is_active:
            log_audit(None, "LOGIN_FAILED", "User", "", {"email": email}, request)
            return Response(
                {"error": True, "message": "Invalid email or password."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        refresh = RefreshToken.for_user(user)
        access = str(refresh.access_token)
        refresh_str = str(refresh)

        # Merge guest cart if session key provided
        session_key = request.headers.get("X-Session-Key") or request.data.get("session_key")
        if session_key:
            merge_guest_cart_into_user(session_key, user)

        log_audit(user, "USER_LOGIN", "User", user.id, {}, request)
        response = Response({"user": UserSerializer(user).data, "message": "Signed in successfully."})
        set_auth_cookies(response, access, refresh_str)
        return response


class LogoutView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        raw_refresh = request.COOKIES.get(settings.JWT_REFRESH_COOKIE)
        if raw_refresh:
            try:
                token = RefreshToken(raw_refresh)
                token.blacklist()
            except TokenError:
                pass
        if request.user and request.user.is_authenticated:
            log_audit(request.user, "USER_LOGOUT", "User", request.user.id, {}, request)
        response = Response({"message": "Signed out successfully."})
        clear_auth_cookies(response)
        return response


class CookieTokenRefreshView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        raw_refresh = request.COOKIES.get(settings.JWT_REFRESH_COOKIE)
        if not raw_refresh:
            return Response({"error": True, "message": "Refresh token missing."}, status=status.HTTP_401_UNAUTHORIZED)
        try:
            old_refresh = RefreshToken(raw_refresh)
            user_id = old_refresh.get("user_id")
            user = User.objects.filter(id=user_id, is_active=True).first()
            if not user:
                raise TokenError("User inactive")
            if settings.SIMPLE_JWT.get("ROTATE_REFRESH_TOKENS"):
                old_refresh.blacklist()
                new_refresh = RefreshToken.for_user(user)
            else:
                new_refresh = old_refresh
            access = str(new_refresh.access_token)
            response = Response({"user": UserSerializer(user).data})
            set_auth_cookies(response, access, str(new_refresh))
            return response
        except TokenError:
            response = Response(
                {"error": True, "message": "Session expired. Please sign in again."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
            clear_auth_cookies(response)
            return response


class ForgotPasswordView(views.APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [PasswordResetRateThrottle]

    def post(self, request):
        serializer = EmailOnlySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = User.objects.filter(email=serializer.validated_data["email"], is_active=True).first()
        if user:
            _, raw_token = PasswordResetToken.issue(user)
            send_password_reset_email(user, raw_token)
            log_audit(user, "PASSWORD_RESET_REQUESTED", "User", user.id, {}, request)
        return Response(
            {"message": "If an account matches that email, a password reset link has been sent."}
        )


class ResetPasswordView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = ResetPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        token_hash = hash_token(serializer.validated_data["token"])
        record = PasswordResetToken.objects.select_related("user").filter(token_hash=token_hash).first()
        if not record or not record.is_valid:
            return Response(
                {"error": True, "message": "Invalid or expired reset link."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        user = record.user
        user.set_password(serializer.validated_data["password"])
        user.save(update_fields=["password"])
        record.used_at = timezone.now()
        record.save(update_fields=["used_at"])
        log_audit(user, "PASSWORD_RESET_COMPLETED", "User", user.id, {}, request)
        return Response({"message": "Password updated successfully. You may now sign in."})


class ProfileView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)

    def patch(self, request):
        serializer = ProfileUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        user = request.user
        if "full_name" in data:
            user.full_name = data["full_name"].strip()
        if "mobile_number" in data:
            user.mobile_number = data["mobile_number"].strip()
        user.save()
        profile, _ = UserProfile.objects.get_or_create(user=user)
        for field in ("date_of_birth", "preferred_language", "marketing_opt_in"):
            if field in data:
                setattr(profile, field, data[field])
        profile.save()
        return Response(UserSerializer(user).data)


class RequestLoginOTPView(views.APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [LoginRateThrottle]

    def post(self, request):
        serializer = EmailOnlySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"]
        user = User.objects.filter(email=email, is_active=True).first()
        if user:
            _, raw_otp = LoginOTP.issue(user)
            send_login_otp_email(user, raw_otp)
            log_audit(user, "LOGIN_OTP_REQUESTED", "User", user.id, {}, request)
        return Response(
            {"message": "If an account exists for this email, a 6-digit OTP has been sent to your inbox."}
        )


class VerifyLoginOTPView(views.APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [LoginRateThrottle]

    def post(self, request):
        email = str(request.data.get("email", "")).strip().lower()
        otp = str(request.data.get("otp", "")).strip()
        if not email or len(otp) != 6 or not otp.isdigit():
            return Response(
                {"error": True, "message": "Please enter a valid email and 6-digit OTP."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        user = User.objects.filter(email=email, is_active=True).first()
        if not user:
            return Response({"error": True, "message": "Invalid or expired OTP."}, status=status.HTTP_401_UNAUTHORIZED)

        record = LoginOTP.objects.filter(user=user, used_at__isnull=True).order_by("-created_at").first()
        if not record or not record.is_valid:
            return Response({"error": True, "message": "Invalid or expired OTP."}, status=status.HTTP_401_UNAUTHORIZED)

        expected = hash_token(f"{user.email}:{otp}")
        if not hmac.compare_digest(record.code_hash, expected):
            record.attempts += 1
            record.save(update_fields=["attempts"])
            return Response({"error": True, "message": "Invalid OTP. Please try again."}, status=status.HTTP_401_UNAUTHORIZED)

        record.used_at = timezone.now()
        record.save(update_fields=["used_at"])
        if not user.is_email_verified:
            user.is_email_verified = True
            user.save(update_fields=["is_email_verified"])

        refresh = RefreshToken.for_user(user)
        session_key = request.headers.get("X-Session-Key") or request.data.get("session_key")
        if session_key:
            merge_guest_cart_into_user(session_key, user)

        log_audit(user, "USER_LOGIN_OTP", "User", user.id, {}, request)
        response = Response({"user": UserSerializer(user).data, "message": "Signed in successfully."})
        set_auth_cookies(response, str(refresh.access_token), str(refresh))
        return response


class AddressListCreateView(generics.ListCreateAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = AddressSerializer

    def get_queryset(self):
        return Address.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class AddressDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = AddressSerializer

    def get_queryset(self):
        return Address.objects.filter(user=self.request.user)
