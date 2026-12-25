# Organith 2.O — System Architecture

## 1. High-Level Architecture

Organith 2.O is a decoupled, API-first monorepo e-commerce platform designed for premium UX, strong backend authority, resilience on unstable connections, and production deployability.

```
┌────────────────────────────────────────────────────────────────┐
│                        Client (Browser)                        │
│  React 18 + Vite + Tailwind + Framer Motion + TanStack Query   │
│  Zustand (UI/Cart sync) + Axios (retry/backoff/abort/auth)     │
└───────────────────────────────┬────────────────────────────────┘
                                │ HTTPS / REST JSON (/api/v1/)
                                │ HttpOnly Cookies (JWT + CSRF)
┌───────────────────────────────▼────────────────────────────────┐
│                    Nginx Reverse Proxy (Prod)                  │
│          TLS, Security Headers, Compression, Static/Media      │
└───────────────────────────────┬────────────────────────────────┘
                                │
┌───────────────────────────────▼────────────────────────────────┐
│                Django + Django REST Framework                  │
│  accounts | catalog | inventory | cart | wishlist | orders     │
│  payments | shipping | reviews | promotions | notifications    │
│  content  | analytics | common                                 │
│  OpenAPI/Swagger (drf-spectacular)                             │
└──────────┬─────────────────────┬────────────────────┬──────────┘
           │                     │                    │
┌──────────▼──────────┐ ┌────────▼─────────┐ ┌────────▼─────────┐
│     PostgreSQL      │ │      Redis       │ │  Celery Worker   │
│  Normalized RDBMS   │ │ Cache, Throttle, │ │ Async HTML Email │
│  DecimalField Money │ │ Celery Broker    │ │ & Retry Queue    │
└─────────────────────┘ └──────────────────┘ └──────────────────┘
```

## 2. Original Visual Identity — Botanical Glassmorphism Design System

### Color Palette Tokens
- **Primary Brand (`forest`):** `#153328` (Deep Forest Green — primary buttons, headings, high-contrast anchors)
- **Primary Soft (`sage`):** `#5D7A69` / `#8CA396` (Muted Sage — subtle badges, icons, secondary accents)
- **Surface Base (`ivory`):** `#F8F6F1` (Warm Ivory — primary page canvas)
- **Surface Elevated (`alabaster`):** `#FFFFFF` / `rgba(255,255,255,0.72)` (Frosted glass panels)
- **Ink (`charcoal`):** `#1C1F1D` (Primary text, WCAG AAA on ivory)
- **Muted Ink:** `#5A625D` (Secondary text, descriptions)
- **Accent (`champagne`):** `#C8A96A` (Subtle champagne gold — ratings, highlights, discount pills, hairline accents)
- **Semantic:** Success `#216E4E`, Warning `#A46C17`, Danger `#B4342F`, Info `#2B5B78`

### Glassmorphism Principles
1. Selective frosted translucency (`backdrop-blur-xl bg-white/70 border border-white/60`) on sticky nav, modals, drawers, floating hero cards, and filter bars.
2. Product imagery cards stay crisp and dominant with solid/near-solid ivory frames.
3. Fine borders (`1px solid rgba(21,51,40,0.08)`), ambient radial light washes, and soft layered shadows.
4. Full `prefers-reduced-motion` support.

### Typography
- Display / Editorial Headings: **Cormorant Garamond** (or Playfair Display fallback)
- UI / Body / Numerals: **Plus Jakarta Sans** / **Inter** with `tabular-nums` for prices and inventory counts.

## 3. Product Detail & Network Resilience Architecture

- **Instant Skeleton UI:** Navigating to `/product/:slug` renders a layout-matched skeleton immediately while fetching product detail JSON independently of high-res gallery images.
- **TanStack Query Caching:** Stale-while-revalidate caching (`staleTime: 60s`, `gcTime: 10m`) displays cached product info immediately on revisit or slow networks, refreshing in the background.
- **Axios Interceptor & Retry Policy:**
  - Safe `GET`/`HEAD` requests retry up to 3 times with exponential backoff + jitter on transient network/5xx/429 errors.
  - Unsafe mutating requests (`POST /orders/`, `POST /payments/verify/`) **never** auto-retry blindly; they use an `Idempotency-Key` header.
  - `AbortController` cancels in-flight requests on route unmount.
- **Network Status Banner:** Tracks `navigator.onLine`, slow responses (>2.5s), offline fallback, and auto-refetch on reconnect.
- **Local Persistence:** Guest cart, wishlist, and non-sensitive checkout draft fields persist safely in `localStorage` and merge with the backend upon authentication.

## 4. Authentication, RBAC & Security Architecture

- **JWT via HttpOnly, Secure (prod), SameSite=Lax Cookies** with refresh token rotation & blacklisting (`djangorestframework-simplejwt`).
- **CSRF protection** on cookie-authenticated unsafe requests.
- **Email Verification:** CSPRNG token (`secrets.token_urlsafe(32)`); only SHA-256 hash stored in DB with expiry; anti-enumeration responses on register/resend/forgot-password.
- **Roles (RBAC):** `CUSTOMER`, `ADMIN`, `MANAGER`, `INVENTORY_MANAGER`, `ORDER_MANAGER` enforced strictly on Django DRF permission classes.
- **Rate Limiting (Redis-backed in prod, LocMem in local dev):**
  - Login: `5/min`
  - Register: `3/hour`
  - Resend verification: `3/hour`
  - Password reset: `3/hour`
  - Public search: `60/min`
  - Authenticated general API: `120/min`
- **Hardening:** ORM-only queries, strict file upload validation (size + MIME/extension), security headers (`X-Content-Type-Options`, `X-Frame-Options`, HSTS in prod, CSP), audit logging for admin/security events.

## 5. Local Development vs Production Environments

- **Local Development (No Docker installed on host):** Uses Python `venv` (Django + DRF + SQLite/PostgreSQL switch via `DATABASE_URL`), `LocMemCache` fallback when Redis isn't running, Django console/file email backend when SMTP credentials aren't set, and Vite dev server on `:5173`.
- **Production / Docker Deployment:** Complete `docker-compose.yml` with `frontend`, `backend`, `postgres`, `redis`, `celery_worker`, `celery_beat`, and `nginx`, configured via `.env`.
