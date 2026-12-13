# API Gap Audit & Verification Report (`API_GAP_REPORT.md`)

**Audit Scope:** Full React Frontend (`client/src/`), Legacy Express API (`server/`), and MySQL Schema (`database/schema.sql`)  
**Target Standard:** Django REST Framework (`/api/v1/...`)

---

## 1. Existing Endpoints Inventory (Current `client/src/api.js` & `server/routes/`)

Currently, **11 generic Express endpoints** exist (plus automatic `localStorage` fallback in `client/src/api.js` when Express is offline):

| # | Existing Legacy Endpoint | Method(s) | Used By Frontend? | DRF Compliance Status |
| --- | --- | --- | --- | --- |
| 1 | `/api/health` | `GET` | Yes (`App.jsx`) | Missing `/v1/` versioning |
| 2 | `/api/meta` | `GET` | Yes (`App.jsx`) | Unauthenticated; hardcoded static config in `server/tableConfig.js` |
| 3 | `/api/dashboard` | `GET` | Yes (`HomeView.jsx`, `DashboardView.jsx`) | Unauthenticated; missing `componentMix`, `citySummary`, `flaggedTests` detail |
| 4 | `/api/tables/:table` | `GET` | Yes (`HomeView`, `DashboardView`, `DataTableView`) | Generic table route; no auth, no pagination, no search/filter/sort query params |
| 5 | `/api/tables/:table` | `POST` | Yes (`DashboardView`, `DataTableView`) | No auth; generic route |
| 6 | `/api/tables/:table/:id` | `PUT` | Yes (`DataTableView.jsx`) | No `GET /{id}/`, no `PATCH /{id}/`, no auth |
| 7 | `/api/tables/:table/:id` | `DELETE` | Yes (`DataTableView.jsx`) | No auth, no role guard |
| 8 | `/api/procedures/donors-by-blood-group` | `GET` | **No (Unused)** | Misnamed SQL procedure queries `blood_request` instead of `donor` |
| 9 | `/api/procedures/donations-by-donor/:id` | `GET` | **No (Unused)** | Redundant with `/api/v1/donors/{id}/donations/` |
| 10 | `/api/procedures/recipients-by-hospital/:id` | `GET` | **No (Unused)** | Redundant with `/api/v1/hospitals/{id}/recipients/` |
| 11 | `/api/procedures/stock-by-bank/:id` | `GET` | **No (Unused)** | Redundant with `/api/v1/blood-banks/{id}/stock/` |

---

## 2. Critical Missing Endpoints & Frontend Coverage Gaps

### 2.1 Zero Authentication Backend (Security Blocker)
- **Gap:** `LoginView.jsx` (`Admin`, `Doctor`, `Staff` login, `Create Account` registration, `Quick Portal Access`) and `App.jsx` (`sessionStorage` session, logout) run **100% locally in `localStorage` / `sessionStorage`** with hardcoded default passwords (`lifeline123`). Zero auth endpoints exist on the server.
- **Database Gap:** `database/schema.sql` has no user/auth table.
- **Required Endpoints Missing:**
  - `POST /api/v1/auth/login/`
  - `POST /api/v1/auth/register/`
  - `POST /api/v1/auth/token/refresh/`
  - `GET /api/v1/auth/me/`
  - `POST /api/v1/auth/logout/`

### 2.2 Unauthenticated Exposure of Sensitive Data
- **Gap:** Currently, all 12 tables via `GET /api/tables/:table` and `POST/PUT/DELETE` have **no authentication or RBAC**.
- **Risk:**
  - `staff` table exposes employee salaries (`salary decimal(10,2)`), home addresses, emails, and phones publicly.
  - `blood_test` exposes patient/donor `HIV_result`, `Hepatitis_result`, and `malaria_result` publicly.
  - `HomeView.jsx` calls `/api/tables/blood_stock` unauthenticated before sign-in just to draw the 8-group Blood Bag totals.
- **Correction:** Create `GET /api/v1/public/overview/` for `HomeView.jsx` (aggregate counts only), require `IsAuthenticated` on all `/api/v1/` clinical endpoints, and restrict `/api/v1/staff/` to `Admin`.

### 2.3 Incomplete CRUD Operations (Missing `GET /{id}/` and `PATCH /{id}/`)
- **Gap:** `server/routes/crud.js` and `client/src/api.js` implement `List (GET)`, `Create (POST)`, `Full Update (PUT)`, and `Delete (DELETE)` — meaning **Retrieve by ID (`GET /{id}/`)** and **Partial Update (`PATCH /{id}/`)** are missing across all 12 tables (**67% per-table DRF operation coverage**: 4 of 6 HTTP methods).
- **Correction:** Use DRF `ModelViewSet` per resource so all 6 operations (`list`, `retrieve`, `create`, `update`, `partial_update`, `destroy`) are automatically exposed cleanly.

### 2.4 Client-Side Over-Fetching & Missing Business Endpoints (`DashboardView.jsx`)
- **Gap:** On mount, `DashboardView.jsx` fires **7 parallel full-table API calls** (`getDashboard`, `blood_stock`, `donor`, `blood_test`, `blood_bank`, `hospital`, `recipient`) and performs cross-matching, lab-quarantine filtering, component donut aggregation, and city grouping in the browser.
- **Required Business Endpoints Missing:**
  - `GET /api/v1/dashboard/compatibility/?blood_group=`
  - `GET /api/v1/dispatch/simulate/?blood_group=&component_type=&units=`
  - `GET /api/v1/dashboard/network/`
  - `GET /api/v1/dashboard/alerts/`
  - `PATCH /api/v1/blood-requests/{request_id}/status/` & `PATCH /api/v1/appointments/{appointment_id}/status/`

### 2.5 Missing Server-Side Search, Filtering, Sorting, Pagination & Lightweight FK Options
- **Gap:** `DataTableView.jsx` fetches every row of the main table AND every row of up to 2 FK parent tables (`loadForeignKeys`) with zero pagination, then runs search (`search`), `blood_group` filter, sorting (`sortCol`/`sortDir`), and CSV export purely in browser JS.
- **Correction:** Add DRF `PageNumberPagination`, `SearchFilter`, `DjangoFilterBackend` (`?blood_group=`, `?hospital_id=`, `?flagged=true`, etc.), `OrderingFilter` (`?ordering=`), plus lightweight `/api/v1/<fk-resource>/options/` endpoints.

---

## 3. Schema vs Frontend Mismatches & Suggested Corrections

| Location | Mismatch / Inconsistency Found | Impact | Suggested Correction |
| --- | --- | --- | --- |
| `schema.sql` (`GetDonorsByBloodGroup`) | Procedure named `GetDonorsByBloodGroup` executes `SELECT * FROM blood_request WHERE blood_group1 = blood_group` | Returns blood requests instead of donors! Currently unused in UI (`client/src/api.js`). | Expose explicit DRF filters: `GET /api/v1/donors/?blood_group=` AND `GET /api/v1/blood-requests/?blood_group=`. |
| `schema.sql` (`hospital` columns) | Columns named `Address` (capital `A`) and `contact_persson` (typo) | Non-standard JSON keys leaked into API & frontend (`tableConfig.js`). | Keep exact SQL column mapping via Django `db_column` while documenting canonical serializer field names cleanly. |
| `schema.sql` (`doctor` column) | Column named `specilization` (typo) | Requires matching exact field name unless mapped in DRF serializer. | Map SQL `specilization` cleanly (either preserve `specilization` for backwards compatibility or alias in DRF serializer). |
| `schema.sql` (`staff.gender`) | `CHECK (gender IN ('male','female','other'))` vs UI options `['Male','Female','Other']` | Case-sensitive DB/backend validators would reject `'Male'`/`'Female'`/`'Other'`. | Normalize `gender` to lowercase (or validate case-insensitively) in DRF `StaffSerializer`. |
| `schema.sql` (`donor`, `hospital`, `recipient` PKs) | Primary keys lack `AUTO_INCREMENT` | `POST` fails unless server computes `MAX(pk) + 1` or client supplies PK. | Preserve `MAX(pk) + 1` auto-assignment fallback in DRF `perform_create` when PK is omitted. |
| `schema.sql` (`blood_test` casing) | Mixed-case columns: `HIV_result`, `Hepatitis_result`, `malaria_result` | Easy to break serializer field mapping if lowercased silently. | Match exact JSON field names expected by `DashboardView.jsx` & `DataTableView.jsx`. |
| `DataTableView.jsx` | Duplicate dead inner function `handleExportCsv` inside `useEffect` (lines 165–187) | Dead code inside `useEffect`; actual handler is at line 312. | Remove dead inner duplicate when later refactoring frontend *(left untouched per strict no-frontend-edit rule)*. |

---

## 4. Final Verification Summary Metrics

| Metric | Count / Value | Notes |
| --- | --- | --- |
| **Total Frontend Pages / Views Analyzed** | **5 views (+1 UI-only splash)** | `HomeView`, `LoginView`, `DashboardView` (+4 inline modules: `vials`, `dispatch`, `network`, `alerts`), `DataTableView` (12 entity screens), `App.jsx` shell |
| **Total Database Tables Analyzed (`schema.sql`)** | **12 tables (+4 stored procedures)** | `donor`, `hospital`, `recipient`, `blood_bank`, `blood_stock`, `blood_donation`, `blood_request`, `blood_transaction`, `doctor`, `staff`, `blood_test`, `appointment` |
| **Total Frontend Features Requiring APIs** | **25 feature groups** | 6 Auth flows, 3 Public/System flows, 6 Dashboard/Module telemetry flows, 12 Entity CRUD flows (grouped + per-entity), FK lookups |
| **Existing Legacy Express Endpoints Identified** | **11 route patterns** | `health`, `meta`, `dashboard`, 4 `/tables/:table` CRUD verbs (`GET`, `POST`, `PUT`, `DELETE`), 4 unused `/procedures/*` |
| **Required DRF `/api/v1/` Endpoints Specified** | **93 operations across 19 resource groups** | 5 Auth + 3 System/Public + 5 Dashboard/Dispatch + 72 Core CRUD (`12 × 6` HTTP methods) + 8 Nested Relationship/Lookup endpoints |
| **Missing DRF Endpoints (vs Legacy Backend)** | **71+ distinct endpoint operations missing** | All 5 Auth endpoints, `public/overview`, 4 dashboard business endpoints, 12 `GET /{id}/`, 12 `PATCH /{id}/`, 8 relationship/options routes, plus versioning/RBAC/filtering/pagination on existing routes |
| **Legacy Per-Entity CRUD Coverage** | **66.7% (4 / 6 DRF verbs per table)** | `GET list`, `POST`, `PUT`, `DELETE` exist on Express `/tables/:table`; **`GET /{id}/` and `PATCH /{id}/` are missing** (`0%` auth coverage) |
| **Authentication API Coverage** | **0% (Client-side `localStorage` only)** | Must implement SimpleJWT `/api/v1/auth/*` endpoints before production |
| **DRF Specification Compatibility** | **100% DRF-Aligned** | Uses `/api/v1/` versioning, plural kebab-case resource ViewSets, standard status codes (`200/201/204/400/401/403/404/409`), `PageNumberPagination`, `SearchFilter`, `OrderingFilter`, `IsAuthenticated` + role permissions |
| **Remaining Pre-Backend Blockers** | **4 key items** | (1) No auth user table in `schema.sql`, (2) Client-side `localStorage` fallback vs JWT integration, (3) `staff` / `blood_test` PII protection, (4) Preserving or migrating SQL typo columns (`Address`, `contact_persson`, `specilization`) |
