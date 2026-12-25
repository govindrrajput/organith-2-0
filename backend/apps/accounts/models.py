import hashlib
import secrets
from datetime import timedelta

from django.contrib.auth.base_user import AbstractBaseUser, BaseUserManager
from django.contrib.auth.models import PermissionsMixin
from django.db import models
from django.utils import timezone

from apps.common.models import TimeStampedModel


class RoleChoices(models.TextChoices):
    CUSTOMER = "CUSTOMER", "Customer"
    ADMIN = "ADMIN", "Admin"
    MANAGER = "MANAGER", "Manager"
    INVENTORY_MANAGER = "INVENTORY_MANAGER", "Inventory Manager"
    ORDER_MANAGER = "ORDER_MANAGER", "Order Manager"


class Role(models.Model):
    code = models.CharField(max_length=32, unique=True, choices=RoleChoices.choices)
    name = models.CharField(max_length=64)
    description = models.TextField(blank=True, default="")

    def __str__(self):
        return self.name


class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("Email address is required.")
        email = self.normalize_email(email).lower()
        role = extra_fields.pop("role", None)
        if role is None:
            role, _ = Role.objects.get_or_create(
                code=RoleChoices.CUSTOMER,
                defaults={"name": "Customer", "description": "Standard storefront customer."},
            )
        user = self.model(email=email, role=role, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        UserProfile.objects.get_or_create(user=user)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        admin_role, _ = Role.objects.get_or_create(
            code=RoleChoices.ADMIN,
            defaults={"name": "Admin", "description": "Full platform administrator."},
        )
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("is_active", True)
        extra_fields.setdefault("is_email_verified", True)
        extra_fields.setdefault("role", admin_role)
        return self.create_user(email, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin, TimeStampedModel):
    email = models.EmailField(unique=True, db_index=True)
    full_name = models.CharField(max_length=150)
    mobile_number = models.CharField(max_length=20, blank=True, default="")
    role = models.ForeignKey(Role, on_delete=models.PROTECT, related_name="users")
    is_email_verified = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    terms_accepted_at = models.DateTimeField(null=True, blank=True)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["full_name"]

    objects = UserManager()

    @property
    def role_code(self):
        return self.role.code if self.role_id else RoleChoices.CUSTOMER

    def __str__(self):
        return f"{self.full_name} <{self.email}>"


class UserProfile(TimeStampedModel):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile")
    date_of_birth = models.DateField(null=True, blank=True)
    preferred_language = models.CharField(max_length=16, default="en")
    marketing_opt_in = models.BooleanField(default=False)

    def __str__(self):
        return f"Profile({self.user.email})"


class Address(TimeStampedModel):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="addresses")
    label = models.CharField(max_length=40, default="Home")
    recipient_name = models.CharField(max_length=150)
    phone = models.CharField(max_length=20)
    line1 = models.CharField(max_length=255)
    line2 = models.CharField(max_length=255, blank=True, default="")
    city = models.CharField(max_length=100)
    state = models.CharField(max_length=100)
    postal_code = models.CharField(max_length=12)
    country = models.CharField(max_length=80, default="India")
    is_default = models.BooleanField(default=False)

    class Meta:
        ordering = ["-is_default", "-updated_at"]

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        if self.is_default:
            Address.objects.filter(user=self.user).exclude(pk=self.pk).update(is_default=False)

    def to_snapshot(self):
        return {
            "label": self.label,
            "recipient_name": self.recipient_name,
            "phone": self.phone,
            "line1": self.line1,
            "line2": self.line2,
            "city": self.city,
            "state": self.state,
            "postal_code": self.postal_code,
            "country": self.country,
        }

    def __str__(self):
        return f"{self.label} — {self.recipient_name}, {self.city}"


def hash_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


class EmailVerification(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="email_verifications")
    token_hash = models.CharField(max_length=64, unique=True, db_index=True)
    expires_at = models.DateTimeField()
    used_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    @classmethod
    def issue(cls, user, ttl_hours=24):
        raw_token = secrets.token_urlsafe(32)
        cls.objects.filter(user=user, used_at__isnull=True).update(used_at=timezone.now())
        record = cls.objects.create(
            user=user,
            token_hash=hash_token(raw_token),
            expires_at=timezone.now() + timedelta(hours=ttl_hours),
        )
        return record, raw_token

    @property
    def is_valid(self):
        return self.used_at is None and self.expires_at > timezone.now()


class PasswordResetToken(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="password_reset_tokens")
    token_hash = models.CharField(max_length=64, unique=True, db_index=True)
    expires_at = models.DateTimeField()
    used_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    @classmethod
    def issue(cls, user, ttl_minutes=60):
        raw_token = secrets.token_urlsafe(32)
        cls.objects.filter(user=user, used_at__isnull=True).update(used_at=timezone.now())
        record = cls.objects.create(
            user=user,
            token_hash=hash_token(raw_token),
            expires_at=timezone.now() + timedelta(minutes=ttl_minutes),
        )
        return record, raw_token

    @property
    def is_valid(self):
        return self.used_at is None and self.expires_at > timezone.now()


class LoginOTP(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="login_otps")
    code_hash = models.CharField(max_length=64, db_index=True)
    expires_at = models.DateTimeField()
    attempts = models.PositiveSmallIntegerField(default=0)
    used_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    @classmethod
    def issue(cls, user, ttl_minutes=10):
        raw_otp = f"{secrets.randbelow(1_000_000):06d}"
        cls.objects.filter(user=user, used_at__isnull=True).update(used_at=timezone.now())
        record = cls.objects.create(
            user=user,
            code_hash=hash_token(f"{user.email}:{raw_otp}"),
            expires_at=timezone.now() + timedelta(minutes=ttl_minutes),
        )
        return record, raw_otp

    @property
    def is_valid(self):
        return self.used_at is None and self.attempts < 5 and self.expires_at > timezone.now()
