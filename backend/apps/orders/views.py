from decimal import Decimal

from django.db import transaction
from rest_framework import permissions, serializers, status, views
from rest_framework.response import Response

from apps.cart.services import compute_cart_totals, get_or_create_cart
from apps.common.audit import log_audit
from apps.inventory.models import Inventory
from apps.notifications.services import (
    send_admin_new_order_email,
    send_order_confirmation_email,
    send_order_status_email,
)
from apps.payments.models import Payment
from apps.promotions.models import Coupon, CouponUsage
from apps.shipping.models import Shipment

from .models import Order, OrderItem, OrderStatus, PaymentMethod, PaymentStatus


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = [
            "id",
            "product_name",
            "variant_name",
            "sku",
            "unit_price",
            "quantity",
            "line_total",
        ]


class ShipmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Shipment
        fields = [
            "courier_name",
            "tracking_number",
            "tracking_url",
            "estimated_delivery",
            "dispatched_at",
            "delivered_at",
        ]


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    shipment = ShipmentSerializer(read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = Order
        fields = [
            "id",
            "order_number",
            "customer_name",
            "customer_email",
            "customer_phone",
            "shipping_address_snapshot",
            "status",
            "status_display",
            "payment_method",
            "payment_status",
            "subtotal",
            "discount_amount",
            "shipping_charge",
            "total_amount",
            "coupon_code",
            "notes",
            "items",
            "shipment",
            "created_at",
            "updated_at",
        ]


class CheckoutSummaryView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        cart = get_or_create_cart(request)
        totals = compute_cart_totals(cart, request.user if request.user.is_authenticated else None)
        return Response(
            {
                "item_count": totals["item_count"],
                "mrp_total": str(totals["mrp_total"]),
                "subtotal": str(totals["subtotal"]),
                "product_savings": str(totals["product_savings"]),
                "coupon_code": totals["coupon_code"],
                "coupon_discount": str(totals["coupon_discount"]),
                "shipping_charge": str(totals["shipping_charge"]),
                "total_amount": str(totals["total_amount"]),
            }
        )


class OrderCreateListView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        orders = Order.objects.filter(user=request.user).prefetch_related("items", "shipment")
        return Response(OrderSerializer(orders, many=True).data)

    def post(self, request):
        idempotency_key = (
            request.headers.get("Idempotency-Key") or request.data.get("idempotency_key") or ""
        ).strip() or None
        if idempotency_key:
            existing = Order.objects.filter(idempotency_key=idempotency_key).prefetch_related("items").first()
            if existing:
                return Response(OrderSerializer(existing).data, status=status.HTTP_200_OK)

        cart = get_or_create_cart(request)
        totals = compute_cart_totals(cart, request.user if request.user.is_authenticated else None)
        if not totals["items"]:
            return Response({"error": True, "message": "Your cart is empty."}, status=400)

        customer_name = str(request.data.get("customer_name", "")).strip()
        customer_email = str(request.data.get("customer_email", "")).strip().lower()
        customer_phone = str(request.data.get("customer_phone", "")).strip()
        address = request.data.get("shipping_address") or {}
        payment_method = str(request.data.get("payment_method", PaymentMethod.COD)).upper()
        if payment_method not in (PaymentMethod.COD, PaymentMethod.ONLINE):
            payment_method = PaymentMethod.COD

        if not customer_name or not customer_email or not customer_phone:
            return Response(
                {"error": True, "message": "Customer name, email, and phone number are required."},
                status=400,
            )
        required_addr = ("line1", "city", "state", "postal_code")
        missing = [f for f in required_addr if not str(address.get(f, "")).strip()]
        if missing:
            return Response(
                {"error": True, "message": f"Incomplete shipping address. Missing: {', '.join(missing)}."},
                status=400,
            )

        with transaction.atomic():
            # Lock inventory rows and revalidate stock
            for ci in totals["items"]:
                inv = Inventory.objects.select_for_update().filter(variant=ci.variant).first()
                if not inv or (not inv.allow_backorder and inv.available_quantity < ci.quantity):
                    return Response(
                        {
                            "error": True,
                            "message": f"Insufficient stock for {ci.variant.product.name} ({ci.variant.name}).",
                        },
                        status=400,
                    )
                inv.stock_quantity = max(0, inv.stock_quantity - ci.quantity)
                inv.save(update_fields=["stock_quantity"])

            order = Order.objects.create(
                user=request.user if request.user.is_authenticated else None,
                customer_name=customer_name,
                customer_email=customer_email,
                customer_phone=customer_phone,
                shipping_address_snapshot={
                    "recipient_name": address.get("recipient_name", customer_name),
                    "phone": address.get("phone", customer_phone),
                    "line1": str(address.get("line1", "")).strip(),
                    "line2": str(address.get("line2", "")).strip(),
                    "city": str(address.get("city", "")).strip(),
                    "state": str(address.get("state", "")).strip(),
                    "postal_code": str(address.get("postal_code", "")).strip(),
                    "country": str(address.get("country", "India")).strip(),
                },
                status=OrderStatus.CONFIRMED if payment_method == PaymentMethod.COD else OrderStatus.PENDING,
                payment_method=payment_method,
                payment_status=PaymentStatus.PENDING,
                subtotal=totals["subtotal"],
                discount_amount=totals["coupon_discount"],
                shipping_charge=totals["shipping_charge"],
                total_amount=totals["total_amount"],
                coupon_code=totals["coupon_code"],
                idempotency_key=idempotency_key,
                notes=str(request.data.get("notes", "")).strip(),
            )

            for ci in totals["items"]:
                OrderItem.objects.create(
                    order=order,
                    product=ci.variant.product,
                    variant=ci.variant,
                    product_name=ci.variant.product.name,
                    variant_name=ci.variant.name,
                    sku=ci.variant.sku,
                    unit_price=ci.variant.sale_price,
                    quantity=ci.quantity,
                    line_total=(ci.variant.sale_price * ci.quantity).quantize(Decimal("0.01")),
                )

            if totals["coupon_code"] and totals["coupon_discount"] > 0:
                coupon = Coupon.objects.filter(code=totals["coupon_code"]).first()
                if coupon:
                    CouponUsage.objects.create(
                        coupon=coupon,
                        user=request.user if request.user.is_authenticated else None,
                        order=order,
                        discount_applied=totals["coupon_discount"],
                    )

            Payment.objects.create(
                order=order,
                provider="COD" if payment_method == PaymentMethod.COD else "RAZORPAY",
                amount=order.total_amount,
                status="PENDING",
            )
            Shipment.objects.create(order=order)

            cart.items.all().delete()
            cart.coupon = None
            cart.save(update_fields=["coupon"])

        send_order_confirmation_email(order)
        send_admin_new_order_email(order)
        log_audit(request.user, "ORDER_CREATED", "Order", order.order_number, {"total": str(order.total_amount)}, request)
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


class OrderDetailView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request, order_ref):
        qs = Order.objects.prefetch_related("items", "shipment")
        order = qs.filter(order_number=order_ref).first()
        if not order and order_ref.isdigit():
            order = qs.filter(pk=int(order_ref)).first()
        if not order:
            return Response({"error": True, "message": "Order not found."}, status=404)
        if order.user_id and request.user.is_authenticated:
            if order.user_id != request.user.id and not request.user.is_superuser and request.user.role_code == "CUSTOMER":
                return Response({"error": True, "message": "Forbidden."}, status=403)
        elif order.user_id and not request.user.is_authenticated:
            return Response({"error": True, "message": "Authentication required."}, status=401)
        return Response(OrderSerializer(order).data)


