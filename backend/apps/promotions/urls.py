from django.urls import path

from .views import ActiveOffersView, ValidateCouponView

urlpatterns = [
    path("validate/", ValidateCouponView.as_view(), name="coupon-validate"),
    path("offers/", ActiveOffersView.as_view(), name="active-offers"),
]
