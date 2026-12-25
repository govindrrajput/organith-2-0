from decimal import Decimal

from django.db.models import Avg, Count, F, Sum
from django.db.models.functions import TruncDate
from rest_framework import generics, permissions, status, views
from rest_framework.response import Response

from apps.accounts.models import RoleChoices, User
from apps.accounts.permissions import (
    IsCatalogManagerOrAdmin,
    IsInventoryManagerOrAdmin,
    IsOrderManagerOrAdmin,
    IsStaffManagementRole,
)
from apps.accounts.serializers import UserSerializer
from apps.catalog.models import Category, Product, ProductVariant
from apps.common.audit import log_audit
from apps.common.models import AuditLog
from apps.content.models import Banner, ContactMessage, NewsletterSubscriber, StorePolicy
from apps.inventory.models import Inventory
from apps.notifications.models import EmailLog
from apps.notifications.services import send_order_status_email
from apps.orders.models import Order, OrderItem, OrderStatus
from apps.orders.views import OrderSerializer
from apps.promotions.models import Coupon


class AdminDashboardSummaryView(views.APIView):
    permission_classes = [IsStaffManagementRole]

    def get(self, request):
        valid_orders = Order.objects.exclude(status=OrderStatus.CANCELLED)
        total_revenue = valid_orders.aggregate(s=Sum("total_amount"))["s"] or Decimal("0.00")
        total_orders = Order.objects.count()
        pending_orders = Order.objects.filter(
            status__in=[OrderStatus.PENDING, OrderStatus.CONFIRMED, OrderStatus.PROCESSING, OrderStatus.PACKED]
        ).count()
        completed_orders = Order.objects.filter(status=OrderStatus.DELIVERED).count()
        avg_order_value = valid_orders.aggregate(a=Avg("total_amount"))["a"] or Decimal("0.00")
        total_customers = User.objects.filter(role__code=RoleChoices.CUSTOMER).count()

        low_stock_items = (
            Inventory.objects.select_related("variant__product")
            .filter(stock_quantity__lte=F("low_stock_threshold") + F("reserved_quantity"))
            .order_by("stock_quantity")[:10]
        )
        low_stock_data = [
            {
                "inventory_id": inv.id,
                "variant_id": inv.variant_id,
                "product_name": inv.variant.product.name,
                "variant_name": inv.variant.name,
                "sku": inv.variant.sku,
                "available_quantity": inv.available_quantity,
                "low_stock_threshold": inv.low_stock_threshold,
            }
            for inv in low_stock_items
        ]

        best_sellers = (
            OrderItem.objects.values("product_name")
            .annotate(units_sold=Sum("quantity"), revenue=Sum("line_total"))
            .order_by("-units_sold")[:6]
        )

        revenue_trend = (
            valid_orders.annotate(day=TruncDate("created_at"))
            .values("day")
            .annotate(revenue=Sum("total_amount"), orders=Count("id"))
            .order_by("day")[:30]
        )

        recent_orders = Order.objects.prefetch_related("items", "shipment")[:8]

        return Response(
            {
                "metrics": {
                    "total_revenue": str(total_revenue.quantize(Decimal("0.01"))),
                    "total_orders": total_orders,
                    "pending_orders": pending_orders,
                    "completed_orders": completed_orders,
                    "average_order_value": str(Decimal(str(avg_order_value)).quantize(Decimal("0.01"))),
                    "total_customers": total_customers,
                    "total_products": Product.objects.count(),
                    "newsletter_subscribers": NewsletterSubscriber.objects.filter(is_active=True).count(),
                },
                "low_stock_products": low_stock_data,
                "best_selling_products": [
                    {
                        "product_name": b["product_name"],
                        "units_sold": b["units_sold"],
                        "revenue": str(b["revenue"]),
                    }
                    for b in best_sellers
                ],
                "revenue_trend": [
                    {"date": str(r["day"]), "revenue": str(r["revenue"]), "orders": r["orders"]}
                    for r in revenue_trend
                ],
                "recent_orders": OrderSerializer(recent_orders, many=True).data,
            }
        )