class OrderCancelView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, order_ref):
        order = Order.objects.filter(order_number=order_ref, user=request.user).first()
        if not order and order_ref.isdigit():
            order = Order.objects.filter(pk=int(order_ref), user=request.user).first()
        if not order:
            return Response({"error": True, "message": "Order not found."}, status=404)
        if order.status not in (OrderStatus.PENDING, OrderStatus.CONFIRMED, OrderStatus.PROCESSING):
            return Response(
                {"error": True, "message": f"Orders in '{order.get_status_display()}' status cannot be cancelled."},
                status=400,
            )
        with transaction.atomic():
            order.status = OrderStatus.CANCELLED
            order.save(update_fields=["status"])
            for item in order.items.select_related("variant__inventory"):
                if item.variant_id:
                    inv = Inventory.objects.filter(variant=item.variant).first()
                    if inv:
                        inv.stock_quantity += item.quantity
                        inv.save(update_fields=["stock_quantity"])
        send_order_status_email(order)
        log_audit(request.user, "ORDER_CANCELLED", "Order", order.order_number, {}, request)
        return Response(OrderSerializer(order).data)


class OrderInvoiceView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request, order_ref):
        order = Order.objects.prefetch_related("items").filter(order_number=order_ref).first()
        if not order and order_ref.isdigit():
            order = Order.objects.prefetch_related("items").filter(pk=int(order_ref)).first()
        if not order:
            return Response({"error": True, "message": "Order not found."}, status=404)
        return Response(
            {
                "invoice_number": f"INV-{order.order_number}",
                "issued_at": order.created_at,
                "seller": {
                    "name": "Organith",
                    "location": "Budhakhera, Uttar Pradesh, India",
                    "email": "info@organith.store",
                    "phone": "+91 92581 67128",
                },
                "order": OrderSerializer(order).data,
            }
        )
