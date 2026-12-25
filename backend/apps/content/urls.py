from django.urls import path

from .views import ContactCreateView, HomepageConfigView, NewsletterSubscribeView, PolicyDetailView

urlpatterns = [
    path("homepage/", HomepageConfigView.as_view(), name="content-homepage"),
    path("policies/<slug:slug>/", PolicyDetailView.as_view(), name="content-policy"),
    path("newsletter/subscribe/", NewsletterSubscribeView.as_view(), name="newsletter-subscribe"),
    path("contact/", ContactCreateView.as_view(), name="contact-create"),
]
