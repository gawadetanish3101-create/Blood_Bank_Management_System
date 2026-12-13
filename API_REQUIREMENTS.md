# API Requirements Specification (`API_REQUIREMENTS.md`)

**Project:** LifeLine Hub — Blood Bank Management System  
**Frontend:** React 19 + Vite (`client/src/`)  
**Database Source of Truth:** `database/schema.sql` (`Blood_Bank_Management_System`)  
**Target Backend Standard:** Django REST Framework (`/api/v1/...`)  
**Current Legacy Backend (Audited for Comparison):** Express.js (`/api/*` in `server/routes/crud.js`, `server/routes/dashboard.js`) + `localStorage` fallback (`client/src/api.js`)

> **Important Status Distinction:** Endpoints marked **[Existing — Legacy Express]** currently point to `/api/...` without `/v1/`, auth, pagination, or `PATCH`/`GET {id}`. All DRF endpoints under `/api/v1/...` are **[Proposed — DRF Spec]** and are NOT implemented yet.

---

## 1. Frontend Pages & Components Analyzed

| # | Page / Component | Route / Hash | Backend-Dependent Features |
| --- | --- | --- | --- |
| 1 | `App.jsx` (Shell, Topbar, Sidebar, Health Badge) | Shell wrapper | DB health indicator (`GET /health`), dynamic table schema/metadata, sidebar record counts |
| 2 | `HomeView.jsx` | `#home` | Public network summary KPIs, 8-group blood stock reserve preview |
| 3 | `LoginView.jsx` | `#login` | Sign In (`Admin`/`Doctor`/`Staff`), Create Account registration, Quick Portal Access, session persistence |
| 4 | `DashboardView.jsx` (Overview + 4 Inline Modules: `vials`, `dispatch`, `network`, `alerts`) | `#dashboard`, `#vials`, `#dispatch`, `#network`, `#alerts` | Live KPI counters, 8-group reactor stock & low-stock alerts, compatible donors, emergency cross-match & dispatch creation, regional city/bank telemetry, component donut mix, flagged lab tests, appointments schedule, recent requests & donations |
| 5 | `DataTableView.jsx` (12 Relational Entity Managers) | `#donor`, `#recipient`, `#hospital`, `#blood_bank`, `#blood_stock`, `#blood_donation`, `#blood_request`, `#blood_transaction`, `#blood_test`, `#appointment`, `#doctor`, `#staff` | Server/table listing, search, blood-group filter, column sort, CSV export, FK dropdown options, Create (`POST`), Update (`PUT`/`PATCH`), Delete (`DELETE`) |
| 6 | `SplashIntro.jsx` | Pre-home overlay | UI-only (`sessionStorage`), **no API required** |

---

## 2. Detailed Feature-to-API Requirements Matrix

### 2.1 Authentication & Portal Access (`LoginView.jsx`, `App.jsx`)

| Component & UI Action | Current Implementation | Related DB Table(s) | Proposed DRF Endpoint | Method | Params / Request Body | Expected Response | Auth Required |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **LoginView** — Submit Sign In form (`Sign In (Role)`) | Mocked via `localStorage` (`lifeline_portal_users_v1`) | Django `auth_user` *(new auth model; no user table in `schema.sql`)* | `/api/v1/auth/login/` | `POST` | `{ "email": "string", "password": "string", "role": "Admin\|Doctor\|Staff" }` | `200 OK`: `{ "access": "jwt", "refresh": "jwt", "user": { "id": 1, "name": "...", "email": "...", "role": "Admin" } }` | No (Public) |
| **LoginView** — Submit `Create Account` form | Mocked via `localStorage` | Django `auth_user` *(optionally linked to `doctor`/`staff` by email)* | `/api/v1/auth/register/` | `POST` | `{ "name": "string", "email": "string", "password": "string (min 6)", "role": "Admin\|Doctor\|Staff" }` | `201 Created`: `{ "access": "jwt", "refresh": "jwt", "user": { ... } }` | No (or Admin-restricted in production) |
| **LoginView** — `Quick Portal Access` button | Mocked via `localStorage` (`DEFAULT_USERS`) | Django `auth_user` (demo seed user) | `/api/v1/auth/demo-login/` *(dev-only optional)* | `POST` | `{ "role": "Admin\|Doctor\|Staff" }` | `200 OK`: JWT tokens + user profile (disabled when `DEBUG=False`) | No (Dev/Demo only) |
| **App.jsx** — Session restore / Token refresh | `sessionStorage` (`lifeline_auth_session`) | Django `auth_user` / JWT blacklist | `/api/v1/auth/token/refresh/` | `POST` | `{ "refresh": "jwt" }` | `200 OK`: `{ "access": "jwt" }` | Refresh Token |
| **App.jsx** — Verify active user profile | Not implemented | Django `auth_user` | `/api/v1/auth/me/` | `GET` | None | `200 OK`: `{ "id": 1, "name": "...", "email": "...", "role": "Admin" }` | Yes (`IsAuthenticated`) |
| **App.jsx** — `Logout` button / Tab-close cleanup | Client `sessionStorage.removeItem` | JWT token blacklist | `/api/v1/auth/logout/` | `POST` | `{ "refresh": "jwt" }` | `204 No Content` / `200 OK`: `{ "detail": "Signed out." }` | Yes (`IsAuthenticated`) |

