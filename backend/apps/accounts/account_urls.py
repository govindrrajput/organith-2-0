from django.urls import path

from .views import AddressDetailView, AddressListCreateView, ProfileView

urlpatterns = [
    path("profile/", ProfileView.as_view(), name="account-profile"),
    path("addresses/", AddressListCreateView.as_view(), name="account-addresses"),
    path("addresses/<int:pk>/", AddressDetailView.as_view(), name="account-address-detail"),
]
