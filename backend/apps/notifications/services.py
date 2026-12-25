import json
import logging
import threading
import urllib.error
import urllib.request

from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string
from django.utils import timezone
from django.utils.html import strip_tags

from .models import EmailLog

logger = logging.getLogger(__name__)


def _parse_sender(raw_from: str):
    """Parse 'Organith <email@domain.com>' into (name, email)."""
    if "<" in raw_from and ">" in raw_from:
        name = raw_from.split("<", 1)[0].strip().strip('"') or "Organith"
        email = raw_from.split("<", 1)[1].split(">", 1)[0].strip()
        return name, email
    return "Organith", raw_from.strip()


def _deliver_email(log_id, recipient, subject, html_body, text_body, event_type):
    try:
        brevo_key = getattr(settings, "BREVO_API_KEY", "").strip()
        resend_key = getattr(settings, "RESEND_API_KEY", "").strip()
        if brevo_key:
            sender_name, sender_email = _parse_sender(settings.DEFAULT_FROM_EMAIL)
            payload = json.dumps(
                {
                    "sender": {"name": sender_name, "email": sender_email},
                    "to": [{"email": recipient}],
                    "subject": subject,
                    "htmlContent": html_body,
                    "textContent": text_body,
                }
            ).encode("utf-8")
            req = urllib.request.Request(
                "https://api.brevo.com/v3/smtp/email",
                data=payload,
                headers={
                    "api-key": brevo_key,
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                    "User-Agent": "OrganithStore/1.0",
                },
                method="POST",
            )
            try:
                with urllib.request.urlopen(req, timeout=10) as resp:
                    resp.read()
            except urllib.error.HTTPError as http_err:
                body = http_err.read().decode("utf-8", errors="replace")[:300]
                raise RuntimeError(f"Brevo HTTP {http_err.code}: {body}") from http_err
        elif resend_key:
            payload = json.dumps(
                {
                    "from": settings.DEFAULT_FROM_EMAIL,
                    "to": [recipient],
                    "subject": subject,
                    "html": html_body,
                    "text": text_body,
                }
            ).encode("utf-8")
            req = urllib.request.Request(
                "https://api.resend.com/emails",
                data=payload,
                headers={
                    "Authorization": f"Bearer {resend_key}",
                    "Content-Type": "application/json",
                    "User-Agent": "OrganithStore/1.0",
                },
                method="POST",
            )
            try:
                with urllib.request.urlopen(req, timeout=10) as resp:
                    resp.read()
            except urllib.error.HTTPError as http_err:
                body = http_err.read().decode("utf-8", errors="replace")[:300]
                raise RuntimeError(f"Resend HTTP {http_err.code}: {body}") from http_err
        else:
            msg = EmailMultiAlternatives(
                subject=subject,
                body=text_body,
                from_email=settings.DEFAULT_FROM_EMAIL,
                to=[recipient],
            )
            msg.attach_alternative(html_body, "text/html")
            msg.send(fail_silently=False)

        EmailLog.objects.filter(pk=log_id).update(status="SENT", sent_at=timezone.now(), error_message="")
    except Exception as exc:
        logger.warning("Email delivery failed (%s -> %s): %s", event_type, recipient, exc)
        EmailLog.objects.filter(pk=log_id).update(status="FAILED", error_message=str(exc)[:500])


def _send_email_now(recipient, subject, template_name, context, event_type, idempotency_key=None):
    if idempotency_key and EmailLog.objects.filter(idempotency_key=idempotency_key, status="SENT").exists():
        return None

    log, _ = EmailLog.objects.get_or_create(
        idempotency_key=idempotency_key,
        defaults={
            "recipient": recipient,
            "subject": subject,
            "template_name": template_name,
            "event_type": event_type,
            "status": "QUEUED",
        },
    ) if idempotency_key else (
        EmailLog.objects.create(
            recipient=recipient,
            subject=subject,
            template_name=template_name,
            event_type=event_type,
            status="QUEUED",
        ),
        True,
    )

    try:
        html_body = render_to_string(template_name, context)
        text_body = strip_tags(html_body)
    except Exception as exc:
        log.status = "FAILED"
        log.error_message = str(exc)[:500]
        log.save(update_fields=["status", "error_message"])
        return log

    # In tests/eager mode run synchronously; in live web requests send in a background thread so API never hangs.
    if getattr(settings, "CELERY_TASK_ALWAYS_EAGER", False) and settings.EMAIL_BACKEND.endswith("locmem.EmailBackend"):
        _deliver_email(log.id, recipient, subject, html_body, text_body, event_type)
        log.refresh_from_db()
        return log

    t = threading.Thread(
        target=_deliver_email,
        args=(log.id, recipient, subject, html_body, text_body, event_type),
        daemon=True,
    )
    t.start()
    return log


