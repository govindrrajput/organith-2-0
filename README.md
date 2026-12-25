# Organith 2.O — Premium Glassmorphism E-Commerce Platform

A full-stack, production-oriented e-commerce platform inspired by the business content and catalog of `https://organith.store/`, redesigned with an original **Botanical Glassmorphism** identity.

## Tech Stack
- **Frontend:** React 18, Vite, Tailwind CSS, Framer Motion, TanStack Query, Axios (with retry/backoff & slow-network detection), Zustand, Lucide React
- **Backend:** Python 3.12, Django 5.1, Django REST Framework, SimpleJWT (HttpOnly cookie auth + refresh rotation), `drf-spectacular` (OpenAPI/Swagger), Celery-ready notifications
- **Database:** PostgreSQL (production) with automatic SQLite fallback for local development without Docker
- **Infrastructure:** Docker Compose (`postgres`, `redis`, `backend`, `celery_worker`, `celery_beat`, `frontend`, `nginx`)

## Quick Start (Local Development)

### 1. Backend
```powershell
cd backend
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py seed_organith
.\.venv\Scripts\python.exe manage.py runserver 8000
```
- API Base: `http://127.0.0.1:8000/api/v1/`
- Swagger UI: `http://127.0.0.1:8000/api/docs/`
- Seeded Local Dev Admin: `admin@organith.local` / `ChangeMe@2026!` *(dev only — change immediately in production!)*
- Demo Coupon: `PURE10` (10% off orders ₹499+, max ₹250)

### 2. Frontend
```powershell
cd frontend
npm run dev
```
- Storefront: `http://localhost:5173`
- Admin Dashboard: `http://localhost:5173/admin`

### 3. Run Automated Tests & Build
```powershell
# Backend tests
cd backend
.\.venv\Scripts\python.exe -m pytest

# Frontend production build
cd frontend
npm run build
```

## Docker Deployment
```bash
cp .env.example .env
# Edit .env with strong secrets, PostgreSQL, Redis, SMTP, and Razorpay credentials
docker compose up --build -d
docker compose exec backend python manage.py migrate
docker compose exec backend python manage.py seed_organith
```

## Documentation
- [docs/content-inventory.md](docs/content-inventory.md) — Verified `organith.store` content & placeholders
- [docs/architecture.md](docs/architecture.md) — System, glassmorphism design, resilience, and security architecture
- [docs/database-schema.md](docs/database-schema.md) — Normalized 30-model PostgreSQL schema
- [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md) — Phase-by-phase engineering status
- [TASKS.md](TASKS.md) — Master checklist
