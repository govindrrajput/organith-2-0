from django.db import models

from apps.common.models import TimeStampedModel


class NewsletterSubscriber(models.Model):
    email = models.EmailField(unique=True)
    is_active = models.BooleanField(default=True)
    subscribed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-subscribed_at"]


class ContactMessage(models.Model):
    name = models.CharField(max_length=150)
    email = models.EmailField()
    phone = models.CharField(max_length=20, blank=True, default="")
    subject = models.CharField(max_length=200, blank=True, default="")
    message = models.TextField()
    is_resolved = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class HomepageSection(TimeStampedModel):
    key = models.CharField(max_length=64, unique=True)
    title = models.CharField(max_length=200)
    subtitle = models.TextField(blank=True, default="")
    section_type = models.CharField(max_length=64)
    config = models.JSONField(default=dict, blank=True)
    display_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["display_order", "id"]


class Banner(TimeStampedModel):
    title = models.CharField(max_length=200)
    subtitle = models.TextField(blank=True, default="")
    cta_label = models.CharField(max_length=80, blank=True, default="Shop Now")
    cta_url = models.CharField(max_length=255, blank=True, default="/shop")
    image = models.ImageField(upload_to="banners/", null=True, blank=True)
    image_url = models.CharField(max_length=255, blank=True, default="")
    placement = models.CharField(max_length=32, default="HERO")
    display_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["display_order", "id"]


class StorePolicy(TimeStampedModel):
    slug = models.SlugField(max_length=80, unique=True)
    title = models.CharField(max_length=200)
    content = models.TextField()
    is_placeholder = models.BooleanField(default=False)

    def __str__(self):
        return self.title
