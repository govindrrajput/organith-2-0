import hashlib
import hmac

from django.conf import settings
from rest_framework import permissions, status, views
from rest_framework.response import Response

from apps.common.audit import log_audit
from apps.notifications.services import send_order_confirmation_email
from apps.orders.models import Order, OrderStatus, PaymentStatus

from .models import Payment


class CreateRazorpayOrderView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        order_number = request.data.get("order_number")
        order = Order.objects.filter(order_number=order_number).first()
        if not order:
            return Response({"error": True, "message": "Order not found."}, status=404)
        if not settings.RAZORPAY_KEY_ID or not settings.RAZORPAY_KEY_SECRET:
            return Response(
                {
                    "error": True,
                    "configured": False,
                    "message": "Razorpay credentials are not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env to enable online payments.",
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        try:
            import razorpay

            client = razorpay.Client(auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET))
            amount_paise = int(order.total_amount * 100)
            rp_order = client.order.create(
                {
                    "amount": amount_paise,
                    "currency": "INR",
                    "receipt": order.order_number,
                    "payment_capture": 1,
                }
            )
            Payment.objects.create(
                order=order,
                provider="RAZORPAY",
                provider_order_id=rp_order["id"],
                amount=order.total_amount,
                status="PENDING",
            )
            return Response(
                {
                    "key_id": settings.RAZORPAY_KEY_ID,
                    "razorpay_order_id": rp_order["id"],
                    "amount": amount_paise,
                    "currency": "INR",
                    "order_number": order.order_number,
                }
            )
        except Exception:
            return Response(
                {"error": True, "message": "Unable to initialize payment gateway right now."},
                status=status.HTTP_502_BAD_GATEWAY,
            )


class VerifyRazorpayPaymentView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        order_number = request.data.get("order_number")
        rp_order_id = request.data.get("razorpay_order_id", "")
        rp_payment_id = request.data.get("razorpay_payment_id", "")
        rp_signature = request.data.get("razorpay_signature", "")

        if not settings.RAZORPAY_KEY_SECRET:
            return Response(
                {"error": True, "message": "Payment gateway secret not configured."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        order = Order.objects.filter(order_number=order_number).first()
        if not order:
            return Response({"error": True, "message": "Order not found."}, status=404)

        body = f"{rp_order_id}|{rp_payment_id}".encode("utf-8")
        expected = hmac.new(settings.RAZORPAY_KEY_SECRET.encode("utf-8"), body, hashlib.sha256).hexdigest()
        if not hmac.compare_digest(expected, rp_signature):
            order.payment_status = PaymentStatus.FAILED
            order.save(update_fields=["payment_status"])
            return Response({"error": True, "message": "Payment signature verification failed."}, status=400)

        payment = Payment.objects.filter(order=order, provider_order_id=rp_order_id).first()
        if payment:
            payment.provider_payment_id = rp_payment_id
            payment.provider_signature = rp_signature
            payment.status = "PAID"
            payment.save()
        order.payment_status = PaymentStatus.PAID
        order.status = OrderStatus.CONFIRMED
        order.save(update_fields=["payment_status", "status"])
        send_order_confirmation_email(order)
        log_audit(request.user, "PAYMENT_VERIFIED", "Order", order.order_number, {}, request)
        return Response({"verified": True, "order_number": order.order_number, "status": order.status})


class RazorpayWebhookView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        secret = settings.RAZORPAY_WEBHOOK_SECRET
        signature = request.headers.get("X-Razorpay-Signature", "")
        if not secret:
            return Response({"error": True, "message": "Webhook secret not configured."}, status=503)
        expected = hmac.new(secret.encode("utf-8"), request.body, hashlib.sha256).hexdigest()
        if not hmac.compare_digest(expected, signature):
            return Response({"error": True, "message": "Invalid signature."}, status=400)
        return Response({"status": "received"})
