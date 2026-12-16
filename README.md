# LifeLine Hub — Blood Bank Management & Bio-Telemetry System

![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6.0-646CFF?logo=vite&logoColor=white)
![Django](https://img.shields.io/badge/Django_DRF-4.2_LTS_%7C_5.2-092E20?logo=django&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-5.7_%7C_8.0-4479A1?logo=mysql&logoColor=white)
![Google OAuth](https://img.shields.io/badge/Google_OAuth_2.0-Simple_JWT-4285F4?logo=google&logoColor=white)
![Deployed](https://img.shields.io/badge/Production-Vercel_%2B_Render_%2B_Filess.io-E11D48)

A full-stack **Blood Bank Management & Bio-Telemetry Platform** built with **React (Vite)**, **Django + Django REST Framework (DRF)**, **Google OAuth 2.0 + Simple JWT**, and a **12-table MySQL** schema — deployed live across **Vercel**, **Render**, and **Filess.io Cloud MySQL**.

---

## Live Production Links

| Service | Platform | Live URL |
| :--- | :--- | :--- |
| **Frontend Web App** | Vercel Edge CDN | [https://lifeline-hub-rust.vercel.app](https://lifeline-hub-rust.vercel.app) |
| **Backend REST API** | Render Web Service | [https://lifeline-hub-bloodbank.onrender.com](https://lifeline-hub-bloodbank.onrender.com) |
| **API Health Check** | Render (`/api/health/`) | [https://lifeline-hub-bloodbank.onrender.com/api/health/](https://lifeline-hub-bloodbank.onrender.com/api/health/) |
| **Cloud Database** | Filess.io MySQL 5.7.44 | `rnmv8j.h.filess.io:3306` (`lifeline_bloodbank_pathmother`) |

> **Note on Render Free Tier:** The backend instance spins down after 15 minutes of inactivity. The first request after sleep may take ~30–50 seconds while the server wakes up.

---

## Architecture Overview

```text
┌────────────────────┐      HTTPS + COOP        ┌───────────────────────────────┐
│   User Browser     │ ───────────────────────► │  Vercel Frontend (React SPA)  │
│  • RAM Access JWT  │                          │  lifeline-hub-rust.vercel.app │
│  • HttpOnly Cookie │ ◄─────────────────────── │  Cross-Origin-Opener-Policy:  │
└────────┬───────────┘     Static Bundle        │  same-origin-allow-popups     │
         │                                      └───────────────┬───────────────┘
         │  Google GIS Popup (ID Token)                         │
         ▼                                                      │ REST JSON + Credentials
┌────────────────────┐                                          ▼
│ Google Identity    │      Verify Token (google-auth)   ┌───────────────────────────────┐
│ Services OAuth 2.0 │ ◄──────────────────────────────── │ Render Backend (Django + DRF) │
└────────────────────┘                                   │  • Gunicorn + WhiteNoise      │
                                                         │  • Simple JWT + Cookie Rotate │
                                                         │  • 4-Role Anti-IDOR RBAC      │
                                                         └───────────────┬───────────────┘
                                                                         │ PyMySQL (MySQL 5.7/8.0)
                                                                         ▼
                                                         ┌───────────────────────────────┐
                                                         │ Filess.io Cloud MySQL 5.7.44  │
                                                         │  • 12 Unmanaged SQL Tables    │
                                                         │  • portal_user + 4 StoredProcs│
                                                         └───────────────────────────────┘
```

---

## Key Features

- **Public-First Landing & Auth Gating (`#home`, `#login`)**: Public landing telemetry overview (`/api/public/overview/`) with zero PII exposure before sign-in, 2.5s startup splash (`SplashIntro.jsx`), and session-only auto-logout on tab close.
- **Google OAuth 2.0 + Simple JWT Security**: Official Google Identity Services popup sign-in verified cryptographically by Django (`google-auth`), immutable `google_sub` account-takeover protection (`409 ACCOUNT_LINK_REQUIRED`), **15-minute in-memory Access JWT** (`inMemoryAccessToken`), and **7-day `HttpOnly` Refresh Cookie** with rotation and token blacklisting.
- **4-Role Anti-IDOR RBAC (`Admin`, `Staff`, `Doctor`, `Donor`)**: Row-level query filtering in `backend/bloodbank/permissions.py` isolates `Doctor` views to their assigned `hospital_id` and `Donor` views strictly to their own email records (blocking unauthorized `DELETE` operations).
- **8-Group Blood Reactor & Bio-Telemetry Dashboard (`DashboardView.jsx`)**:
  - Interactive liquid-wave vials for all 8 ABO/Rh blood groups (`O-`, `O+`, `A-`, `A+`, `B-`, `B+`, `AB-`, `AB+`) with threshold alerts (`< 15` Low Stock, `>= 25` High Stock).
  - **Emergency Dispatch Simulator**: Full ABO/Rh compatibility matrix + automatic lab screening quarantine (excludes donors with `Positive` HIV, Hepatitis, or Malaria results in `blood_test`) + one-click high-priority `blood_request` creation.
  - Studio KPI artwork cards (`client/public/kpi/*.jpg`), animated count-ups, City Telemetry Hub, and Component Breakdown.
- **3 Switchable Visual Themes**: Instant toggle between **Obsidian**, **Velvet Crimson**, and **Rose Blush** with persisted preferences and FX controls.
- **Full CRUD + CSV Export Across 12 MySQL Tables**: `donor`, `recipient`, `hospital`, `blood_bank`, `blood_stock`, `blood_donation`, `blood_request`, `blood_transaction`, `blood_test`, `appointment`, `doctor`, and `staff` — plus **4 MySQL Stored Procedures** exposed via REST.
- **Automatic Demo Fallback**: Safely falls back to `localStorage` seeded sample data (`client/src/sampleData.js`) when running frontend-only without a backend server.

---

## Repository Structure

```text
Blood_Bank_Management/
├── backend/                          # Django + DRF Production Backend
│   ├── config/
│   │   ├── __init__.py               # PyMySQL bootstrap + MySQL 5.7 min-version compatibility
│   │   ├── settings.py               # JWT, OAuth, CORS/CSRF, Rate Throttling, WhiteNoise, SSL
│   │   ├── urls.py                   # /admin/, /api/*, and SPA fallback routing
│   │   └── wsgi.py
│   ├── accounts/                     # Custom PortalUser, Google OAuth 2.0, JWT cookies & tests
│   ├── bloodbank/                    # 12 unmanaged MySQL models, RBAC permissions, telemetry & CRUD
│   ├── manage.py
│   ├── requirements.txt              # Local dependencies (Django 5.2)
│   └── requirements-render.txt       # Render dependencies (Django 4.2 LTS for MySQL 5.7)
├── client/                           # React 18 + Vite 6 Frontend
│   ├── public/
│   │   ├── kpi/                      # Studio KPI artwork cards
│   │   ├── lab-bg.jpg
│   │   └── robots.txt
│   ├── src/
│   │   ├── api.js                    # Memory JWT + auto refresh + CSRF + demo fallback
│   │   ├── App.jsx                   # Hash routing, 3-theme switcher, session splash & layout
│   │   ├── sampleData.js             # Schema metadata & sample records
│   │   ├── styles.css                # Obsidian, Velvet Crimson & Rose Blush themes
│   │   └── components/
│   │       ├── DashboardView.jsx     # Blood Reactor, Dispatch Simulator, KPIs & City Hub
│   │       ├── DataTableView.jsx     # 12-table CRUD modals, sorting, filtering & CSV export
│   │       ├── HomeView.jsx          # Public landing view & Bio-Core stage
│   │       ├── LoginView.jsx         # Role pills, local auth & Google Sign-In button
│   │       └── SplashIntro.jsx       # 2.5s startup splash screen
│   └── package.json
├── database/
│   ├── schema.sql                    # Local MySQL schema, sample data & 4 stored procedures
│   └── schema_cloud.sql              # Cloud MySQL schema (Filess.io compatible)
├── scripts/
│   ├── cloud_mysql.bat               # 1-click Windows Cloud MySQL CLI launcher
│   ├── import_cloud_db.py            # UTF-8 BOM-safe Cloud MySQL schema importer
│   ├── promote_admin.py              # Promote a Google/Portal user to Admin in Cloud MySQL
│   └── render-build.sh               # Render build script (Vite build + Django collectstatic)
├── .env.example                      # Safe environment variable template (never commit .env)
├── render.yaml                       # Render Web Service IaC blueprint
├── vercel.json                       # Vercel build & COOP header config
├── LifeLine_Hub_Presentation_Pro.pptx # Project PowerPoint presentation deck
├── AUTH.md / AUTHENTICATION_SETUP.md # Google OAuth & JWT configuration guides
├── DATABASE_SETUP.md                 # MySQL setup & troubleshooting guide
├── API_DOCUMENTATION.md              # Detailed REST API endpoint documentation
└── DEPLOYMENT.md                     # Production deployment walkthrough
```

---

## REST API Overview

| Group | Endpoints | Access |
| :--- | :--- | :--- |
| **Auth & OAuth** | `GET /api/auth/config/`, `POST /api/auth/google/`, `POST /api/auth/google/link/`, `POST /api/auth/login/`, `POST /api/auth/register/`, `POST /api/auth/token/refresh/`, `POST /api/auth/token/verify/`, `POST /api/auth/logout/`, `GET /api/auth/me/` | `AllowAny` / `JWT` / `HttpOnly Cookie` |
| **Health & Telemetry** | `GET /api/health/`, `GET /api/health/database/`, `GET /api/public/overview/`, `GET /api/meta/`, `GET /api/dashboard/` | `AllowAny` (`health`, `public/overview`) / `JWT` |
| **12-Table CRUD** | `GET, POST /api/tables/<table_name>/`, `GET, PUT, PATCH, DELETE /api/tables/<table_name>/<pk>/` | Authenticated + Role & Anti-IDOR Filter |
| **Stored Procedures** | `GET /api/procedures/donors-by-blood-group/`, `GET /api/procedures/donations-by-donor/<donor_id>/`, `GET /api/procedures/recipients-by-hospital/<hospital_id>/`, `GET /api/procedures/stock-by-bank/<bank_id>/` | Authenticated + RBAC |

---

## Running Locally

### 1. Environment Configuration

Copy `.env.example` to `.env` in the repository root and configure your local database password, `DJANGO_SECRET_KEY`, and `GOOGLE_CLIENT_ID` / `VITE_GOOGLE_CLIENT_ID`:

```bash
cp .env.example .env
```

### 2. Import MySQL Schema

Run `database/schema.sql` in MySQL Workbench or MySQL CLI:

```sql
SOURCE database/schema.sql;
```

### 3. Start Django Backend (`http://127.0.0.1:8000`)

```bash
pip install -r backend/requirements.txt
python backend/manage.py migrate
python backend/manage.py runserver
```

### 4. Start React Frontend (`http://localhost:5173`)

```bash
npm --prefix client install
npm --prefix client run dev
```

### 5. Run Automated Backend Tests

```bash
python backend/manage.py test accounts bloodbank -v 2
```

---

## Documentation Guides

- [AUTH.md](AUTH.md) & [AUTHENTICATION_SETUP.md](AUTHENTICATION_SETUP.md) — Google OAuth 2.0 & JWT setup
- [DATABASE_SETUP.md](DATABASE_SETUP.md) — Local & Cloud MySQL database configuration
- [API_DOCUMENTATION.md](API_DOCUMENTATION.md) — Full endpoint payloads & RBAC rules
- [DEPLOYMENT.md](DEPLOYMENT.md) — Render, Vercel & Filess.io deployment guide