---

### 2.2 System Health, Metadata & Public Landing (`App.jsx`, `HomeView.jsx`)

| Component & UI Action | Current Implementation | Related DB Table(s) | Proposed DRF Endpoint | Method | Params / Request Body | Expected Response | Auth Required |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **App.jsx** — Topbar `MySQL Live` status badge & retry | `GET /api/health` | DB connection check | `/api/v1/health/` | `GET` | None | `200 OK`: `{ "ok": true, "database": "Blood_Bank_Management_System" }` | No (Public) |
| **App.jsx** — Load dynamic schemas for 12 table views & sidebar counts | `GET /api/meta` + `GET /api/tables/{t}` or dashboard | All 12 domain tables | `/api/v1/meta/` | `GET` | None | `200 OK`: Table configs, PKs, column metadata, constraints, record counts | Yes (`IsAuthenticated`) |
| **HomeView** — Hero metrics (`Active Donors`, `Units in Stock`, `Partner Network`) & Blood Bag group reserve selector (`O-`..`AB+`) | `GET /api/dashboard` + `GET /api/tables/blood_stock` *(exposes full batch rows publicly)* | `donor`, `blood_bank`, `hospital`, `blood_stock` | `/api/v1/public/overview/` | `GET` | None | `200 OK`: `{ "counts": { "totalDonors": 10, "totalUnits": 182, "totalBanks": 10, "totalHospitals": 10 }, "stockByGroup": [ { "blood_group": "O-", "total_units": 30, "batch_count": 1 } ] }` | No (Public read-only aggregate; hides PII & batch details) |

---

### 2.3 Command Dashboard & Tactical Modules (`DashboardView.jsx`)

