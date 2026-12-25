from rest_framework import permissions, serializers, status, views
from rest_framework.response import Response

from apps.catalog.models import Product
from apps.orders.models import OrderItem

from .models import Review


class ReviewSerializer(serializers.ModelSerializer):
    author_name = serializers.CharField(source="user.full_name", read_only=True)

    class Meta:
        model = Review
        fields = [
            "id",
            "author_name",
            "rating",
            "title",
            "body",
            "is_verified_purchase",
            "created_at",
        ]


class ProductReviewsView(views.APIView):
    def get_permissions(self):
        if self.request.method == "POST":
            return [permissions.IsAuthenticated()]
        return [permissions.AllowAny()]

    def get(self, request, slug):
        product = Product.objects.filter(slug=slug, is_active=True).first()
        if not product:
            return Response({"error": True, "message": "Product not found."}, status=404)
        reviews = product.reviews.filter(is_approved=True).select_related("user")
        return Response(ReviewSerializer(reviews, many=True).data)

    def post(self, request, slug):
        product = Product.objects.filter(slug=slug, is_active=True).first()
        if not product:
            return Response({"error": True, "message": "Product not found."}, status=404)
        try:
            rating = int(request.data.get("rating", 0))
        except (ValueError, TypeError):
            rating = 0
        body = str(request.data.get("body", "")).strip()
        title = str(request.data.get("title", "")).strip()
        if rating < 1 or rating > 5 or not body:
            return Response(
                {"error": True, "message": "Please provide a rating (1–5) and a review message."},
                status=400,
            )
        verified = OrderItem.objects.filter(order__user=request.user, product=product).exists()
        review, created = Review.objects.update_or_create(
            product=product,
            user=request.user,
            defaults={
                "rating": rating,
                "title": title,
                "body": body,
                "is_verified_purchase": verified,
                "is_approved": True,
            },
        )
        return Response(
            ReviewSerializer(review).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )
