from django.urls import path

from .views import CreateRazorpayOrderView, RazorpayWebhookView, VerifyRazorpayPaymentView

urlpatterns = [
    path("create/", CreateRazorpayOrderView.as_view(), name="payment-create"),
    path("verify/", VerifyRazorpayPaymentView.as_view(), name="payment-verify"),
    path("webhook/", RazorpayWebhookView.as_view(), name="payment-webhook"),
]