| Component & UI Action | Current Implementation | Related DB Table(s) | Proposed DRF Endpoint | Method | Params / Request Body | Expected Response | Auth Required |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Dashboard Overview** — Load 6 KPIs, 8-Group Reactor (`stockByGroup`), Recent Requests (6), Recent Donations (6) | `GET /api/dashboard` *(plus 6 full table fetches!)* | `donor`, `recipient`, `blood_bank`, `hospital`, `blood_stock`, `blood_request`, `blood_donation`, `appointment`, `blood_test` | `/api/v1/dashboard/` | `GET` | None | `200 OK`: `{ counts, stockByGroup, recentRequests, recentDonations, bankStocks, upcomingAppointments, componentMix, citySummary, flaggedTests }` | Yes (`IsAuthenticated`) |
| **Dashboard (`vials`)** — Blood group compatibility & eligible donors table for `selectedGroup` | Client-side filter over full `donor` list (`GET /api/tables/donor`) | `donor`, `blood_stock` | `/api/v1/dashboard/compatibility/` | `GET` | Query: `?blood_group=O%2B` | `200 OK`: `{ "blood_group": "O+", "can_receive_from": [...], "can_donate_to": [...], "matching_donors": [...] }` | Yes (`IsAuthenticated`) |
| **Dashboard (`dispatch`)** — Live cross-match simulator (`simGroup`, `simComponent`, `simUnits`) | Client-side join across full `blood_stock`, `blood_bank`, `donor`, `blood_test` | `blood_stock`, `blood_bank`, `donor`, `blood_test`, `recipient` | `/api/v1/dispatch/simulate/` | `GET` | Query: `?blood_group=A%2B&component_type=Any&units=10` | `200 OK`: `{ "fulfilled": true, "total_matched_units": 37, "matching_stock": [...], "cleared_donors": [...], "quarantined_count": 2, "allowed_donor_groups": [...] }` | Yes (`Admin`, `Doctor`, `Staff`) |
| **Dashboard (`dispatch`)** — `Dispatch Urgent Request` button | `POST /api/tables/blood_request` | `blood_request` (`recipient`, `hospital`) | `/api/v1/blood-requests/` | `POST` | `{ "recipient_id": 1, "hospital_id": 1, "blood_group": "A+", "request_date": "2026-12-13", "priority": "High", "request_status": "Pending" }` | `201 Created`: Created `blood_request` row | Yes (`Admin`, `Doctor`, `Staff`) |
| **Dashboard (`network`)** — Regional City Network Hub + Blood Bank Capacity bars | Client aggregation over `donor`, `hospital`, `blood_bank`, `blood_stock` | `donor`, `hospital`, `blood_bank`, `blood_stock` | `/api/v1/dashboard/network/` | `GET` | None | `200 OK`: `{ "cities": [ { "city": "Mumbai", "donors": 2, "hospitals": 5, "banks": 3 } ], "bank_stocks": [...] }` | Yes (`IsAuthenticated`) |
| **Dashboard (`alerts`)** — Component Mix donut, Clinical Alert Radar, Appointments schedule | Client calculation over `blood_stock`, `blood_test`, `blood_request`, `appointment` | `blood_stock`, `blood_test`, `blood_request`, `appointment`, `donor`, `blood_bank` | `/api/v1/dashboard/alerts/` | `GET` | None | `200 OK`: `{ "component_mix": [...], "flagged_tests": [...], "urgent_requests": [...], "upcoming_appointments": [...] }` | Yes (`Admin`, `Doctor`, `Staff`) |

---

### 2.4 Relational Entity CRUD Modules (`DataTableView.jsx` — All 12 Tables)

Every one of the 12 entities in `DataTableView.jsx` exposes the exact same interactive controls:
1. **Load / Refresh table** (`loadRows`) + **Search input** (`search`) + **Column sort** (`sortCol`, `sortDir`)
2. **Blood Group dropdown filter** (`All Groups`, `A+`..`AB-`) — rendered when table has `blood_group` (`donor`, `recipient`, `blood_stock`, `blood_donation`, `blood_request`, `blood_test`)
3. **Export CSV button** (`handleExportCsv`) — exports current filtered/sorted dataset
4. **Add Modal (`Add <Entity>`)** — renders inputs + FK `<select>` dropdowns (`loadForeignKeys`)
5. **Edit Modal (`Edit <Entity> #<id>`)** — PK field disabled, submits updated columns
6. **Delete Confirmation Modal (`Delete`)** — deletes row by PK