def send_welcome_email(user):
    return _send_email_now(
        recipient=user.email,
        subject="Welcome to Organith — Pure Traditional Living",
        template_name="emails/base_email.html",
        context={
            "heading": f"Welcome, {user.full_name}!",
            "body": "Thank you for joining Organith. Explore our farm-fresh Bilona Desi Cow Ghee, organic jaggery, herbal teas, wellness powders, and sacred ritual items.",
            "cta_label": "Explore the Store",
            "cta_url": f"{settings.FRONTEND_URL}/shop",
        },
        event_type="WELCOME",
        idempotency_key=f"welcome:{user.id}",
    )


def send_verification_email(user, raw_token):
    verify_url = f"{settings.FRONTEND_URL}/auth/verify-email?token={raw_token}"
    return _send_email_now(
        recipient=user.email,
        subject="Verify your Organith account email",
        template_name="emails/base_email.html",
        context={
            "heading": "Verify your email address",
            "body": "Please confirm your email address to activate your Organith account. This link expires in 24 hours.",
            "cta_label": "Verify Email",
            "cta_url": verify_url,
        },
        event_type="EMAIL_VERIFICATION",
    )


def send_password_reset_email(user, raw_token):
    reset_url = f"{settings.FRONTEND_URL}/auth/reset-password?token={raw_token}"
    return _send_email_now(
        recipient=user.email,
        subject="Reset your Organith password",
        template_name="emails/base_email.html",
        context={
            "heading": "Password reset request",
            "body": "We received a request to reset your password. This single-use link expires in 60 minutes. If you didn't request this, you can safely ignore this email.",
            "cta_label": "Reset Password",
            "cta_url": reset_url,
        },
        event_type="PASSWORD_RESET",
    )


def send_login_otp_email(user, raw_otp):
    return _send_email_now(
        recipient=user.email,
        subject=f"{raw_otp} is your Organith sign-in code",
        template_name="emails/base_email.html",
        context={
            "heading": f"Your sign-in OTP: {raw_otp}",
            "body": "Use this 6-digit single-use verification code to sign in to your Organith account. It expires in 10 minutes. Never share this code with anyone.",
            "cta_label": "",
            "cta_url": "",
        },
        event_type="LOGIN_OTP",
    )


def send_order_confirmation_email(order):
    return _send_email_now(
        recipient=order.customer_email,
        subject=f"Order Confirmed — {order.order_number} | Organith",
        template_name="emails/order_confirmation.html",
        context={
            "order": order,
            "items": order.items.all(),
            "frontend_url": settings.FRONTEND_URL,
        },
        event_type="ORDER_CONFIRMATION",
        idempotency_key=f"order_confirm:{order.order_number}",
    )


def send_order_status_email(order):
    return _send_email_now(
        recipient=order.customer_email,
        subject=f"Order Update ({order.get_status_display()}) — {order.order_number}",
        template_name="emails/base_email.html",
        context={
            "heading": f"Order {order.order_number} is now {order.get_status_display()}",
            "body": f"Hi {order.customer_name}, the status of your Organith order ({order.order_number}) has been updated to {order.get_status_display()}.",
            "cta_label": "View Order",
            "cta_url": f"{settings.FRONTEND_URL}/account/orders/{order.order_number}",
        },
        event_type=f"ORDER_STATUS_{order.status}",
    )


def send_admin_new_order_email(order):
    return _send_email_now(
        recipient=settings.ADMIN_NOTIFICATION_EMAIL,
        subject=f"[New Order] {order.order_number} — ₹{order.total_amount}",
        template_name="emails/base_email.html",
        context={
            "heading": f"New Order Received: {order.order_number}",
            "body": f"Customer: {order.customer_name} ({order.customer_email}, {order.customer_phone}). Payment: {order.payment_method} ({order.payment_status}). Total: ₹{order.total_amount}.",
            "cta_label": "Open Admin Dashboard",
            "cta_url": f"{settings.FRONTEND_URL}/admin/orders",
        },
        event_type="ADMIN_NEW_ORDER",
        idempotency_key=f"admin_new_order:{order.order_number}",
    )
