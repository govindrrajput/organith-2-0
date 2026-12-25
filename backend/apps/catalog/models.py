from decimal import Decimal

from django.db import models
from django.utils.text import slugify

from apps.common.models import TimeStampedModel


class Category(TimeStampedModel):
    name = models.CharField(max_length=120, unique=True)
    slug = models.SlugField(max_length=140, unique=True, db_index=True)
    description = models.TextField(blank=True, default="")
    banner_image = models.ImageField(upload_to="categories/", null=True, blank=True)
    image_url = models.CharField(max_length=255, blank=True, default="")
    display_order = models.PositiveIntegerField(default=0)
    is_featured = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["display_order", "name"]
        verbose_name_plural = "Categories"

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Product(TimeStampedModel):
    name = models.CharField(max_length=200)
    slug = models.SlugField(max_length=220, unique=True, db_index=True)
    short_description = models.TextField(blank=True, default="")
    full_description = models.TextField(blank=True, default="")
    primary_category = models.ForeignKey(
        Category,
        on_delete=models.PROTECT,
        related_name="primary_products",
    )
    categories = models.ManyToManyField(Category, related_name="products", blank=True)
    ingredients = models.TextField(blank=True, default="")
    usage_instructions = models.TextField(blank=True, default="")
    storage_instructions = models.TextField(blank=True, default="")
    shipping_info = models.TextField(
        blank=True,
        default="Ships across India in 1–2 business days. Free shipping on orders ₹499 and above (₹59 below ₹499).",
    )
    is_featured = models.BooleanField(default=False, db_index=True)
    is_best_seller = models.BooleanField(default=False, db_index=True)
    is_new_arrival = models.BooleanField(default=False)
    is_weekly_deal = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True, db_index=True)
    meta_title = models.CharField(max_length=200, blank=True, default="")
    meta_description = models.CharField(max_length=300, blank=True, default="")

    class Meta:
        ordering = ["-is_best_seller", "-is_featured", "name"]

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    @property
    def default_variant(self):
        variants = list(self.variants.all())
        active = [v for v in variants if v.is_active]
        if not active:
            return None
        for v in active:
            if v.is_default:
                return v
        return active[0]

    def __str__(self):
        return self.name


class ProductVariant(TimeStampedModel):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="variants")
    name = models.CharField(max_length=80)
    weight_grams = models.PositiveIntegerField(null=True, blank=True)
    sku = models.CharField(max_length=80, unique=True, db_index=True)
    regular_price = models.DecimalField(max_digits=12, decimal_places=2)
    sale_price = models.DecimalField(max_digits=12, decimal_places=2)
    is_default = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["weight_grams", "sale_price", "id"]

    @property
    def discount_amount(self) -> Decimal:
        if self.regular_price and self.regular_price > self.sale_price:
            return self.regular_price - self.sale_price
        return Decimal("0.00")

    @property
    def discount_percent(self) -> int:
        if self.regular_price and self.regular_price > self.sale_price and self.regular_price > 0:
            pct = ((self.regular_price - self.sale_price) / self.regular_price) * Decimal("100")
            return int(round(pct))
        return 0

    def __str__(self):
        return f"{self.product.name} — {self.name}"


class ProductImage(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="images")
    variant = models.ForeignKey(
        ProductVariant, null=True, blank=True, on_delete=models.SET_NULL, related_name="images"
    )
    image = models.ImageField(upload_to="products/", null=True, blank=True)
    image_url = models.CharField(max_length=255, blank=True, default="")
    alt_text = models.CharField(max_length=200, blank=True, default="")
    is_primary = models.BooleanField(default=False)
    display_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["-is_primary", "display_order", "id"]

    def __str__(self):
        return f"Image({self.product.name})"


class ProductSpecification(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="specifications")
    label = models.CharField(max_length=120)
    value = models.CharField(max_length=255)
    display_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["display_order", "id"]


class ProductFAQ(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="faqs")
    question = models.CharField(max_length=300)
    answer = models.TextField()
    display_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["display_order", "id"]
