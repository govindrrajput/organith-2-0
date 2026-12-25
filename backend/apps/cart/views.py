from rest_framework import permissions, status, views
from rest_framework.response import Response

from apps.catalog.models import ProductVariant
from apps.promotions.models import Coupon

from .models import CartItem
from .services import compute_cart_totals, get_or_create_cart


def serialize_cart(cart, request):
    totals = compute_cart_totals(cart, request.user if request.user.is_authenticated else None)
    serialized_items = []
    for item in totals["items"]:
        product = item.variant.product
        images = list(product.images.all())
        img_url = ""
        if images:
            primary = next((i for i in images if i.is_primary), images[0])
            if primary.image:
                img_url = request.build_absolute_uri(primary.image.url)
            else:
                img_url = primary.image_url or ""
        inv = getattr(item.variant, "inventory", None)
        serialized_items.append(
            {
                "id": item.id,
                "variant_id": item.variant.id,
                "product_id": product.id,
                "product_name": product.name,
                "product_slug": product.slug,
                "variant_name": item.variant.name,
                "sku": item.variant.sku,
                "image": img_url,
                "regular_price": str(item.variant.regular_price),
                "sale_price": str(item.variant.sale_price),
                "quantity": item.quantity,
                "line_total": str((item.variant.sale_price * item.quantity).quantize(totals["subtotal"])),
                "available_quantity": inv.available_quantity if inv else 0,
                "in_stock": inv.in_stock if inv else False,
            }
        )
    return {
        "id": cart.id,
        "items": serialized_items,
        "item_count": totals["item_count"],
        "mrp_total": str(totals["mrp_total"]),
        "subtotal": str(totals["subtotal"]),
        "product_savings": str(totals["product_savings"]),
        "coupon_code": totals["coupon_code"],
        "coupon_discount": str(totals["coupon_discount"]),
        "coupon_error": totals["coupon_error"],
        "shipping_charge": str(totals["shipping_charge"]),
        "free_shipping_threshold": str(totals["free_shipping_threshold"]),
        "amount_for_free_shipping": str(totals["amount_for_free_shipping"]),
        "total_amount": str(totals["total_amount"]),
    }


class CartDetailView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        cart = get_or_create_cart(request)
        return Response(serialize_cart(cart, request))


class CartAddItemView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        variant_id = request.data.get("variant_id")
        try:
            quantity = int(request.data.get("quantity", 1))
        except (ValueError, TypeError):
            quantity = 0
        if quantity < 1 or quantity > 50:
            return Response({"error": True, "message": "Quantity must be between 1 and 50."}, status=400)

        variant = (
            ProductVariant.objects.select_related("inventory", "product")
            .filter(pk=variant_id, is_active=True, product__is_active=True)
            .first()
        )
        if not variant:
            return Response({"error": True, "message": "Product variant not found."}, status=404)

        inv = getattr(variant, "inventory", None)
        if not inv or (not inv.in_stock):
            return Response({"error": True, "message": "This variant is currently out of stock."}, status=400)

        cart = get_or_create_cart(request)
        item, created = CartItem.objects.get_or_create(cart=cart, variant=variant, defaults={"quantity": 0})
        new_qty = item.quantity + quantity
        if not inv.allow_backorder and new_qty > inv.available_quantity:
            return Response(
                {
                    "error": True,
                    "message": f"Only {inv.available_quantity} unit(s) available in stock.",
                },
                status=400,
            )
        item.quantity = new_qty
        item.save(update_fields=["quantity"])
        return Response(serialize_cart(cart, request), status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)


class CartItemUpdateDeleteView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def patch(self, request, pk):
        cart = get_or_create_cart(request)
        item = CartItem.objects.select_related("variant__inventory").filter(pk=pk, cart=cart).first()
        if not item:
            return Response({"error": True, "message": "Cart item not found."}, status=404)
        try:
            quantity = int(request.data.get("quantity", item.quantity))
        except (ValueError, TypeError):
            return Response({"error": True, "message": "Invalid quantity."}, status=400)
        if quantity < 1:
            item.delete()
            return Response(serialize_cart(cart, request))
        inv = getattr(item.variant, "inventory", None)
        if inv and not inv.allow_backorder and quantity > inv.available_quantity:
            return Response(
                {"error": True, "message": f"Only {inv.available_quantity} unit(s) available."},
                status=400,
            )
        item.quantity = quantity
        item.save(update_fields=["quantity"])
        return Response(serialize_cart(cart, request))

    def delete(self, request, pk):
        cart = get_or_create_cart(request)
        item = CartItem.objects.filter(pk=pk, cart=cart).first()
        if item:
            item.delete()
        return Response(serialize_cart(cart, request))


class CartApplyCouponView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        cart = get_or_create_cart(request)
        code = str(request.data.get("code", "")).strip().upper()
        if not code:
            cart.coupon = None
            cart.save(update_fields=["coupon"])
            return Response(serialize_cart(cart, request))
        coupon = Coupon.objects.filter(code=code).first()
        if not coupon:
            return Response({"error": True, "message": "Coupon code not found."}, status=404)
        totals = compute_cart_totals(cart, request.user if request.user.is_authenticated else None)
        valid, msg = coupon.is_valid_now(request.user, totals["subtotal"])
        if not valid:
            return Response({"error": True, "message": msg}, status=400)
        cart.coupon = coupon
        cart.save(update_fields=["coupon"])
        return Response(serialize_cart(cart, request))
