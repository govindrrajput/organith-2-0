# Organith 2.O — Normalized PostgreSQL Database Schema

All monetary columns use `DECIMAL(12, 2)` (`DecimalField`). Never floating point.
All primary records include `created_at` and `updated_at` UTC timestamps. Soft-deletion (`is_active` / `deleted_at`) is applied to catalog and user-facing records where audit history must be preserved.

## Domain Model Inventory (30 Models)

### A. Accounts & Security (`apps/accounts`)
1. **Role** — `id`, `code` (unique: `CUSTOMER`, `ADMIN`, `MANAGER`, `INVENTORY_MANAGER`, `ORDER_MANAGER`), `name`, `description`
2. **User** — Custom `AbstractBaseUser` + `PermissionsMixin`, `email` (unique, indexed), `full_name`, `mobile_number`, `role` (FK → Role), `is_email_verified`, `is_active`, `is_staff`, `terms_accepted_at`, `created_at`, `updated_at`
3. **UserProfile** — `user` (1:1 → User), `avatar`, `date_of_birth`, `preferred_language`, `marketing_opt_in`
4. **Address** — `user` (FK → User), `label`, `recipient_name`, `phone`, `line1`, `line2`, `city`, `state`, `postal_code`, `country`, `is_default`
5. **EmailVerification** — `user` (FK → User), `token_hash` (SHA-256, unique, indexed), `expires_at`, `used_at`, `created_at`
6. **PasswordResetToken** — `user` (FK → User), `token_hash` (SHA-256, unique, indexed), `expires_at`, `used_at`, `created_at`

### B. Catalog & Inventory (`apps/catalog`, `apps/inventory`)
7. **Category** — `name`, `slug` (unique, indexed), `description`, `banner_image`, `display_order`, `is_featured`, `is_active`
8. **Product** — `name`, `slug` (unique, indexed), `short_description`, `full_description`, `categories` (M2M → Category), `primary_category` (FK → Category), `ingredients`, `usage_instructions`, `storage_instructions`, `shipping_info`, `is_featured`, `is_best_seller`, `is_new_arrival`, `is_weekly_deal`, `is_active`, `meta_title`, `meta_description`, `created_at`, `updated_at`
9. **ProductImage** — `product` (FK → Product), `variant` (nullable FK → ProductVariant), `image`, `alt_text`, `is_primary`, `display_order`
10. **ProductVariant** — `product` (FK → Product), `name` (e.g., `500g`, `1kg`), `weight_grams`, `sku` (unique, indexed), `regular_price` (Decimal), `sale_price` (Decimal), `is_default`, `is_active`
11. **ProductSpecification** — `product` (FK → Product), `label`, `value`, `display_order`
12. **ProductFAQ** — `product` (FK → Product), `question`, `answer`, `display_order`, `is_active`
13. **Inventory** — `variant` (1:1 → ProductVariant), `stock_quantity`, `reserved_quantity`, `low_stock_threshold`, `allow_backorder`, `updated_at`

### C. Cart & Wishlist (`apps/cart`, `apps/wishlist`)
14. **Cart** — `user` (nullable FK → User), `session_key` (nullable, indexed), `coupon` (nullable FK → Coupon), `created_at`, `updated_at`
15. **CartItem** — `cart` (FK → Cart), `variant` (FK → ProductVariant), `quantity` (PositiveInteger), unique `(cart, variant)`
16. **Wishlist** — `user` (1:1 → User), `created_at`
17. **WishlistItem** — `wishlist` (FK → Wishlist), `product` (FK → Product), `variant` (nullable FK → ProductVariant), `created_at`, unique `(wishlist, product)`

### D. Promotions (`apps/promotions`)
18. **Coupon** — `code` (unique, uppercase, indexed), `description`, `discount_type` (`PERCENT` | `FIXED`), `discount_value` (Decimal), `min_order_amount` (Decimal), `max_discount_amount` (nullable Decimal), `usage_limit`, `per_user_limit`, `valid_from`, `valid_until`, `is_active`
19. **CouponUsage** — `coupon` (FK → Coupon), `user` (nullable FK → User), `order` (FK → Order), `discount_applied` (Decimal), `used_at`

### E. Orders, Payments & Shipping (`apps/orders`, `apps/payments`, `apps/shipping`)
20. **Order** — `order_number` (unique, indexed, e.g. `ORG-20261225-XXXX`), `user` (nullable FK → User), `customer_email`, `customer_name`, `customer_phone`, `shipping_address_snapshot` (JSON), `status` (enum: `PENDING`, `CONFIRMED`, `PROCESSING`, `PACKED`, `SHIPPED`, `OUT_FOR_DELIVERY`, `DELIVERED`, `CANCELLED`, `REFUND_INITIATED`, `REFUNDED`), `payment_method` (`COD` | `ONLINE`), `payment_status` (`PENDING`, `PAID`, `FAILED`, `REFUNDED`), `subtotal`, `discount_amount`, `shipping_charge`, `total_amount` (all Decimal), `coupon_code`, `idempotency_key` (unique, nullable, indexed), `notes`, `created_at`, `updated_at`
21. **OrderItem** — `order` (FK → Order), `product` (nullable FK → Product, SET_NULL), `variant` (nullable FK → ProductVariant, SET_NULL), `product_name`, `variant_name`, `sku`, `unit_price` (Decimal), `quantity`, `line_total` (Decimal)
22. **Payment** — `order` (FK → Order), `provider` (`RAZORPAY` | `COD`), `provider_order_id`, `provider_payment_id`, `provider_signature`, `amount` (Decimal), `currency` (`INR`), `status`, `raw_payload` (JSON, sanitized), `created_at`, `updated_at`
23. **Shipment** — `order` (1:1 → Order), `courier_name`, `tracking_number`, `tracking_url`, `estimated_delivery`, `dispatched_at`, `delivered_at`

### F. Reviews, Content, Notifications & Audit (`apps/reviews`, `apps/content`, `apps/notifications`, `apps/common`)
24. **Review** — `product` (FK → Product), `user` (FK → User), `rating` (1–5), `title`, `body`, `is_verified_purchase`, `is_approved`, `created_at`, unique `(product, user)`
25. **NewsletterSubscriber** — `email` (unique), `is_active`, `subscribed_at`
26. **ContactMessage** — `name`, `email`, `phone`, `subject`, `message`, `is_resolved`, `created_at`
27. **EmailLog** — `recipient`, `subject`, `template_name`, `event_type`, `idempotency_key` (unique, nullable), `status` (`QUEUED`, `SENT`, `FAILED`), `error_message`, `sent_at`, `created_at`
28. **AuditLog** — `actor` (nullable FK → User), `action`, `resource_type`, `resource_id`, `metadata` (JSON), `ip_address`, `created_at`
29. **HomepageSection** — `key` (unique), `title`, `subtitle`, `section_type`, `config` (JSON), `display_order`, `is_active`
30. **Banner** — `title`, `subtitle`, `cta_label`, `cta_url`, `image`, `placement` (`HERO`, `PROMO`, `CATEGORY`), `display_order`, `is_active`
