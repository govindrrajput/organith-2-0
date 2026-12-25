from django.db.models import Avg, Count, Min, Q
from rest_framework import generics, permissions, views
from rest_framework.response import Response

from apps.common.throttling import SearchRateThrottle

from .models import Category, Product
from .serializers import CategorySerializer, ProductDetailSerializer, ProductListSerializer


def base_product_queryset():
    return (
        Product.objects.filter(is_active=True)
        .select_related("primary_category")
        .prefetch_related("variants__inventory", "images", "categories")
        .annotate(
            min_price=Min("variants__sale_price"),
            average_rating=Avg("reviews__rating", filter=Q(reviews__is_approved=True)),
            review_count=Count("reviews", filter=Q(reviews__is_approved=True), distinct=True),
        )
    )


class CategoryListView(generics.ListAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = CategorySerializer
    pagination_class = None

    def get_queryset(self):
        return (
            Category.objects.filter(is_active=True)
            .annotate(product_count=Count("products", filter=Q(products__is_active=True), distinct=True))
            .order_by("display_order", "name")
        )


class CategoryDetailView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request, slug):
        category = (
            Category.objects.filter(slug=slug, is_active=True)
            .annotate(product_count=Count("products", filter=Q(products__is_active=True), distinct=True))
            .first()
        )
        if not category:
            return Response({"error": True, "message": "Category not found."}, status=404)
        products = base_product_queryset().filter(
            Q(categories=category) | Q(primary_category=category)
        ).distinct()
        return Response(
            {
                "category": CategorySerializer(category, context={"request": request}).data,
                "products": ProductListSerializer(products, many=True, context={"request": request}).data,
            }
        )


class ProductListView(generics.ListAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = ProductListSerializer

    def get_queryset(self):
        qs = base_product_queryset()
        params = self.request.query_params

        category_slug = params.get("category")
        if category_slug:
            qs = qs.filter(Q(categories__slug=category_slug) | Q(primary_category__slug=category_slug)).distinct()

        search = params.get("search") or params.get("q")
        if search:
            qs = qs.filter(
                Q(name__icontains=search)
                | Q(short_description__icontains=search)
                | Q(ingredients__icontains=search)
                | Q(primary_category__name__icontains=search)
            )

        if params.get("featured") == "true":
            qs = qs.filter(is_featured=True)
        if params.get("best_seller") == "true":
            qs = qs.filter(is_best_seller=True)
        if params.get("new_arrival") == "true":
            qs = qs.filter(is_new_arrival=True)
        if params.get("weekly_deal") == "true":
            qs = qs.filter(is_weekly_deal=True)

        min_price = params.get("min_price")
        if min_price:
            qs = qs.filter(variants__sale_price__gte=min_price).distinct()
        max_price = params.get("max_price")
        if max_price:
            qs = qs.filter(variants__sale_price__lte=max_price).distinct()

        ordering = params.get("ordering", "popular")
        order_map = {
            "popular": ("-is_best_seller", "-is_featured", "name"),
            "price_asc": ("min_price", "name"),
            "price_desc": ("-min_price", "name"),
            "newest": ("-created_at",),
            "name": ("name",),
        }
        return qs.order_by(*order_map.get(ordering, order_map["popular"]))


class ProductFeaturedView(generics.ListAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = ProductListSerializer
    pagination_class = None

    def get_queryset(self):
        return base_product_queryset().filter(is_featured=True)


class ProductBestSellersView(generics.ListAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = ProductListSerializer
    pagination_class = None

    def get_queryset(self):
        return base_product_queryset().filter(is_best_seller=True)


class ProductSearchView(views.APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [SearchRateThrottle]

    def get(self, request):
        q = (request.query_params.get("q") or "").strip()
        qs = base_product_queryset()
        if q:
            qs = qs.filter(
                Q(name__icontains=q)
                | Q(short_description__icontains=q)
                | Q(ingredients__icontains=q)
                | Q(primary_category__name__icontains=q)
            )
        results = ProductListSerializer(qs[:20], many=True, context={"request": request}).data
        popular = [
            "Desi Cow Ghee",
            "Desi Gud",
            "Aprajita Tea",
            "Hawan Samagri",
            "Multani Mitti",
            "Neem Powder",
        ]
        return Response({"query": q, "count": len(results), "results": results, "popular_searches": popular})


class ProductDetailView(generics.RetrieveAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = ProductDetailSerializer
    lookup_field = "slug"

    def get_queryset(self):
        return (
            Product.objects.filter(is_active=True)
            .select_related("primary_category")
            .prefetch_related(
                "categories",
                "variants__inventory",
                "images",
                "specifications",
                "faqs",
            )
        )
