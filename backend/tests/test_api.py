from decimal import Decimal

import pytest
from django.core.management import call_command
from rest_framework.test import APIClient

from apps.accounts.models import EmailVerification, User
from apps.catalog.models import ProductVariant


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def seeded_db(db):
    call_command("seed_organith")


def test_health_check(api_client, db):
    res = api_client.get("/api/v1/health/")
    assert res.status_code == 200
    assert res.data["status"] == "ok"


def test_seeded_catalog_preserves_reference_data(api_client, seeded_db):
    cats = api_client.get("/api/v1/categories/")
    assert cats.status_code == 200
    assert len(cats.data) == 5

    prods = api_client.get("/api/v1/products/")
    assert prods.status_code == 200
    assert prods.data["count"] == 7

    ghee = api_client.get("/api/v1/products/desi-cow-ghee-bilona-method/")
    assert ghee.status_code == 200
    variant_prices = {v["name"]: v["sale_price"] for v in ghee.data["variants"]}
    assert variant_prices["500g"] == "800.00"
    assert variant_prices["1kg"] == "1600.00"
    assert variant_prices["5kg"] == "8000.00"
    assert variant_prices["10kg"] == "16000.00"


def test_register_verify_login_and_rbac(api_client, seeded_db):
    reg = api_client.post(
        "/api/v1/auth/register/",
        {
            "full_name": "Asha Verma",
            "email": "asha@example.com",
            "mobile_number": "+919876543210",
            "password": "StrongPassword!123",
            "confirm_password": "StrongPassword!123",
            "terms_accepted": True,
        },
        format="json",
    )
    assert reg.status_code == 201
    user = User.objects.get(email="asha@example.com")
    assert user.is_email_verified is False
    assert EmailVerification.objects.filter(user=user).count() == 1

    # Login sets HttpOnly cookies
    login = api_client.post(
        "/api/v1/auth/login/",
        {"email": "asha@example.com", "password": "StrongPassword!123"},
        format="json",
    )
    assert login.status_code == 200
    assert "organith_access" in login.cookies

    # Customer cannot access admin dashboard
    adm = api_client.get("/api/v1/admin/dashboard/")
    assert adm.status_code == 403

    # Admin can access dashboard
    admin_client = APIClient()
    admin_login = admin_client.post(
        "/api/v1/auth/login/",
        {"email": "admin@organith.local", "password": "ChangeMe@2026!"},
        format="json",
    )
    assert admin_login.status_code == 200
    adm_ok = admin_client.get("/api/v1/admin/dashboard/")
    assert adm_ok.status_code == 200
    assert "metrics" in adm_ok.data


def test_cart_shipping_coupon_and_idempotent_order(api_client, seeded_db):
    gud_500 = ProductVariant.objects.get(sku="ORG-GUD-500G")
    ghee_500 = ProductVariant.objects.get(sku="ORG-GHEE-500G")
    initial_stock = ghee_500.inventory.stock_quantity

    # Below 499 => ₹59 shipping
    res = api_client.post(
        "/api/v1/cart/items/",
        {"variant_id": gud_500.id, "quantity": 1},
        format="json",
        HTTP_X_SESSION_KEY="test_sess_1",
    )
    assert res.status_code == 201
    assert Decimal(res.data["shipping_charge"]) == Decimal("59.00")

    # Add ghee => above 499 => FREE shipping
    res2 = api_client.post(
        "/api/v1/cart/items/",
        {"variant_id": ghee_500.id, "quantity": 1},
        format="json",
        HTTP_X_SESSION_KEY="test_sess_1",
    )
    assert res2.status_code == 201
    assert Decimal(res2.data["shipping_charge"]) == Decimal("0.00")

    # Apply PURE10 coupon
    coup = api_client.post(
        "/api/v1/cart/coupon/",
        {"code": "PURE10"},
        format="json",
        HTTP_X_SESSION_KEY="test_sess_1",
    )
    assert coup.status_code == 200
    assert coup.data["coupon_code"] == "PURE10"
    assert Decimal(coup.data["coupon_discount"]) > Decimal("0.00")

    # Unauthenticated order placement must be rejected with 401
    order_payload = {
        "customer_name": "Rohan Singh",
        "customer_email": "rohan@example.com",
        "customer_phone": "9876543210",
        "payment_method": "COD",
        "shipping_address": {
            "line1": "12 Green Lane",
            "city": "Meerut",
            "state": "Uttar Pradesh",
            "postal_code": "250001",
        },
    }
    unauth = api_client.post(
        "/api/v1/orders/",
        order_payload,
        format="json",
        HTTP_X_SESSION_KEY="test_sess_1",
        HTTP_IDEMPOTENCY_KEY="idem-unauth-001",
    )
    assert unauth.status_code == 401

    # Register & login customer (merges guest cart test_sess_1 automatically)
    api_client.post(
        "/api/v1/auth/register/",
        {
            "full_name": "Rohan Singh",
            "email": "rohan@example.com",
            "mobile_number": "9876543210",
            "password": "StrongPassword!123",
            "confirm_password": "StrongPassword!123",
            "terms_accepted": True,
        },
        format="json",
    )
    login = api_client.post(
        "/api/v1/auth/login/",
        {
            "email": "rohan@example.com",
            "password": "StrongPassword!123",
            "session_key": "test_sess_1",
        },
        format="json",
    )
    assert login.status_code == 200

    # Place order with idempotency key twice => returns same order, decrements stock once
    o1 = api_client.post(
        "/api/v1/orders/",
        order_payload,
        format="json",
        HTTP_IDEMPOTENCY_KEY="idem-test-001",
    )
    o2 = api_client.post(
        "/api/v1/orders/",
        order_payload,
        format="json",
        HTTP_IDEMPOTENCY_KEY="idem-test-001",
    )
    assert o1.status_code == 201
    assert o2.status_code == 200
    assert o1.data["order_number"] == o2.data["order_number"]

    ghee_500.inventory.refresh_from_db()
    assert ghee_500.inventory.stock_quantity == initial_stock - 1


def test_email_otp_login_flow(api_client, seeded_db):
    from django.core import mail
    import re

    api_client.post(
        "/api/v1/auth/register/",
        {
            "full_name": "Meera Nair",
            "email": "meera@example.com",
            "mobile_number": "9876543211",
            "password": "StrongPassword!123",
            "confirm_password": "StrongPassword!123",
            "terms_accepted": True,
        },
        format="json",
    )
    mail.outbox.clear()

    req = api_client.post("/api/v1/auth/otp/request/", {"email": "meera@example.com"}, format="json")
    assert req.status_code == 200
    assert len(mail.outbox) == 1
    match = re.search(r"\b(\d{6})\b", mail.outbox[0].subject)
    assert match is not None
    otp_code = match.group(1)

    bad = api_client.post(
        "/api/v1/auth/otp/verify/", {"email": "meera@example.com", "otp": "000000"}, format="json"
    )
    assert bad.status_code == 401

    good = api_client.post(
        "/api/v1/auth/otp/verify/", {"email": "meera@example.com", "otp": otp_code}, format="json"
    )
    assert good.status_code == 200
    assert "organith_access" in good.cookies