class AdminOrderListView(generics.ListAPIView):
    permission_classes = [IsOrderManagerOrAdmin]
    serializer_class = OrderSerializer
    pagination_class = None

    def get_queryset(self):
        qs = Order.objects.prefetch_related("items", "shipment")
        st = self.request.query_params.get("status")
        if st:
            qs = qs.filter(status=st)
        return qs


class AdminOrderStatusUpdateView(views.APIView):
    permission_classes = [IsOrderManagerOrAdmin]

    def patch(self, request, order_ref):
        order = Order.objects.filter(order_number=order_ref).first()
        if not order and order_ref.isdigit():
            order = Order.objects.filter(pk=int(order_ref)).first()
        if not order:
            return Response({"error": True, "message": "Order not found."}, status=404)
        new_status = str(request.data.get("status", "")).upper()
        valid_statuses = {c[0] for c in OrderStatus.choices}
        if new_status not in valid_statuses:
            return Response({"error": True, "message": "Invalid order status."}, status=400)
        order.status = new_status
        order.save(update_fields=["status"])
        send_order_status_email(order)
        log_audit(request.user, "ORDER_STATUS_UPDATED", "Order", order.order_number, {"status": new_status}, request)
        return Response(OrderSerializer(order).data)


class AdminInventoryListUpdateView(views.APIView):
    permission_classes = [IsInventoryManagerOrAdmin]

    def get(self, request):
        inventories = Inventory.objects.select_related("variant__product__primary_category").order_by(
            "variant__product__name", "variant__weight_grams"
        )
        return Response(
            [
                {
                    "id": inv.id,
                    "variant_id": inv.variant.id,
                    "product_name": inv.variant.product.name,
                    "category_name": inv.variant.product.primary_category.name,
                    "variant_name": inv.variant.name,
                    "sku": inv.variant.sku,
                    "regular_price": str(inv.variant.regular_price),
                    "sale_price": str(inv.variant.sale_price),
                    "stock_quantity": inv.stock_quantity,
                    "reserved_quantity": inv.reserved_quantity,
                    "available_quantity": inv.available_quantity,
                    "low_stock_threshold": inv.low_stock_threshold,
                    "is_low_stock": inv.is_low_stock,
                }
                for inv in inventories
            ]
        )

    def patch(self, request, pk):
        inv = Inventory.objects.select_related("variant").filter(pk=pk).first()
        if not inv:
            return Response({"error": True, "message": "Inventory record not found."}, status=404)
        if "stock_quantity" in request.data:
            inv.stock_quantity = max(0, int(request.data["stock_quantity"]))
        if "low_stock_threshold" in request.data:
            inv.low_stock_threshold = max(0, int(request.data["low_stock_threshold"]))
        inv.save()
        if "sale_price" in request.data or "regular_price" in request.data:
            variant = inv.variant
            if "sale_price" in request.data:
                variant.sale_price = Decimal(str(request.data["sale_price"]))
            if "regular_price" in request.data:
                variant.regular_price = Decimal(str(request.data["regular_price"]))
            variant.save(update_fields=["sale_price", "regular_price"])
        log_audit(request.user, "INVENTORY_UPDATED", "Inventory", inv.id, {"stock": inv.stock_quantity}, request)
        return Response({"id": inv.id, "stock_quantity": inv.stock_quantity, "available_quantity": inv.available_quantity})


from django.db import transaction
from django.utils.text import slugify
from apps.catalog.models import Category, Product, ProductImage, ProductVariant


