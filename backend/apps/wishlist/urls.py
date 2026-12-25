from django.urls import path

from .views import WishlistAddItemView, WishlistRemoveItemView, WishlistView

urlpatterns = [
    path("", WishlistView.as_view(), name="wishlist-detail"),
    path("items/", WishlistAddItemView.as_view(), name="wishlist-add"),
    path("items/<int:pk>/", WishlistRemoveItemView.as_view(), name="wishlist-remove"),
]
