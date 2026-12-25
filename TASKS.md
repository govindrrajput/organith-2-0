# Organith 2.O — Implementation Checklist

## Phase 1: Research & Architecture
- [x] Inspect workspace and installed runtimes
- [x] Research `https://organith.store/` categories, products, pricing, and policies
- [x] Create `docs/content-inventory.md`
- [x] Create `docs/architecture.md`
- [x] Create `docs/database-schema.md`
- [x] Initialize `DEVELOPMENT_STATUS.md` and `TASKS.md`

## Phase 2: Project Foundation
- [ ] Create monorepo structure (`frontend/`, `backend/`, `infrastructure/`, `docs/`)
- [ ] Set up `.env.example`, `.gitignore`, and `docker-compose.yml`
- [ ] Initialize Django + DRF backend with Python virtual environment
- [ ] Initialize React + Vite + Tailwind CSS + Framer Motion + TanStack Query frontend

## Phase 3: Backend & Database (All 30 Models & Seed Data)
- [ ] Implement `accounts`, `catalog`, `inventory`, `cart`, `wishlist` apps
- [ ] Implement `promotions`, `orders`, `payments`, `shipping`, `reviews` apps
- [ ] Implement `notifications`, `content`, `analytics`, `common` apps
- [ ] Run migrations and create `seed_organith` management command with verified data
- [ ] Expose OpenAPI/Swagger documentation via `drf-spectacular`

## Phase 4: Authentication, RBAC & Security
- [ ] HttpOnly cookie JWT login/logout/refresh rotation
- [ ] Registration with hashed email verification token & anti-enumeration
- [ ] Forgot/reset password single-use hashed tokens
- [ ] Role-based permission classes (`CUSTOMER`, `ADMIN`, `MANAGER`, `INVENTORY_MANAGER`, `ORDER_MANAGER`)
- [ ] Redis/LocMem-backed DRF rate limiting
- [ ] Audit logging for sensitive actions

## Phase 5: Design System & Core Frontend
- [ ] Botanical glassmorphism tokens, typography, shadows, glass presets
- [ ] Sticky glass navigation, announcement bar, mobile drawer, footer
- [ ] Modular homepage consuming backend sections & banners
- [ ] Shop listing, category pages, search with suggestions
- [ ] Product detail page with immediate skeletons, gallery zoom/lightbox, variant switching, tabs, FAQs, reviews
- [ ] Network resilience indicator, retry/backoff, request cancellation, offline cache handling

## Phase 6: Cart, Wishlist, Checkout & Orders
- [ ] Guest & authenticated cart with server-side price/shipping recalculation and merge on login
- [ ] Wishlist with move-to-cart
- [ ] Coupon application & validation
- [ ] Idempotent checkout, COD + Razorpay test integration (signature verification)
- [ ] Order history, cancellation, downloadable invoice
- [ ] HTML transactional email templates & Celery-ready dispatch

## Phase 7: Admin Dashboard
- [ ] Real-time analytics API & dashboard cards/charts
- [ ] Products, variants, inventory, orders, customers, coupons, reviews, banners, homepage sections, content/policies, newsletter, contact, email logs, audit logs

## Phase 8: Testing, Verification & Deployment Readiness
- [ ] Backend automated tests (Pytest / Django APITestCase)
- [ ] Frontend build & smoke checks
- [ ] Dockerfiles, Nginx config, `README.md` with complete setup instructions
