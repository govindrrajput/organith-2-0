from decimal import Decimal

from rest_framework import permissions, views
from rest_framework.response import Response

from .models import Coupon


class ValidateCouponView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        code = str(request.data.get("code", "")).strip().upper()
        try:
            subtotal = Decimal(str(request.data.get("subtotal", "0")))
        except Exception:
            subtotal = Decimal("0.00")
        coupon = Coupon.objects.filter(code=code).first()
        if not coupon:
            return Response({"valid": False, "message": "Coupon code not found."}, status=404)
        valid, msg = coupon.is_valid_now(request.user, subtotal)
        if not valid:
            return Response({"valid": False, "message": msg}, status=400)
        discount = coupon.calculate_discount(subtotal)
        return Response(
            {
                "valid": True,
                "code": coupon.code,
                "description": coupon.description,
                "discount_amount": str(discount),
            }
        )


class ActiveOffersView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        coupons = Coupon.objects.filter(is_active=True).order_by("-created_at")
        data = [
            {
                "code": c.code,
                "description": c.description,
                "discount_type": c.discount_type,
                "discount_value": str(c.discount_value),
                "min_order_amount": str(c.min_order_amount),
                "max_discount_amount": str(c.max_discount_amount) if c.max_discount_amount else None,
                "valid_until": c.valid_until,
            }
            for c in coupons
        ]
        return Response({"offers": data})