class AdminProductsListView(views.APIView):
    permission_classes = [IsCatalogManagerOrAdmin]

    def get(self, request):
        products = Product.objects.select_related("primary_category").prefetch_related("variants__inventory", "images")
        return Response(
            [
                {
                    "id": p.id,
                    "name": p.name,
                    "slug": p.slug,
                    "category": p.primary_category.name,
                    "category_id": p.primary_category_id,
                    "is_active": p.is_active,
                    "is_best_seller": p.is_best_seller,
                    "is_featured": p.is_featured,
                    "is_weekly_deal": p.is_weekly_deal,
                    "variant_count": p.variants.count(),
                    "min_price": str(min((v.sale_price for v in p.variants.all()), default=Decimal("0.00"))),
                    "image": (
                        request.build_absolute_uri(p.images.first().image.url)
                        if p.images.first() and p.images.first().image
                        else (p.images.first().image_url if p.images.first() else "")
                    ),
                }
                for p in products
            ]
        )

    def post(self, request):
        name = str(request.data.get("name", "")).strip()
        category_id = request.data.get("category_id")
        if not name or not category_id:
            return Response({"error": True, "message": "Product name and category are required."}, status=400)

        category = Category.objects.filter(pk=category_id).first()
        if not category:
            return Response({"error": True, "message": "Selected category not found."}, status=404)

        variant_name = str(request.data.get("variant_name", "500g")).strip() or "500g"
        sku = str(request.data.get("sku", "")).strip().upper()
        try:
            regular_price = Decimal(str(request.data.get("regular_price", "0")))
            sale_price = Decimal(str(request.data.get("sale_price", "0")))
            stock_quantity = max(0, int(request.data.get("stock_quantity", 0)))
        except Exception:
            return Response({"error": True, "message": "Invalid price or stock value."}, status=400)

        if sale_price <= 0:
            return Response({"error": True, "message": "Sale price must be greater than 0."}, status=400)
        if regular_price < sale_price:
            regular_price = sale_price

        base_slug = slugify(name) or "product"
        slug = base_slug
        counter = 2
        while Product.objects.filter(slug=slug).exists():
            slug = f"{base_slug}-{counter}"
            counter += 1

        if not sku:
            sku = f"ORG-{base_slug[:8].upper()}-{Product.objects.count() + 1}"
        if ProductVariant.objects.filter(sku=sku).exists():
            return Response({"error": True, "message": f"SKU '{sku}' already exists."}, status=400)

        def to_bool(val):
            return str(val).lower() in ("true", "1", "yes", "on")

        with transaction.atomic():
            product = Product.objects.create(
                name=name,
                slug=slug,
                primary_category=category,
                short_description=str(request.data.get("short_description", "")).strip(),
                full_description=str(request.data.get("full_description", "")).strip(),
                ingredients=str(request.data.get("ingredients", "")).strip(),
                usage_instructions=str(request.data.get("usage_instructions", "")).strip(),
                storage_instructions=str(request.data.get("storage_instructions", "")).strip(),
                is_featured=to_bool(request.data.get("is_featured", False)),
                is_best_seller=to_bool(request.data.get("is_best_seller", False)),
                is_weekly_deal=to_bool(request.data.get("is_weekly_deal", False)),
                is_active=True,
            )
            product.categories.add(category)

            variant = ProductVariant.objects.create(
                product=product,
                name=variant_name,
                sku=sku,
                regular_price=regular_price,
                sale_price=sale_price,
                is_default=True,
                is_active=True,
            )
            Inventory.objects.create(
                variant=variant,
                stock_quantity=stock_quantity,
                low_stock_threshold=10,
            )

            uploaded_image = request.FILES.get("image_file")
            image_url = str(request.data.get("image_url", "")).strip() or "/images/prod-ghee.svg"
            if uploaded_image:
                ProductImage.objects.create(
                    product=product,
                    image=uploaded_image,
                    alt_text=product.name,
                    is_primary=True,
                    display_order=0,
                )
            else:
                ProductImage.objects.create(
                    product=product,
                    image_url=image_url,
                    alt_text=product.name,
                    is_primary=True,
                    display_order=0,
                )

        log_audit(request.user, "PRODUCT_CREATED", "Product", product.id, {"name": product.name, "sku": sku}, request)
        return Response(
            {
                "id": product.id,
                "name": product.name,
                "slug": product.slug,
                "category": category.name,
                "min_price": str(sale_price),
                "message": "Product created successfully.",
            },
            status=status.HTTP_201_CREATED,
        )

    def patch(self, request, pk):
        product = Product.objects.filter(pk=pk).first()
        if not product:
            return Response({"error": True, "message": "Product not found."}, status=404)
        for field in ("is_active", "is_featured", "is_best_seller", "is_weekly_deal", "name", "short_description"):
            if field in request.data:
                setattr(product, field, request.data[field])
        product.save()
        log_audit(request.user, "PRODUCT_UPDATED", "Product", product.id, {}, request)
        return Response({"id": product.id, "is_active": product.is_active, "is_featured": product.is_featured})

    def delete(self, request, pk):
        product = Product.objects.filter(pk=pk).first()
        if not product:
            return Response({"error": True, "message": "Product not found."}, status=404)
        name = product.name
        product.delete()
        log_audit(request.user, "PRODUCT_DELETED", "Product", pk, {"name": name}, request)
        return Response({"deleted": True, "message": f"Deleted {name}."})


