from django.urls import path

from .views import (
    AdminCouponsView,
    AdminCustomersListView,
    AdminDashboardSummaryView,
    AdminInventoryListUpdateView,
    AdminLogsAndMessagesView,
    AdminOrderListView,
    AdminOrderStatusUpdateView,
    AdminProductsListView,
)

urlpatterns = [
    path("dashboard/", AdminDashboardSummaryView.as_view(), name="admin-dashboard"),
    path("orders/", AdminOrderListView.as_view(), name="admin-orders"),
    path("orders/<str:order_ref>/status/", AdminOrderStatusUpdateView.as_view(), name="admin-order-status"),
    path("inventory/", AdminInventoryListUpdateView.as_view(), name="admin-inventory"),
    path("inventory/<int:pk>/", AdminInventoryListUpdateView.as_view(), name="admin-inventory-detail"),
    path("products/", AdminProductsListView.as_view(), name="admin-products"),
    path("products/<int:pk>/", AdminProductsListView.as_view(), name="admin-product-detail"),
    path("customers/", AdminCustomersListView.as_view(), name="admin-customers"),
    path("coupons/", AdminCouponsView.as_view(), name="admin-coupons"),
    path("logs/", AdminLogsAndMessagesView.as_view(), name="admin-logs"),
]
