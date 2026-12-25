from django.urls import path

from .views import (
    CookieTokenRefreshView,
    ForgotPasswordView,
    LoginView,
    LogoutView,
    RegisterView,
    RequestLoginOTPView,
    ResendVerificationView,
    ResetPasswordView,
    VerifyEmailView,
    VerifyLoginOTPView,
)

urlpatterns = [
    path("register/", RegisterView.as_view(), name="auth-register"),
    path("login/", LoginView.as_view(), name="auth-login"),
    path("otp/request/", RequestLoginOTPView.as_view(), name="auth-otp-request"),
    path("otp/verify/", VerifyLoginOTPView.as_view(), name="auth-otp-verify"),
    path("logout/", LogoutView.as_view(), name="auth-logout"),
    path("token/refresh/", CookieTokenRefreshView.as_view(), name="auth-refresh"),
    path("verify-email/", VerifyEmailView.as_view(), name="auth-verify-email"),
    path("resend-verification/", ResendVerificationView.as_view(), name="auth-resend-verification"),
    path("forgot-password/", ForgotPasswordView.as_view(), name="auth-forgot-password"),
    path("reset-password/", ResetPasswordView.as_view(), name="auth-reset-password"),
]
