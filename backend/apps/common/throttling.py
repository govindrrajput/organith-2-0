from rest_framework.throttling import AnonRateThrottle, SimpleRateThrottle


class LoginRateThrottle(SimpleRateThrottle):
    scope = "login"

    def get_cache_key(self, request, view):
        ident = self.get_ident(request)
        email = ""
        if isinstance(request.data, dict):
            email = str(request.data.get("email", "")).strip().lower()
        return self.cache_format % {"scope": self.scope, "ident": f"{ident}:{email}"}


class RegisterRateThrottle(AnonRateThrottle):
    scope = "register"


class ResendVerifyRateThrottle(SimpleRateThrottle):
    scope = "resend_verify"

    def get_cache_key(self, request, view):
        ident = self.get_ident(request)
        email = str(request.data.get("email", "")).strip().lower() if isinstance(request.data, dict) else ""
        return self.cache_format % {"scope": self.scope, "ident": f"{ident}:{email}"}


class PasswordResetRateThrottle(AnonRateThrottle):
    scope = "password_reset"


class SearchRateThrottle(AnonRateThrottle):
    scope = "search"
