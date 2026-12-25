from django.urls import path

from .views import (
    CategoryDetailView,
    CategoryListView,
    ProductBestSellersView,
    ProductDetailView,
    ProductFeaturedView,
    ProductListView,
    ProductSearchView,
)

urlpatterns = [
    path("categories/", CategoryListView.as_view(), name="category-list"),
    path("categories/<slug:slug>/", CategoryDetailView.as_view(), name="category-detail"),
    path("products/", ProductListView.as_view(), name="product-list"),
    path("products/featured/", ProductFeaturedView.as_view(), name="product-featured"),
    path("products/best-sellers/", ProductBestSellersView.as_view(), name="product-best-sellers"),
    path("products/search/", ProductSearchView.as_view(), name="product-search"),
    path("products/<slug:slug>/", ProductDetailView.as_view(), name="product-detail"),
]
