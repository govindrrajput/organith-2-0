from rest_framework import permissions, serializers, status, views
from rest_framework.response import Response

from .models import Banner, ContactMessage, HomepageSection, NewsletterSubscriber, StorePolicy


class BannerSerializer(serializers.ModelSerializer):
    resolved_image = serializers.SerializerMethodField()

    class Meta:
        model = Banner
        fields = [
            "id",
            "title",
            "subtitle",
            "cta_label",
            "cta_url",
            "resolved_image",
            "image_url",
            "placement",
            "display_order",
            "is_active",
        ]

    def get_resolved_image(self, obj):
        if obj.image:
            request = self.context.get("request")
            return request.build_absolute_uri(obj.image.url) if request else obj.image.url
        return obj.image_url or ""


class HomepageSectionSerializer(serializers.ModelSerializer):
    class Meta:
        model = HomepageSection
        fields = ["id", "key", "title", "subtitle", "section_type", "config", "display_order", "is_active"]


class StorePolicySerializer(serializers.ModelSerializer):
    class Meta:
        model = StorePolicy
        fields = ["slug", "title", "content", "is_placeholder", "updated_at"]


class HomepageConfigView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        sections = HomepageSection.objects.filter(is_active=True)
        banners = Banner.objects.filter(is_active=True)
        return Response(
            {
                "sections": HomepageSectionSerializer(sections, many=True).data,
                "banners": BannerSerializer(banners, many=True, context={"request": request}).data,
            }
        )


class PolicyDetailView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request, slug):
        policy = StorePolicy.objects.filter(slug=slug).first()
        if not policy:
            return Response({"error": True, "message": "Policy not found."}, status=404)
        return Response(StorePolicySerializer(policy).data)


class NewsletterSubscribeView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = str(request.data.get("email", "")).strip().lower()
        if not email or "@" not in email:
            return Response({"error": True, "message": "Please enter a valid email address."}, status=400)
        obj, created = NewsletterSubscriber.objects.get_or_create(email=email, defaults={"is_active": True})
        if not created and not obj.is_active:
            obj.is_active = True
            obj.save(update_fields=["is_active"])
        return Response(
            {"message": "Thank you for subscribing to Organith updates and seasonal offers."},
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class ContactCreateView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        name = str(request.data.get("name", "")).strip()
        email = str(request.data.get("email", "")).strip().lower()
        phone = str(request.data.get("phone", "")).strip()
        subject = str(request.data.get("subject", "")).strip()
        message = str(request.data.get("message", "")).strip()
        if not name or not email or not message:
            return Response({"error": True, "message": "Name, email, and message are required."}, status=400)
        msg = ContactMessage.objects.create(
            name=name, email=email, phone=phone, subject=subject, message=message
        )
        return Response(
            {"id": msg.id, "message": "Your message has been received. Our team will respond shortly."},
            status=status.HTTP_201_CREATED,
        )