class AdminCustomersListView(generics.ListAPIView):
    permission_classes = [IsStaffManagementRole]
    serializer_class = UserSerializer
    pagination_class = None

    def get_queryset(self):
        return User.objects.select_related("role", "profile").order_by("-created_at")


class AdminCouponsView(views.APIView):
    permission_classes = [IsCatalogManagerOrAdmin]

    def get(self, request):
        coupons = Coupon.objects.all().order_by("-created_at")
        return Response(
            [
                {
                    "id": c.id,
                    "code": c.code,
                    "description": c.description,
                    "discount_type": c.discount_type,
                    "discount_value": str(c.discount_value),
                    "min_order_amount": str(c.min_order_amount),
                    "usage_count": c.usages.count(),
                    "is_active": c.is_active,
                }
                for c in coupons
            ]
        )

    def post(self, request):
        code = str(request.data.get("code", "")).strip().upper()
        if not code:
            return Response({"error": True, "message": "Coupon code is required."}, status=400)
        coupon = Coupon.objects.create(
            code=code,
            description=str(request.data.get("description", "")).strip(),
            discount_type=request.data.get("discount_type", "PERCENT"),
            discount_value=Decimal(str(request.data.get("discount_value", "10"))),
            min_order_amount=Decimal(str(request.data.get("min_order_amount", "0"))),
            is_active=bool(request.data.get("is_active", True)),
        )
        return Response({"id": coupon.id, "code": coupon.code}, status=status.HTTP_201_CREATED)


class AdminLogsAndMessagesView(views.APIView):
    permission_classes = [IsStaffManagementRole]

    def get(self, request):
        from django.conf import settings

        return Response(
            {
                "email_config": {
                    "backend": settings.EMAIL_BACKEND,
                    "host": settings.EMAIL_HOST,
                    "port": settings.EMAIL_PORT,
                    "user_set": bool(settings.EMAIL_HOST_USER),
                    "pass_set": bool(settings.EMAIL_HOST_PASSWORD),
                },
                "audit_logs": list(
                    AuditLog.objects.values("id", "action", "resource_type", "resource_id", "ip_address", "created_at")[:40]
                ),
                "email_logs": list(
                    EmailLog.objects.values("id", "recipient", "subject", "event_type", "status", "error_message", "created_at")[:40]
                ),
                "contact_messages": list(
                    ContactMessage.objects.values("id", "name", "email", "subject", "message", "is_resolved", "created_at")[:40]
                ),
                "subscribers": list(
                    NewsletterSubscriber.objects.values("id", "email", "is_active", "subscribed_at")[:50]
                ),
                "policies": list(
                    StorePolicy.objects.values("slug", "title", "is_placeholder", "updated_at")
                ),
                "banners": list(
                    Banner.objects.values("id", "title", "placement", "is_active", "display_order")
                ),
            }
        )