| Entity (`schema.sql` Table) | FK Dropdowns Needed in Add/Edit Form | Has `blood_group` Filter | Proposed DRF Resource Base | Required HTTP Methods |
| --- | --- | --- | --- | --- |
| `donor` (`donor_id`) | None | Yes | `/api/v1/donors/` | `GET`, `POST`, `GET /{id}/`, `PUT /{id}/`, `PATCH /{id}/`, `DELETE /{id}/` |
| `hospital` (`hospital_id`) | None | No | `/api/v1/hospitals/` | `GET`, `POST`, `GET /{id}/`, `PUT /{id}/`, `PATCH /{id}/`, `DELETE /{id}/` |
| `recipient` (`recipient_id`) | `hospital_id` → `hospital` | Yes | `/api/v1/recipients/` | `GET`, `POST`, `GET /{id}/`, `PUT /{id}/`, `PATCH /{id}/`, `DELETE /{id}/` |
| `blood_bank` (`bank_id`) | None | No | `/api/v1/blood-banks/` | `GET`, `POST`, `GET /{id}/`, `PUT /{id}/`, `PATCH /{id}/`, `DELETE /{id}/` |
| `blood_stock` (`stock_id`) | `bank_id` → `blood_bank` | Yes | `/api/v1/blood-stock/` | `GET`, `POST`, `GET /{id}/`, `PUT /{id}/`, `PATCH /{id}/`, `DELETE /{id}/` |
| `blood_donation` (`donation_id`) | `donor_id` → `donor`, `bank_id` → `blood_bank` | Yes | `/api/v1/blood-donations/` | `GET`, `POST`, `GET /{id}/`, `PUT /{id}/`, `PATCH /{id}/`, `DELETE /{id}/` |
| `blood_request` (`request_id`) | `recipient_id` → `recipient`, `hospital_id` → `hospital` | Yes | `/api/v1/blood-requests/` | `GET`, `POST`, `GET /{id}/`, `PUT /{id}/`, `PATCH /{id}/`, `DELETE /{id}/` |
| `blood_transaction` (`transaction_id`) | `request_id` → `blood_request`, `stock_id` → `blood_stock` | No | `/api/v1/blood-transactions/` | `GET`, `POST`, `GET /{id}/`, `PUT /{id}/`, `PATCH /{id}/`, `DELETE /{id}/` |
| `blood_test` (`test_id`) | `donation_id` → `blood_donation`, `donor_id` → `donor` | Yes | `/api/v1/blood-tests/` | `GET`, `POST`, `GET /{id}/`, `PUT /{id}/`, `PATCH /{id}/`, `DELETE /{id}/` |
| `appointment` (`appointment_id`) | `donor_id` → `donor`, `bank_id` → `blood_bank` | No | `/api/v1/appointments/` | `GET`, `POST`, `GET /{id}/`, `PUT /{id}/`, `PATCH /{id}/`, `DELETE /{id}/` |
| `doctor` (`doctor_id`) | `hospital_id` → `hospital` | No | `/api/v1/doctors/` | `GET`, `POST`, `GET /{id}/`, `PUT /{id}/`, `PATCH /{id}/`, `DELETE /{id}/` |
| `staff` (`staff_id`) | None | No | `/api/v1/staff/` | `GET`, `POST`, `GET /{id}/`, `PUT /{id}/`, `PATCH /{id}/`, `DELETE /{id}/` |

**Standard Query Parameters for all 12 List Endpoints (`GET /api/v1/<resource>/`):**
- `?search=<term>` — case-insensitive partial match across searchable text fields
- `?ordering=<field>` or `?-field` — column sorting (`ascending` / `descending` in `DataTableView`)
- `?page=<n>&page_size=<n>` — DRF `PageNumberPagination` (with optional `?all=true` or large `page_size` for full CSV export / FK selector)
- `?blood_group=<A+|A-|B+|B-|O+|O-|AB+|AB->` — on tables with `blood_group`
- **CSV Export Option:** `?export=csv` or dedicated `/api/v1/<resource>/export/` *(or client CSV over filtered response)*
- **Lightweight FK Options:** `/api/v1/<fk-resource>/?fields=id,label&page_size=200` (prevents loading sensitive columns like `salary`, `email`, or full rows solely to populate `<select>` dropdowns).

---

### 2.5 Stored Procedure & Relationship Endpoints (`database/schema.sql`, `client/src/api.js`)

| Stored Procedure (`schema.sql`) | Current API Method (`api.js`) | UI Usage Status | Proposed DRF Relationship Endpoint | Method | Auth Required |
| --- | --- | --- | --- | --- | --- |
| `GetDonorsByBloodGroup(blood_group1)` *(Note: SQL body queries `blood_request`!)* | `runDonorsByBloodGroup` (`/procedures/donors-by-blood-group`) | **Unused in UI** | `/api/v1/blood-requests/?blood_group=O%2B` *(and `/api/v1/donors/?blood_group=O%2B` for actual donors)* | `GET` | Yes (`IsAuthenticated`) |
| `GetDonationsByDonor(id)` | `runDonationsByDonor` (`/procedures/donations-by-donor/:id`) | **Unused in UI** | `/api/v1/donors/{donor_id}/donations/` | `GET` | Yes (`IsAuthenticated`) |
| `GetRecipientsByHospital(id)` | `runRecipientsByHospital` (`/procedures/recipients-by-hospital/:id`) | **Unused in UI** | `/api/v1/hospitals/{hospital_id}/recipients/` | `GET` | Yes (`IsAuthenticated`) |
| `GetAvailableStockByBank(id)` | `runStockByBank` (`/procedures/stock-by-bank/:id`) | **Unused in UI** | `/api/v1/blood-banks/{bank_id}/stock/` | `GET` | Yes (`IsAuthenticated`) |
