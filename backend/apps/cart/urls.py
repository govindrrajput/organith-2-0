from django.urls import path

from .views import CartAddItemView, CartApplyCouponView, CartDetailView, CartItemUpdateDeleteView

urlpatterns = [
    path("", CartDetailView.as_view(), name="cart-detail"),
    path("items/", CartAddItemView.as_view(), name="cart-add-item"),
    path("items/<int:pk>/", CartItemUpdateDeleteView.as_view(), name="cart-item-detail"),
    path("coupon/", CartApplyCouponView.as_view(), name="cart-apply-coupon"),
]
