from django.urls import path

from .views import (
    CheckoutSummaryView,
    OrderCancelView,
    OrderCreateListView,
    OrderDetailView,
    OrderInvoiceView,
)

urlpatterns = [
    path("checkout/", CheckoutSummaryView.as_view(), name="checkout-summary"),
    path("orders/", OrderCreateListView.as_view(), name="orders-list-create"),
    path("orders/<str:order_ref>/", OrderDetailView.as_view(), name="order-detail"),
    path("orders/<str:order_ref>/cancel/", OrderCancelView.as_view(), name="order-cancel"),
    path("orders/<str:order_ref>/invoice/", OrderInvoiceView.as_view(), name="order-invoice"),
]
