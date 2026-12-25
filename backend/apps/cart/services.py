from decimal import Decimal

from django.conf import settings

from .models import Cart, CartItem


def get_or_create_cart(request):
    if request.user and request.user.is_authenticated:
        cart, _ = Cart.objects.get_or_create(user=request.user)
        return cart
    session_key = (request.headers.get("X-Session-Key") or "").strip()
    if not session_key:
        if not request.session.session_key:
            request.session.create()
        session_key = request.session.session_key
    cart, _ = Cart.objects.get_or_create(user=None, session_key=session_key)
    return cart


def merge_guest_cart_into_user(session_key: str, user):
    if not session_key or not user:
        return
    guest_cart = Cart.objects.filter(user=None, session_key=session_key).first()
    if not guest_cart:
        return
    user_cart, _ = Cart.objects.get_or_create(user=user)
    for item in guest_cart.items.select_related("variant__inventory"):
        existing = CartItem.objects.filter(cart=user_cart, variant=item.variant).first()
        inv = getattr(item.variant, "inventory", None)
        max_qty = inv.available_quantity if inv else 99
        if existing:
            existing.quantity = min(existing.quantity + item.quantity, max(1, max_qty))
            existing.save(update_fields=["quantity"])
        else:
            CartItem.objects.create(
                cart=user_cart,
                variant=item.variant,
                quantity=min(item.quantity, max(1, max_qty)),
            )
    if guest_cart.coupon and not user_cart.coupon:
        user_cart.coupon = guest_cart.coupon
        user_cart.save(update_fields=["coupon"])
    guest_cart.delete()


def compute_cart_totals(cart: Cart, user=None):
    items = list(
        cart.items.select_related("variant__product__primary_category", "variant__inventory").prefetch_related(
            "variant__product__images"
        )
    )
    subtotal = Decimal("0.00")
    mrp_total = Decimal("0.00")
    total_qty = 0
    for item in items:
        subtotal += item.variant.sale_price * item.quantity
        mrp_total += item.variant.regular_price * item.quantity
        total_qty += item.quantity

    product_savings = max(Decimal("0.00"), mrp_total - subtotal)
    coupon_discount = Decimal("0.00")
    coupon_error = ""
    coupon_code = ""
    if cart.coupon:
        valid, msg = cart.coupon.is_valid_now(user or cart.user, subtotal)
        if valid:
            coupon_discount = cart.coupon.calculate_discount(subtotal)
            coupon_code = cart.coupon.code
        else:
            coupon_error = msg

    discounted_subtotal = max(Decimal("0.00"), subtotal - coupon_discount)
    threshold = Decimal(str(settings.FREE_SHIPPING_THRESHOLD))
    std_charge = Decimal(str(settings.STANDARD_SHIPPING_CHARGE))
    shipping_charge = Decimal("0.00") if (discounted_subtotal == 0 or discounted_subtotal >= threshold) else std_charge
    total_amount = (discounted_subtotal + shipping_charge).quantize(Decimal("0.01"))
    amount_for_free_shipping = max(Decimal("0.00"), threshold - discounted_subtotal)

    return {
        "items": items,
        "item_count": total_qty,
        "mrp_total": mrp_total.quantize(Decimal("0.01")),
        "subtotal": subtotal.quantize(Decimal("0.01")),
        "product_savings": product_savings.quantize(Decimal("0.01")),
        "coupon_code": coupon_code,
        "coupon_discount": coupon_discount.quantize(Decimal("0.01")),
        "coupon_error": coupon_error,
        "shipping_charge": shipping_charge.quantize(Decimal("0.01")),
        "free_shipping_threshold": threshold.quantize(Decimal("0.01")),
        "amount_for_free_shipping": amount_for_free_shipping.quantize(Decimal("0.01")),
        "total_amount": total_amount,
    }
