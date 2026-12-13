# Complete DRF API Endpoints Inventory (`API_ENDPOINTS.md`)

**API Base Prefix:** `/api/v1/`  
**Target Standard:** Django REST Framework (DRF) + SimpleJWT  
**Pagination Convention (List Endpoints):**
```json
{
  "count": 10,
  "next": "http://localhost:8000/api/v1/donors/?page=2",
  "previous": null,
  "results": [ ... ]
}
```
> **Note on Existing Legacy API (`server/` & `client/src/api.js`):** Current routes live at `/api/health`, `/api/meta`, `/api/dashboard`, `/api/tables/:table`, and `/api/procedures/*`. Every `/api/v1/...` endpoint below is **[Proposed — DRF Spec]** and not yet implemented.

---

## Module 1: Authentication & Session Management

### 1.1 Portal Sign In
1. **Endpoint URL:** `/api/v1/auth/login/`
2. **HTTP Method:** `POST`
3. **Purpose:** Authenticate an existing portal user (`Admin`, `Doctor`, or `Staff`) and issue JWT access + refresh tokens.
4. **Related Database Tables:** `auth_user` *(Django built-in; not in `schema.sql`)*
5. **Required Request Fields:** `email` (string), `password` (string)
6. **Optional Request Fields:** `role` (`"Admin" | "Doctor" | "Staff"`, for role assertion)
7. **Query Parameters:** None
8. **Expected JSON Response:**
   ```json
   {
     "access": "<jwt-access-token>",
     "refresh": "<jwt-refresh-token>",
     "user": {
       "id": 1,
       "name": "Tanish Gawade",
       "email": "admin@lifelinehub.com",
       "role": "Admin"
     }
   }
   ```
