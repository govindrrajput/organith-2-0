from rest_framework import permissions, status, views
from rest_framework.response import Response

from apps.catalog.models import Product, ProductVariant
from apps.catalog.serializers import ProductListSerializer

from .models import Wishlist, WishlistItem


def serialize_wishlist(wishlist, request):
    items = wishlist.items.select_related("product__primary_category", "variant").prefetch_related(
        "product__variants__inventory", "product__images"
    )
    data = []
    for item in items:
        data.append(
            {
                "id": item.id,
                "product": ProductListSerializer(item.product, context={"request": request}).data,
                "variant_id": item.variant_id,
                "created_at": item.created_at,
            }
        )
    return {"count": len(data), "items": data}


class WishlistView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        wishlist, _ = Wishlist.objects.get_or_create(user=request.user)
        return Response(serialize_wishlist(wishlist, request))


class WishlistAddItemView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        product_id = request.data.get("product_id")
        variant_id = request.data.get("variant_id")
        product = Product.objects.filter(pk=product_id, is_active=True).first()
        if not product:
            return Response({"error": True, "message": "Product not found."}, status=404)
        variant = ProductVariant.objects.filter(pk=variant_id, product=product).first() if variant_id else None
        wishlist, _ = Wishlist.objects.get_or_create(user=request.user)
        WishlistItem.objects.get_or_create(
            wishlist=wishlist, product=product, defaults={"variant": variant}
        )
        return Response(serialize_wishlist(wishlist, request), status=status.HTTP_201_CREATED)


class WishlistRemoveItemView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, pk):
        wishlist, _ = Wishlist.objects.get_or_create(user=request.user)
        WishlistItem.objects.filter(wishlist=wishlist, pk=pk).delete()
        return Response(serialize_wishlist(wishlist, request))
