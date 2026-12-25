from django.db.models import Avg, Count
from rest_framework import serializers

from .models import Category, Product, ProductFAQ, ProductImage, ProductSpecification, ProductVariant


class CategorySerializer(serializers.ModelSerializer):
    product_count = serializers.IntegerField(read_only=True, default=0)
    resolved_banner = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = [
            "id",
            "name",
            "slug",
            "description",
            "resolved_banner",
            "image_url",
            "display_order",
            "is_featured",
            "product_count",
        ]

    def get_resolved_banner(self, obj):
        if obj.banner_image:
            request = self.context.get("request")
            return request.build_absolute_uri(obj.banner_image.url) if request else obj.banner_image.url
        return obj.image_url or ""


class ProductImageSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()

    class Meta:
        model = ProductImage
        fields = ["id", "variant", "url", "alt_text", "is_primary", "display_order"]

    def get_url(self, obj):
        if obj.image:
            request = self.context.get("request")
            return request.build_absolute_uri(obj.image.url) if request else obj.image.url
        return obj.image_url or ""


class ProductVariantSerializer(serializers.ModelSerializer):
    discount_amount = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    discount_percent = serializers.IntegerField(read_only=True)
    available_quantity = serializers.SerializerMethodField()
    in_stock = serializers.SerializerMethodField()
    is_low_stock = serializers.SerializerMethodField()

    class Meta:
        model = ProductVariant
        fields = [
            "id",
            "name",
            "weight_grams",
            "sku",
            "regular_price",
            "sale_price",
            "discount_amount",
            "discount_percent",
            "is_default",
            "is_active",
            "available_quantity",
            "in_stock",
            "is_low_stock",
        ]

    def get_available_quantity(self, obj):
        inv = getattr(obj, "inventory", None)
        return inv.available_quantity if inv else 0

    def get_in_stock(self, obj):
        inv = getattr(obj, "inventory", None)
        return inv.in_stock if inv else False

    def get_is_low_stock(self, obj):
        inv = getattr(obj, "inventory", None)
        return inv.is_low_stock if inv else False


class ProductSpecificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductSpecification
        fields = ["id", "label", "value", "display_order"]


class ProductFAQSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductFAQ
        fields = ["id", "question", "answer", "display_order"]


class ProductListSerializer(serializers.ModelSerializer):
    primary_category = CategorySerializer(read_only=True)
    default_variant = serializers.SerializerMethodField()
    primary_image = serializers.SerializerMethodField()
    variants = ProductVariantSerializer(many=True, read_only=True)
    average_rating = serializers.FloatField(read_only=True, default=0.0)
    review_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Product
        fields = [
            "id",
            "name",
            "slug",
            "short_description",
            "primary_category",
            "default_variant",
            "variants",
            "primary_image",
            "is_featured",
            "is_best_seller",
            "is_new_arrival",
            "is_weekly_deal",
            "average_rating",
            "review_count",
        ]

    def get_default_variant(self, obj):
        variant = obj.default_variant
        if not variant:
            return None
        return ProductVariantSerializer(variant, context=self.context).data

    def get_primary_image(self, obj):
        images = list(obj.images.all())
        if not images:
            return ""
        img = next((i for i in images if i.is_primary), images[0])
        return ProductImageSerializer(img, context=self.context).data.get("url", "")


class ProductDetailSerializer(serializers.ModelSerializer):
    primary_category = CategorySerializer(read_only=True)
    categories = CategorySerializer(many=True, read_only=True)
    variants = ProductVariantSerializer(many=True, read_only=True)
    images = ProductImageSerializer(many=True, read_only=True)
    specifications = ProductSpecificationSerializer(many=True, read_only=True)
    faqs = ProductFAQSerializer(many=True, read_only=True)
    related_products = serializers.SerializerMethodField()
    average_rating = serializers.SerializerMethodField()
    review_count = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            "id",
            "name",
            "slug",
            "short_description",
            "full_description",
            "primary_category",
            "categories",
            "ingredients",
            "usage_instructions",
            "storage_instructions",
            "shipping_info",
            "is_featured",
            "is_best_seller",
            "is_new_arrival",
            "is_weekly_deal",
            "meta_title",
            "meta_description",
            "variants",
            "images",
            "specifications",
            "faqs",
            "related_products",
            "average_rating",
            "review_count",
            "created_at",
            "updated_at",
        ]

    def get_related_products(self, obj):
        qs = (
            Product.objects.filter(is_active=True, primary_category=obj.primary_category)
            .exclude(pk=obj.pk)
            .select_related("primary_category")
            .prefetch_related("variants__inventory", "images")[:4]
        )
        return ProductListSerializer(qs, many=True, context=self.context).data

    def get_average_rating(self, obj):
        agg = obj.reviews.filter(is_approved=True).aggregate(avg=Avg("rating"))
        return round(float(agg["avg"] or 0.0), 1)

    def get_review_count(self, obj):
        agg = obj.reviews.filter(is_approved=True).aggregate(cnt=Count("id"))
        return agg["cnt"] or 0