9. **Expected Status Codes:** `200 OK`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden` (role mismatch)
10. **Authentication & Permissions:** `AllowAny`

### 1.2 Create Portal Account (Registration)
1. **Endpoint URL:** `/api/v1/auth/register/`
2. **HTTP Method:** `POST`
3. **Purpose:** Register a new portal user account from `LoginView.jsx` (`Create Account` tab).
4. **Related Database Tables:** `auth_user`
5. **Required Request Fields:** `name` (string), `email` (email, unique), `password` (string, min 6 chars), `role` (`"Admin" | "Doctor" | "Staff"`)
6. **Optional Request Fields:** None
7. **Query Parameters:** None
8. **Expected JSON Response:**
   ```json
   {
     "access": "<jwt-access-token>",
     "refresh": "<jwt-refresh-token>",
     "user": {
       "id": 4,
       "name": "Dr. Aarav Kulkarni",
       "email": "aarav@lifelinehub.com",
       "role": "Doctor"
     }
   }
   ```
9. **Expected Status Codes:** `201 Created`, `400 Bad Request`, `409 Conflict` (duplicate email)
10. **Authentication & Permissions:** `AllowAny` (or `IsAdminUser` in production lock-down mode)

### 1.3 Token Refresh
1. **Endpoint URL:** `/api/v1/auth/token/refresh/`
2. **HTTP Method:** `POST`
3. **Purpose:** Obtain a fresh short-lived JWT access token using a valid refresh token.
4. **Related Database Tables:** `auth_user`, `token_blacklist_outstandingtoken` *(SimpleJWT)*
5. **Required Request Fields:** `refresh` (string)
6. **Optional Request Fields:** None
7. **Query Parameters:** None
8. **Expected JSON Response:** `{ "access": "<new-jwt-access-token>" }`
9. **Expected Status Codes:** `200 OK`, `401 Unauthorized`
10. **Authentication & Permissions:** `AllowAny` (valid refresh token required)

### 1.4 Current Authenticated Profile
1. **Endpoint URL:** `/api/v1/auth/me/`
2. **HTTP Method:** `GET`
3. **Purpose:** Verify active session user & role for topbar badge and authorization checks.
4. **Related Database Tables:** `auth_user`
5. **Required Request Fields:** None
6. **Optional Request Fields:** None
7. **Query Parameters:** None
8. **Expected JSON Response:** `{ "id": 1, "name": "Tanish Gawade", "email": "admin@lifelinehub.com", "role": "Admin" }`
9. **Expected Status Codes:** `200 OK`, `401 Unauthorized`
10. **Authentication & Permissions:** `IsAuthenticated`

### 1.5 Portal Logout
1. **Endpoint URL:** `/api/v1/auth/logout/`
2. **HTTP Method:** `POST`
3. **Purpose:** Blacklist the refresh token when the user clicks `Logout`.
4. **Related Database Tables:** `token_blacklist_blacklistedtoken`
5. **Required Request Fields:** `refresh` (string)
6. **Optional Request Fields:** None
7. **Query Parameters:** None
8. **Expected JSON Response:** `{ "detail": "Successfully logged out." }`
9. **Expected Status Codes:** `205 Reset Content` / `200 OK`, `400 Bad Request`, `401 Unauthorized`
10. **Authentication & Permissions:** `IsAuthenticated`

---

## Module 2: System Health, Schema Metadata & Public Overview

### 2.1 Database Health Check *(Legacy equivalent: `GET /api/health`)*
1. **Endpoint URL:** `/api/v1/health/`
2. **HTTP Method:** `GET`
3. **Purpose:** Verify database connectivity for topbar `MySQL Live` badge (`App.jsx`).
4. **Related Database Tables:** None (`SELECT 1`)
5. **Required Request Fields:** None
6. **Optional Request Fields:** None
7. **Query Parameters:** None
8. **Expected JSON Response:** `{ "ok": true, "database": "Blood_Bank_Management_System" }`
9. **Expected Status Codes:** `200 OK`, `503 Service Unavailable`
10. **Authentication & Permissions:** `AllowAny`

### 2.2 Table Metadata Registry *(Legacy equivalent: `GET /api/meta`)*
1. **Endpoint URL:** `/api/v1/meta/`
2. **HTTP Method:** `GET`
3. **Purpose:** Supply column definitions, primary keys, foreign key targets, constraints, and record counts for `DataTableView.jsx` and sidebar badges.
4. **Related Database Tables:** All 12 schema tables (`COUNT(*)`)
5. **Required Request Fields:** None
6. **Optional Request Fields:** None
7. **Query Parameters:** `?include_counts=true`
8. **Expected JSON Response:**
   ```json
   {
     "tables": {
       "donor": {
         "label": "Donors",
         "primaryKey": "donor_id",
         "autoIncrement": false,
         "count": 10,
         "columns": [ ... ]
       }
     }
   }
   ```
9. **Expected Status Codes:** `200 OK`, `401 Unauthorized`
10. **Authentication & Permissions:** `IsAuthenticated`

### 2.3 Public Landing Telemetry (`HomeView.jsx`)
1. **Endpoint URL:** `/api/v1/public/overview/`
2. **HTTP Method:** `GET`
3. **Purpose:** Serve anonymized aggregate metrics (`totalDonors`, `totalUnits`, `totalBanks`, `totalHospitals`, and `stockByGroup` totals for the interactive Blood Bag) without exposing PII or batch expiry dates.
4. **Related Database Tables:** `donor`, `blood_bank`, `hospital`, `blood_stock`
5. **Required Request Fields:** None
6. **Optional Request Fields:** None
7. **Query Parameters:** None
8. **Expected JSON Response:**
   ```json
   {
     "counts": {
       "totalDonors": 10,
       "totalUnits": 182,
       "totalBanks": 10,
       "totalHospitals": 10
     },
     "stockByGroup": [
       { "blood_group": "O-", "total_units": 30, "batch_count": 1 }
     ]
   }
   ```
9. **Expected Status Codes:** `200 OK`
10. **Authentication & Permissions:** `AllowAny` (aggregate counts only)

---

## Module 3: Dashboard Telemetry, Compatibility & Cross-Match Dispatch

### 3.1 Command Dashboard Overview *(Legacy equivalent: `GET /api/dashboard`)*
1. **Endpoint URL:** `/api/v1/dashboard/`
2. **HTTP Method:** `GET`
3. **Purpose:** Single aggregated payload for Dashboard KPIs, 8-Group Blood Reactor, Recent Requests, Recent Donations, Bank Capacities, and Upcoming Appointments.
4. **Related Database Tables:** `donor`, `recipient`, `blood_bank`, `hospital`, `blood_stock`, `blood_request`, `blood_donation`, `appointment`, `blood_test`
5. **Required Request Fields:** None
6. **Optional Request Fields:** None
7. **Query Parameters:** `?limit=6` (for recent lists)
8. **Expected JSON Response:**
   ```json
   {
     "counts": {
       "totalDonors": 10,
       "totalRecipients": 10,
       "totalBanks": 10,
       "totalHospitals": 10,
       "totalUnits": 182,
       "pendingRequests": 5,
       "pendingDonations": 3,
       "scheduledAppointments": 7,
       "flaggedTests": 2
     },
     "stockByGroup": [ ... ],
     "recentRequests": [ ... ],
     "recentDonations": [ ... ],
     "bankStocks": [ ... ],
     "upcomingAppointments": [ ... ],
     "componentMix": [
       { "component_type": "Whole Blood", "total_units": 91 }
     ]
   }
   ```
9. **Expected Status Codes:** `200 OK`, `401 Unauthorized`
10. **Authentication & Permissions:** `IsAuthenticated` (`Admin`, `Doctor`, `Staff`)

### 3.2 ABO/Rh Compatibility & Eligible Donors (`DashboardView` -> `vials`)
1. **Endpoint URL:** `/api/v1/dashboard/compatibility/`
2. **HTTP Method:** `GET`
3. **Purpose:** Return allowed donor/recipient blood groups and eligible registered donors for a selected blood group.
4. **Related Database Tables:** `donor`, `blood_stock`
5. **Required Request Fields:** None
6. **Optional Request Fields:** None
7. **Query Parameters:** `blood_group` (required: `O-`, `O+`, `A-`, `A+`, `B-`, `B+`, `AB-`, `AB+`)
8. **Expected JSON Response:**
   ```json
   {
     "blood_group": "O+",
     "can_receive_from": ["O-", "O+"],
     "can_donate_to": ["O+", "A+", "B+", "AB+"],
     "matching_donors": [
       { "donor_id": 3, "name": "Sneha More", "blood_group": "O+", "city": "Pune", "phone": "9876543212", "email": "sneha@gmail.com" }
     ]
   }
   ```
9. **Expected Status Codes:** `200 OK`, `400 Bad Request`, `401 Unauthorized`
10. **Authentication & Permissions:** `IsAuthenticated`

### 3.3 Emergency Cross-Match Simulator (`DashboardView` -> `dispatch`)
1. **Endpoint URL:** `/api/v1/dispatch/simulate/`
2. **HTTP Method:** `GET`
3. **Purpose:** Simulate urgent blood dispatch: find matching stock batches across banks, filter cleared compatible donors (excluding positive HIV/Hepatitis/Malaria screenings), and verify unit availability.
4. **Related Database Tables:** `blood_stock`, `blood_bank`, `donor`, `blood_test`
5. **Required Request Fields:** None
6. **Optional Request Fields:** None
7. **Query Parameters:** `blood_group` (required), `component_type` (optional, default `Any`), `units` (optional int, default `1`)
8. **Expected JSON Response:**
   ```json
   {
     "fulfilled": true,
     "total_matched_units": 52,
     "allowed_donor_groups": ["O-", "O+", "A-", "A+"],
     "quarantined_count": 0,
     "matching_stock": [
       { "stock_id": 7, "bank_id": 7, "bank_name": "Unity Blood Bank", "blood_group": "O-", "component_type": "Whole Blood", "units_available": 30, "expiry_date": "2026-12-19" }
     ],
     "cleared_donors": [ ... ]
   }
   ```
9. **Expected Status Codes:** `200 OK`, `400 Bad Request`, `401 Unauthorized`
10. **Authentication & Permissions:** `IsAuthenticated` (`Admin`, `Doctor`, `Staff`)

### 3.4 Regional City Network Summary (`DashboardView` -> `network`)
1. **Endpoint URL:** `/api/v1/dashboard/network/`
2. **HTTP Method:** `GET`
3. **Purpose:** Aggregate donors, partner hospitals, blood banks, and capacity telemetry grouped by normalized city name.
4. **Related Database Tables:** `donor`, `hospital`, `blood_bank`, `blood_stock`
5. **Required Request Fields:** None
6. **Optional Request Fields:** None
7. **Query Parameters:** None
8. **Expected JSON Response:**
   ```json
   {
     "cities": [
       { "city": "Mumbai", "donors": 2, "hospitals": 5, "banks": 3 }
     ],
     "bank_stocks": [
       { "bank_id": 7, "bank_name": "Unity Blood Bank", "city": "Nashik", "total_units": 30 }
     ]
   }
   ```
9. **Expected Status Codes:** `200 OK`, `401 Unauthorized`
10. **Authentication & Permissions:** `IsAuthenticated`

### 3.5 Lab Alerts & Component Mix (`DashboardView` -> `alerts`)
1. **Endpoint URL:** `/api/v1/dashboard/alerts/`
2. **HTTP Method:** `GET`
3. **Purpose:** Provide component mix totals, positive screening tests (`HIV_result`/`Hepatitis_result`/`malaria_result = 'Positive'`), urgent pending requests, and upcoming appointments.
4. **Related Database Tables:** `blood_stock`, `blood_test`, `blood_request`, `appointment`, `recipient`, `donor`, `blood_bank`
5. **Required Request Fields:** None
6. **Optional Request Fields:** None
7. **Query Parameters:** None
8. **Expected JSON Response:**
   ```json
   {
     "component_mix": [ { "name": "Whole Blood", "units": 91 } ],
     "flagged_tests": [ { "test_id": 6, "donor_id": 6, "blood_group": "O-", "Hepatitis_result": "Positive" } ],
     "urgent_requests": [ ... ],
     "upcoming_appointments": [ ... ]
   }
   ```
9. **Expected Status Codes:** `200 OK`, `401 Unauthorized`, `403 Forbidden`
10. **Authentication & Permissions:** `IsAuthenticated` (`Admin`, `Doctor`, `Staff`)

---

## Module 4: Core Entities (`donor`, `hospital`, `recipient`, `blood_bank`)

### 4.1 Donors (`/api/v1/donors/`)
*(Legacy equivalent: `/api/tables/donor` — list, create, update, delete only)*

- **`GET /api/v1/donors/`** & **`GET /api/v1/donors/{donor_id}/`**
  - **Purpose:** Retrieve paginated donor list or single donor detail.
  - **Related Tables:** `donor`
  - **Required / Optional Request Fields:** None
  - **Query Parameters:** `?search=`, `?blood_group=`, `?city=`, `?ordering=donor_id|-donor_id|name|age`, `?page=`, `?page_size=`
  - **Expected Response (`200 OK`):** `{ "donor_id": 1, "name": "Rohi Sharma", "age": 22, "blood_group": "A+", "phone": "9876543210", "city": "Mumbai", "email": "rohi@gmail.com" }` (wrapped in pagination envelope on list)
  - **Status Codes:** `200 OK`, `401 Unauthorized`, `404 Not Found`
  - **Permissions:** `IsAuthenticated` (`Admin`, `Doctor`, `Staff`)
- **`POST /api/v1/donors/`**, **`PUT /api/v1/donors/{donor_id}/`**, **`PATCH /api/v1/donors/{donor_id}/`**, **`DELETE /api/v1/donors/{donor_id}/`**
  - **Required Fields (`POST`/`PUT`):** `name`, `age` (`>= 18`), `blood_group`, `phone` (unique), `email` (unique)
  - **Optional Fields:** `donor_id` *(auto-assigned `MAX+1` if omitted on `POST`)*, `city` (`DEFAULT 'Unknown'`)
  - **Status Codes:** `201 Created` (`POST`), `200 OK` (`PUT`/`PATCH`), `204 No Content` (`DELETE`), `400 Bad Request` (`age < 18` or duplicate `phone`/`email`), `409 Conflict` (FK delete protect if referenced by `blood_donation`/`blood_test`/`appointment`)
  - **Permissions:** `IsAuthenticated` (`Admin`, `Staff`; `Admin` for `DELETE`)

### 4.2 Hospitals (`/api/v1/hospitals/`)
- **`GET /api/v1/hospitals/`**, **`GET /api/v1/hospitals/{hospital_id}/`**, **`POST`**, **`PUT`**, **`PATCH`**, **`DELETE`**
  - **Related Tables:** `hospital`
  - **Required Fields (`POST`/`PUT`):** `Address`, `city`, `phone` (`CHAR(10)` unique), `register_number` (int), `contact_persson`
  - **Optional Fields:** `hospital_id` *(auto-assigned `MAX+1` if omitted on `POST`)*
  - **Query Parameters:** `?search=`, `?city=`, `?ordering=`, `?page=`, `?page_size=`
  - **Expected Response:** `{ "hospital_id": 1, "Address": "Ab", "city": "Mumbai", "phone": "111222233", "register_number": 2, "contact_persson": "79606905" }`
  - **Status Codes:** `200 OK`, `201 Created`, `204 No Content`, `400 Bad Request`, `401 Unauthorized`, `404 Not Found`, `409 Conflict`
  - **Permissions:** `IsAuthenticated` (`Admin`, `Doctor`, `Staff` read; `Admin` write/delete)

### 4.3 Recipients (`/api/v1/recipients/`)
- **`GET /api/v1/recipients/`**, **`GET /api/v1/recipients/{recipient_id}/`**, **`POST`**, **`PUT`**, **`PATCH`**, **`DELETE`**
  - **Related Tables:** `recipient`, `hospital`
  - **Required Fields (`POST`/`PUT`):** `hospital_id` (valid FK), `name`, `age` (`>= 0`), `blood_group`, `phone` (unique), `gender` (`Male|Female|Other`)
  - **Optional Fields:** `recipient_id`, `city` (`DEFAULT 'Unknown'`)
  - **Query Parameters:** `?search=`, `?blood_group=`, `?hospital_id=`, `?city=`, `?ordering=`, `?page=`, `?page_size=`
  - **Expected Response:** `{ "recipient_id": 1, "hospital_id": 1, "name": "Bhagyesh Bachhav", "age": 19, "blood_group": "O+", "phone": "8668962961", "city": "Ambernath", "gender": "Male" }`
  - **Status Codes:** `200 OK`, `201 Created`, `204 No Content`, `400 Bad Request`, `401 Unauthorized`, `404 Not Found`, `409 Conflict`
  - **Permissions:** `IsAuthenticated` (`Admin`, `Doctor`, `Staff`)

### 4.4 Blood Banks (`/api/v1/blood-banks/`)
- **`GET /api/v1/blood-banks/`**, **`GET /api/v1/blood-banks/{bank_id}/`**, **`POST`**, **`PUT`**, **`PATCH`**, **`DELETE`**
  - **Related Tables:** `blood_bank`
  - **Required Fields (`POST`/`PUT`):** `bank_name`, `address`, `city`, `state`, `phone`, `email` (unique)
  - **Optional Fields:** `bank_id` (read-only `AUTO_INCREMENT`)
  - **Query Parameters:** `?search=`, `?city=`, `?state=`, `?ordering=`, `?page=`, `?page_size=`
  - **Expected Response:** `{ "bank_id": 1, "bank_name": "Life Care Blood Bank", "address": "MG Road", "city": "Mumbai", "state": "Maharashtra", "phone": "9876543210", "email": "lifecare@gmail.com" }`
  - **Status Codes:** `200 OK`, `201 Created`, `204 No Content`, `400 Bad Request`, `401 Unauthorized`, `404 Not Found`, `409 Conflict`
  - **Permissions:** `IsAuthenticated` (`Admin`, `Doctor`, `Staff` read; `Admin` write/delete)

---

## Module 5: Inventory & Flow (`blood_stock`, `blood_donation`, `blood_request`, `blood_transaction`)

### 5.1 Blood Stock (`/api/v1/blood-stock/`)
- **`GET /api/v1/blood-stock/`**, **`GET /api/v1/blood-stock/{stock_id}/`**, **`POST`**, **`PUT`**, **`PATCH`**, **`DELETE`**
  - **Related Tables:** `blood_stock`, `blood_bank`
  - **Required Fields (`POST`/`PUT`):** `bank_id` (FK), `blood_group`, `component_type`, `units_available` (`>= 0`), `collection_date`, `expiry_date`
  - **Optional Fields:** `stock_id` (auto)
  - **Query Parameters:** `?search=`, `?blood_group=`, `?component_type=`, `?bank_id=`, `?expiring_before=`, `?ordering=`, `?page=`, `?page_size=`
  - **Expected Response:** `{ "stock_id": 1, "bank_id": 1, "blood_group": "A+", "component_type": "Whole Blood", "units_available": 20, "collection_date": "2026-11-01", "expiry_date": "2026-12-13" }`
  - **Status Codes:** `200 OK`, `201 Created`, `204 No Content`, `400 Bad Request`, `401 Unauthorized`, `404 Not Found`
  - **Permissions:** `IsAuthenticated` (`Admin`, `Doctor`, `Staff`)

### 5.2 Blood Donations (`/api/v1/blood-donations/`)
- **`GET /api/v1/blood-donations/`**, **`GET /api/v1/blood-donations/{donation_id}/`**, **`POST`**, **`PUT`**, **`PATCH`**, **`DELETE`**
  - **Related Tables:** `blood_donation`, `donor`, `blood_bank`
  - **Required Fields (`POST`/`PUT`):** `donor_id` (FK), `bank_id` (FK), `donation_date`, `blood_group`, `quantity` (`50 <= quantity < 350`), `hemoglobin_level` (`>= 1`), `donation_status` (`"pending" | "done"`)
  - **Optional Fields:** `donation_id` (auto)
  - **Query Parameters:** `?search=`, `?blood_group=`, `?donor_id=`, `?bank_id=`, `?donation_status=`, `?ordering=`, `?page=`, `?page_size=`
  - **Expected Response:** `{ "donation_id": 1, "donor_id": 1, "bank_id": 1, "donation_date": "2026-01-10", "blood_group": "A+", "quantity": 250, "hemoglobin_level": 14, "donation_status": "done" }`
  - **Status Codes:** `200 OK`, `201 Created`, `204 No Content`, `400 Bad Request`, `401 Unauthorized`, `404 Not Found`
  - **Permissions:** `IsAuthenticated` (`Admin`, `Doctor`, `Staff`)

### 5.3 Blood Requests (`/api/v1/blood-requests/`)
- **`GET /api/v1/blood-requests/`**, **`GET /api/v1/blood-requests/{request_id}/`**, **`POST`**, **`PUT`**, **`PATCH`**, **`DELETE`**
  - **Related Tables:** `blood_request`, `recipient`, `hospital`
  - **Required Fields (`POST`/`PUT`):** `recipient_id` (FK), `hospital_id` (FK), `blood_group`, `request_date`, `priority` (`"High" | "Low"`), `request_status` (`"Pending" | "Done"`)
  - **Optional Fields:** `request_id` (auto)
  - **Query Parameters:** `?search=`, `?blood_group=`, `?priority=`, `?request_status=`, `?hospital_id=`, `?recipient_id=`, `?ordering=`, `?page=`, `?page_size=`
  - **Custom Status Action (`PATCH /api/v1/blood-requests/{request_id}/status/`):** `{ "request_status": "Done" }`
  - **Expected Response:** `{ "request_id": 1, "recipient_id": 1, "hospital_id": 1, "blood_group": "A+", "request_date": "2026-02-01", "priority": "High", "request_status": "Pending" }`
  - **Status Codes:** `200 OK`, `201 Created`, `204 No Content`, `400 Bad Request`, `401 Unauthorized`, `404 Not Found`
  - **Permissions:** `IsAuthenticated` (`Admin`, `Doctor`, `Staff`)

### 5.4 Blood Transactions (`/api/v1/blood-transactions/`)
- **`GET /api/v1/blood-transactions/`**, **`GET /api/v1/blood-transactions/{transaction_id}/`**, **`POST`**, **`PUT`**, **`PATCH`**, **`DELETE`**
  - **Related Tables:** `blood_transaction`, `blood_request`, `blood_stock`
  - **Required Fields (`POST`/`PUT`):** `request_id` (FK), `stock_id` (FK), `transaction_date`, `units_issued` (`>= 1`), `transaction_type` (`Donation|Issue|Transfer|Return|Discard`), `status` (`Pending|Completed`)
  - **Optional Fields:** `transaction_id` (auto)
  - **Query Parameters:** `?search=`, `?transaction_type=`, `?status=`, `?request_id=`, `?stock_id=`, `?ordering=`, `?page=`, `?page_size=`
  - **Expected Response:** `{ "transaction_id": 1, "request_id": 1, "stock_id": 1, "transaction_date": "2026-03-31", "units_issued": 2, "transaction_type": "Donation", "status": "Completed" }`
  - **Status Codes:** `200 OK`, `201 Created`, `204 No Content`, `400 Bad Request`, `401 Unauthorized`, `404 Not Found`
  - **Permissions:** `IsAuthenticated` (`Admin`, `Staff`; `Admin` for `DELETE`)

---

## Module 6: Clinical & Operations (`blood_test`, `appointment`, `doctor`, `staff`)

### 6.1 Blood Tests (`/api/v1/blood-tests/`)
- **`GET /api/v1/blood-tests/`**, **`GET /api/v1/blood-tests/{test_id}/`**, **`POST`**, **`PUT`**, **`PATCH`**, **`DELETE`**
  - **Related Tables:** `blood_test`, `blood_donation`, `donor`
  - **Required Fields (`POST`/`PUT`):** `donation_id` (FK), `donor_id` (FK), `blood_group`, `HIV_result` (`Negative|Positive`), `Hepatitis_result` (`Negative|Positive`), `malaria_result` (`Negative|Positive`), `test_date`
  - **Optional Fields:** `test_id` (auto)
  - **Query Parameters:** `?search=`, `?blood_group=`, `?donor_id=`, `?donation_id=`, `?flagged=true|false`, `?ordering=`, `?page=`, `?page_size=`
  - **Expected Response:** `{ "test_id": 1, "donation_id": 1, "donor_id": 1, "blood_group": "A+", "HIV_result": "Negative", "Hepatitis_result": "Negative", "malaria_result": "Negative", "test_date": "2026-10-01" }`
  - **Status Codes:** `200 OK`, `201 Created`, `204 No Content`, `400 Bad Request`, `401 Unauthorized`, `404 Not Found`
  - **Permissions:** `IsAuthenticated` (`Admin`, `Doctor`, `Staff` — lab screening PHI protected behind auth)

### 6.2 Appointments (`/api/v1/appointments/`)
- **`GET /api/v1/appointments/`**, **`GET /api/v1/appointments/{appointment_id}/`**, **`POST`**, **`PUT`**, **`PATCH`**, **`DELETE`**
  - **Related Tables:** `appointment`, `donor`, `blood_bank`
  - **Required Fields (`POST`/`PUT`):** `donor_id` (FK), `bank_id` (FK), `appointment_date`, `appointment_time`, `purpose`, `appointment_status` (`Scheduled|Completed|Cancelled`)
  - **Optional Fields:** `appointment_id` (auto), `remarks` (nullable string)
  - **Query Parameters:** `?search=`, `?donor_id=`, `?bank_id=`, `?appointment_status=`, `?appointment_date=`, `?ordering=`, `?page=`, `?page_size=`
  - **Expected Response:** `{ "appointment_id": 1, "donor_id": 1, "bank_id": 1, "appointment_date": "2026-12-01", "appointment_time": "09:00:00", "purpose": "Blood Donation", "appointment_status": "Scheduled", "remarks": "First time donor" }`
  - **Status Codes:** `200 OK`, `201 Created`, `204 No Content`, `400 Bad Request`, `401 Unauthorized`, `404 Not Found`
  - **Permissions:** `IsAuthenticated` (`Admin`, `Doctor`, `Staff`)

### 6.3 Doctors (`/api/v1/doctors/`)
- **`GET /api/v1/doctors/`**, **`GET /api/v1/doctors/{doctor_id}/`**, **`POST`**, **`PUT`**, **`PATCH`**, **`DELETE`**
  - **Related Tables:** `doctor`, `hospital`
  - **Required Fields (`POST`/`PUT`):** `doctor_name`, `specilization`, `hospital_id` (FK), `phone` (10 digits, unique), `email` (unique), `experience` (`>= 0`), `licence_number` (unique)
  - **Optional Fields:** `doctor_id` (auto)
  - **Query Parameters:** `?search=`, `?hospital_id=`, `?specilization=`, `?ordering=`, `?page=`, `?page_size=`
  - **Expected Response:** `{ "doctor_id": 1, "doctor_name": "Dr. Rajesh Mehta", "specilization": "Cardiology", "hospital_id": 1, "phone": "9876501001", "email": "rajesh.mehta@example.com", "experience": 15, "licence_number": "MH-LIC-1001" }`
  - **Status Codes:** `200 OK`, `201 Created`, `204 No Content`, `400 Bad Request`, `401 Unauthorized`, `404 Not Found`
  - **Permissions:** `IsAuthenticated` (`Admin`, `Doctor`, `Staff` read; `Admin` write/delete)

### 6.4 Staff (`/api/v1/staff/`)
- **`GET /api/v1/staff/`**, **`GET /api/v1/staff/{staff_id}/`**, **`POST`**, **`PUT`**, **`PATCH`**, **`DELETE`**
  - **Related Tables:** `staff`
  - **Required Fields (`POST`/`PUT`):** `staff_name`, `gender` (`male|female|other`), `phone` (10 digits, unique), `email` (unique), `address`, `role`, `salary` (`> 0`)
  - **Optional Fields:** `staff_id` (auto)
  - **Query Parameters:** `?search=`, `?role=`, `?gender=`, `?ordering=`, `?page=`, `?page_size=`
  - **Expected Response:** `{ "staff_id": 1, "staff_name": "Ramesh Yadav", "gender": "Male", "phone": "9123401001", "email": "ramesh.yadav@example.com", "address": "Vashi, Navi Mumbai", "role": "Helper", "salary": "15000.00" }`
  - **Status Codes:** `200 OK`, `201 Created`, `204 No Content`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`
  - **Permissions:** `IsAdminUser` (strictly `Admin` for salary visibility and CRUD)

---

## Module 7: Nested Relationship & Foreign-Key Lookup Endpoints

| Endpoint URL | Method | Purpose | Related Tables | Auth / Permissions |
| --- | --- | --- | --- | --- |
| `/api/v1/donors/{donor_id}/donations/` | `GET` | Replaces `GetDonationsByDonor(id)` | `blood_donation`, `donor` | `IsAuthenticated` |
| `/api/v1/donors/{donor_id}/tests/` | `GET` | Screening history for one donor | `blood_test`, `donor` | `IsAuthenticated` |
| `/api/v1/donors/{donor_id}/appointments/` | `GET` | Appointment history for one donor | `appointment`, `donor` | `IsAuthenticated` |
| `/api/v1/hospitals/{hospital_id}/recipients/` | `GET` | Replaces `GetRecipientsByHospital(id)` | `recipient`, `hospital` | `IsAuthenticated` |
| `/api/v1/hospitals/{hospital_id}/doctors/` | `GET` | Doctors affiliated with hospital | `doctor`, `hospital` | `IsAuthenticated` |
| `/api/v1/blood-banks/{bank_id}/stock/` | `GET` | Replaces `GetAvailableStockByBank(id)` | `blood_stock`, `blood_bank` | `IsAuthenticated` |
| `/api/v1/blood-requests/{request_id}/transactions/` | `GET` | Transactions linked to one blood request | `blood_transaction`, `blood_request` | `IsAuthenticated` |
| `/api/v1/{resource}/options/` | `GET` | Lightweight `{ id, label }` list for FK `<select>` dropdowns in `DataTableView.jsx` | Parent FK table (`donor`, `hospital`, `recipient`, `blood_bank`, `blood_donation`, `blood_request`, `blood_stock`) | `IsAuthenticated` |
