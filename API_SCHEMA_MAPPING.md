# Database Schema to API Mapping (`API_SCHEMA_MAPPING.md`)

**Database Engine & Name:** MySQL 8.0 — `Blood_Bank_Management_System`  
**Schema Source:** `database/schema.sql` (12 tables + 4 stored procedures)  
**Target API Style:** Django REST Framework (`/api/v1/...`)

---

## 1. Entity-Relationship Overview

```text
hospital (1) ────< (N) recipient (1) ────< (N) blood_request (1) ────< (N) blood_transaction
   │                                              ▲                           │
   └───< (N) doctor                               │ (N)                       │ (N)
                                            hospital_id                       ▼
donor (1) ────< (N) blood_donation (1) ────< (N) blood_test             blood_stock (1)
   │                    │                                                     ▲
   │                    └───────────────────> (1) blood_bank (1) ─────────────┘
   └──────────< (N) appointment ────────────> (1) blood_bank

staff (standalone operational table; no SQL FK constraints)
```

### Relationship Summary (`database/schema.sql`)

| Relationship Type | Parent Table | Child Table | Foreign Key Column | Cardinality Notes |
| --- | --- | --- | --- | --- |
| One-to-Many (`1:N`) | `hospital` | `recipient` | `recipient.hospital_id -> hospital.hospital_id` | One hospital treats many recipients |
| One-to-Many (`1:N`) | `hospital` | `doctor` | `doctor.hospital_id -> hospital.hospital_id` | Constraint `fk_doctor_hospital` |
| One-to-Many (`1:N`) | `hospital` | `blood_request` | `blood_request.hospital_id -> hospital.hospital_id` | One hospital places many blood requests |
| One-to-Many (`1:N`) | `recipient` | `blood_request` | `blood_request.recipient_id -> recipient.recipient_id` | One recipient has many blood requests |
| One-to-Many (`1:N`) | `blood_bank` | `blood_stock` | `blood_stock.bank_id -> blood_bank.bank_id` | One blood bank holds many stock batches |
| One-to-Many (`1:N`) | `donor` | `blood_donation` | `blood_donation.donor_id -> donor.donor_id` | One donor performs many donations |
| One-to-Many (`1:N`) | `blood_bank` | `blood_donation` | `blood_donation.bank_id -> blood_bank.bank_id` | One blood bank records many donations |
| One-to-Many (`1:N`) | `blood_donation` | `blood_test` | `blood_test.donation_id -> blood_donation.donation_id` | Lab screening linked to donation (not declared `UNIQUE`, so modeled `1:N`) |
| One-to-Many (`1:N`) | `donor` | `blood_test` | `blood_test.donor_id -> donor.donor_id` | Direct donor reference on screening test |
| One-to-Many (`1:N`) | `donor` | `appointment` | `appointment.donor_id -> donor.donor_id` | One donor schedules many appointments |
| One-to-Many (`1:N`) | `blood_bank` | `appointment` | `appointment.bank_id -> blood_bank.bank_id` | One blood bank hosts many appointments |
| One-to-Many (`1:N`) | `blood_request` | `blood_transaction` | `blood_transaction.request_id -> blood_request.request_id` | One request can span multiple stock transactions |
| One-to-Many (`1:N`) | `blood_stock` | `blood_transaction` | `blood_transaction.stock_id -> blood_stock.stock_id` | One stock batch can fulfill multiple transactions |
| Standalone | `staff` | — | None | No SQL foreign keys |

---

## 2. Table-by-Table Schema & Endpoint Mapping

### 2.1 `donor`
- **Primary Key:** `donor_id` (`INT`, **manual PK — NOT `AUTO_INCREMENT` in `schema.sql`**)
- **Columns & Constraints:**
  - `donor_id` (`INT`, `PRIMARY KEY`) — Optional on DRF `POST` if server assigns `MAX(donor_id) + 1` *(matching `crud.js`)*, or required if client supplies ID.
  - `name` (`VARCHAR(100)`, `NOT NULL`) — **Required**
  - `age` (`INT`, `CHECK (age >= 18)`) — Optional in SQL (`NULL` allowed), **Required in UI** (`min: 18`)
  - `blood_group` (`VARCHAR(10)`, `NOT NULL`) — **Required**, choices `['A+','A-','B+','B-','O+','O-','AB+','AB-']`
  - `phone` (`VARCHAR(15)`, `UNIQUE`) — **Unique**, Required in UI
  - `city` (`VARCHAR(50)`, `DEFAULT 'Unknown'`) — Optional
  - `email` (`VARCHAR(100)`, `UNIQUE`) — **Unique**, Required in UI
- **Mapped Endpoints:**
  - `GET /api/v1/donors/` (list, filter `blood_group`, `city`, search `name`/`email`/`phone`, sort)
  - `POST /api/v1/donors/`
  - `GET /api/v1/donors/{donor_id}/`
  - `PUT /api/v1/donors/{donor_id}/`
  - `PATCH /api/v1/donors/{donor_id}/`
  - `DELETE /api/v1/donors/{donor_id}/`
  - Nested Relationships: `GET /api/v1/donors/{donor_id}/donations/`, `GET /api/v1/donors/{donor_id}/tests/`, `GET /api/v1/donors/{donor_id}/appointments/`

---

### 2.2 `hospital`
- **Primary Key:** `hospital_id` (`INT`, **manual PK — NOT `AUTO_INCREMENT`**)
- **Columns & Constraints:**
  - `hospital_id` (`INT`, `PRIMARY KEY`)
  - `Address` (`TEXT`, nullable in SQL; Required in UI) — **Exact SQL casing: capital `A`**
  - `city` (`VARCHAR(30)`, nullable in SQL; Required in UI)
  - `phone` (`CHAR(10)`, `UNIQUE`, nullable in SQL; Required in UI) — **Unique**, max 10 chars
  - `register_number` (`INT`, nullable in SQL; Required in UI)
  - `contact_persson` (`VARCHAR(20)`, nullable in SQL; Required in UI) — **Exact SQL spelling: double `s` (`contact_persson`)**
- **Mapped Endpoints:**
  - `GET /api/v1/hospitals/`
  - `POST /api/v1/hospitals/`
  - `GET /api/v1/hospitals/{hospital_id}/`
  - `PUT /api/v1/hospitals/{hospital_id}/`
  - `PATCH /api/v1/hospitals/{hospital_id}/`
  - `DELETE /api/v1/hospitals/{hospital_id}/`
  - Nested Relationships: `GET /api/v1/hospitals/{hospital_id}/recipients/`, `GET /api/v1/hospitals/{hospital_id}/doctors/`, `GET /api/v1/hospitals/{hospital_id}/requests/`

---

### 2.3 `recipient`
- **Primary Key:** `recipient_id` (`INT`, **manual PK — NOT `AUTO_INCREMENT`**)
- **Foreign Key:** `hospital_id -> hospital(hospital_id)`
- **Columns & Constraints:**
  - `recipient_id` (`INT`, `PRIMARY KEY`)
  - `hospital_id` (`INT`, FK, Required in UI)
  - `name` (`VARCHAR(100)`, `NOT NULL`)
  - `age` (`INT`, `CHECK (age >= 0)`, Required in UI)
  - `blood_group` (`VARCHAR(10)`, `NOT NULL`)
  - `phone` (`VARCHAR(15)`, `UNIQUE`, Required in UI)
  - `city` (`VARCHAR(50)`, `DEFAULT 'Unknown'`)
  - `gender` (`VARCHAR(20)`, `NOT NULL`)
- **Mapped Endpoints:**
  - `GET /api/v1/recipients/`, `POST /api/v1/recipients/`, `GET /api/v1/recipients/{recipient_id}/`, `PUT/PATCH/DELETE /api/v1/recipients/{recipient_id}/`
  - Nested: `GET /api/v1/recipients/{recipient_id}/requests/`

---

### 2.4 `blood_bank`
- **Primary Key:** `bank_id` (`INT AUTO_INCREMENT`)
- **Columns & Constraints:**
  - `bank_id` (`INT`, `PRIMARY KEY`, `AUTO_INCREMENT`)
  - `bank_name` (`VARCHAR(100)`, `NOT NULL`)
  - `address` (`VARCHAR(200)`, Required in UI)
  - `city` (`VARCHAR(50)`, Required in UI)
  - `state` (`VARCHAR(50)`, Required in UI)
  - `phone` (`VARCHAR(15)`, Required in UI; not declared `UNIQUE` in `schema.sql`)
  - `email` (`VARCHAR(100)`, `UNIQUE`, Required in UI)
- **Mapped Endpoints:**
  - `GET /api/v1/blood-banks/`, `POST /api/v1/blood-banks/`, `GET/PUT/PATCH/DELETE /api/v1/blood-banks/{bank_id}/`
  - Nested: `GET /api/v1/blood-banks/{bank_id}/stock/`, `GET /api/v1/blood-banks/{bank_id}/donations/`, `GET /api/v1/blood-banks/{bank_id}/appointments/`

---

### 2.5 `blood_stock`
- **Primary Key:** `stock_id` (`INT AUTO_INCREMENT`)
- **Foreign Key:** `bank_id -> blood_bank(bank_id)`
- **Columns & Constraints:**
  - `stock_id` (`INT`, `PRIMARY KEY`, `AUTO_INCREMENT`)
  - `bank_id` (`INT`, FK, Required in UI)
  - `blood_group` (`VARCHAR(5)`, `NOT NULL`)
  - `component_type` (`VARCHAR(50)`, UI options: `Whole Blood`, `Plasma`, `Platelets`, `Red Blood Cells`)
  - `units_available` (`INT`, `DEFAULT 0`, UI `min: 0`)
  - `collection_date` (`DATE`, Required in UI)
  - `expiry_date` (`DATE`, Required in UI)
- **Mapped Endpoints:**
  - `GET /api/v1/blood-stock/`, `POST /api/v1/blood-stock/`, `GET/PUT/PATCH/DELETE /api/v1/blood-stock/{stock_id}/`
  - Aggregated/Custom: `GET /api/v1/public/overview/`, `GET /api/v1/dashboard/`, `GET /api/v1/dispatch/simulate/`

---

### 2.6 `blood_donation`
- **Primary Key:** `donation_id` (`INT AUTO_INCREMENT`)
- **Foreign Keys:** `donor_id -> donor(donor_id)`, `bank_id -> blood_bank(bank_id)`
- **Columns & Constraints:**
  - `donation_id` (`INT`, `PRIMARY KEY`, `AUTO_INCREMENT`)
  - `donor_id` (`INT`, FK, Required in UI)
  - `bank_id` (`INT`, FK, Required in UI)
  - `donation_date` (`DATE`, `NOT NULL`)
  - `blood_group` (`VARCHAR(3)`, `NOT NULL`)
  - `quantity` (`INT`, `CHECK (quantity < 350)`, UI `min: 50, max: 349`)
  - `hemoglobin_level` (`INT`, `NOT NULL`, UI `min: 1`)
  - `donation_status` (`SET('pending', 'done')`, Required in UI)
- **Mapped Endpoints:**
  - `GET /api/v1/blood-donations/`, `POST /api/v1/blood-donations/`, `GET/PUT/PATCH/DELETE /api/v1/blood-donations/{donation_id}/`
  - Nested: `GET /api/v1/blood-donations/{donation_id}/tests/`

---

### 2.7 `blood_request`
- **Primary Key:** `request_id` (`INT AUTO_INCREMENT`)
- **Foreign Keys:** `recipient_id -> recipient(recipient_id)`, `hospital_id -> hospital(hospital_id)`
- **Columns & Constraints:**
  - `request_id` (`INT`, `PRIMARY KEY`, `AUTO_INCREMENT`)
  - `recipient_id` (`INT`, FK, Required in UI)
  - `hospital_id` (`INT`, FK, Required in UI)
  - `blood_group` (`ENUM('A+','A-','B+','B-','O+','O-','AB+','AB-')`, Required in UI)
  - `request_date` (`DATE`, `NOT NULL`)
  - `priority` (`ENUM('High', 'Low')`, Required in UI)
  - `request_status` (`ENUM('Pending', 'Done')`, Required in UI)
- **Mapped Endpoints:**
  - `GET /api/v1/blood-requests/`, `POST /api/v1/blood-requests/`, `GET/PUT/PATCH/DELETE /api/v1/blood-requests/{request_id}/`
  - Custom/Action: `PATCH /api/v1/blood-requests/{request_id}/status/`, `GET /api/v1/blood-requests/{request_id}/transactions/`

---

### 2.8 `blood_transaction`
- **Primary Key:** `transaction_id` (`INT AUTO_INCREMENT`)
- **Foreign Keys:** `request_id -> blood_request(request_id)`, `stock_id -> blood_stock(stock_id)`
- **Columns & Constraints:**
  - `transaction_id` (`INT`, `PRIMARY KEY`, `AUTO_INCREMENT`)
  - `request_id` (`INT`, FK, Required in UI)
  - `stock_id` (`INT`, FK, Required in UI)
  - `transaction_date` (`DATE`, `NOT NULL`)
  - `units_issued` (`INT`, `NOT NULL`, UI `min: 1`)
  - `transaction_type` (`ENUM('Donation','Issue','Transfer','Return','Discard')`, Required in UI)
  - `status` (`ENUM('Pending', 'Completed')`, Required in UI)
- **Mapped Endpoints:**
  - `GET /api/v1/blood-transactions/`, `POST /api/v1/blood-transactions/`, `GET/PUT/PATCH/DELETE /api/v1/blood-transactions/{transaction_id}/`

---

### 2.9 `doctor`
- **Primary Key:** `doctor_id` (`INT AUTO_INCREMENT`)
- **Foreign Key:** `hospital_id -> hospital(hospital_id)` (`fk_doctor_hospital`)
- **Columns & Constraints:**
  - `doctor_id` (`INT`, `PRIMARY KEY`, `AUTO_INCREMENT`)
  - `doctor_name` (`VARCHAR(100)`, `NOT NULL`)
  - `specilization` (`VARCHAR(100)`, `NOT NULL DEFAULT 'general'`) — **Exact SQL spelling: `specilization`**
  - `hospital_id` (`INT`, FK, Required in UI)
  - `phone` (`VARCHAR(10)`, `NOT NULL UNIQUE`, `CHECK (length(phone) = 10)`)
  - `email` (`VARCHAR(100)`, `NOT NULL UNIQUE`)
  - `experience` (`INT`, `NOT NULL DEFAULT 0`, `CHECK (experience >= 0)`)
  - `licence_number` (`VARCHAR(50)`, `NOT NULL UNIQUE`)
- **Mapped Endpoints:**
  - `GET /api/v1/doctors/`, `POST /api/v1/doctors/`, `GET/PUT/PATCH/DELETE /api/v1/doctors/{doctor_id}/`

---

### 2.10 `staff` *(Sensitive: contains `salary`)*
- **Primary Key:** `staff_id` (`INT AUTO_INCREMENT`)
- **Columns & Constraints:**
  - `staff_id` (`INT`, `PRIMARY KEY`, `AUTO_INCREMENT`)
  - `staff_name` (`VARCHAR(100)`, `NOT NULL`)
  - `gender` (`VARCHAR(10)`, `NOT NULL`, `CHECK (gender IN ('male', 'female', 'other'))`) *(UI sends Title Case `'Male'`/`'Female'`/`'Other'`; DRF serializer should normalize to lowercase or accept case-insensitive)*
  - `phone` (`VARCHAR(10)`, `NOT NULL UNIQUE`, `CHECK (length(phone) = 10)`)
  - `email` (`VARCHAR(100)`, `NOT NULL UNIQUE`)
  - `address` (`VARCHAR(255)`, `NOT NULL`)
  - `role` (`VARCHAR(50)`, `NOT NULL DEFAULT 'helper'`)
  - `salary` (`DECIMAL(10,2)`, `NOT NULL DEFAULT 15000.00`, `CHECK (salary > 0)`)
- **Mapped Endpoints:**
  - `GET /api/v1/staff/`, `POST /api/v1/staff/`, `GET/PUT/PATCH/DELETE /api/v1/staff/{staff_id}/` **(Restricted: `Admin` only for salary & writes)**

---

### 2.11 `blood_test` *(Sensitive Clinical PHI)*
- **Primary Key:** `test_id` (`INT AUTO_INCREMENT`)
- **Foreign Keys:** `donation_id -> blood_donation(donation_id)`, `donor_id -> donor(donor_id)`
- **Columns & Constraints:**
  - `test_id` (`INT`, `PRIMARY KEY`, `AUTO_INCREMENT`)
  - `donation_id` (`INT`, FK, Required in UI)
  - `donor_id` (`INT`, FK, Required in UI)
  - `blood_group` (`VARCHAR(5)`, `NOT NULL`)
  - `HIV_result` (`VARCHAR(20)`, `NOT NULL`) — **Exact casing `HIV_result`**
  - `Hepatitis_result` (`VARCHAR(20)`, `NOT NULL`) — **Exact casing `Hepatitis_result`**
  - `malaria_result` (`VARCHAR(20)`, `NOT NULL`) — **Exact casing `malaria_result`**
  - `test_date` (`DATE`, `NOT NULL`)
- **Mapped Endpoints:**
  - `GET /api/v1/blood-tests/`, `POST /api/v1/blood-tests/`, `GET/PUT/PATCH/DELETE /api/v1/blood-tests/{test_id}/`
  - Custom: `GET /api/v1/blood-tests/?flagged=true` (where any of the 3 markers is `'Positive'`)

---

### 2.12 `appointment`
- **Primary Key:** `appointment_id` (`INT AUTO_INCREMENT`)
- **Foreign Keys:** `donor_id -> donor(donor_id)`, `bank_id -> blood_bank(bank_id)`
- **Columns & Constraints:**
  - `appointment_id` (`INT`, `PRIMARY KEY`, `AUTO_INCREMENT`)
  - `donor_id` (`INT`, FK, Required in UI)
  - `bank_id` (`INT`, FK, Required in UI)
  - `appointment_date` (`DATE`, `NOT NULL`)
  - `appointment_time` (`TIME`, `NOT NULL`)
  - `purpose` (`VARCHAR(100)`, `NOT NULL`)
  - `appointment_status` (`VARCHAR(30)`, `NOT NULL`, UI options: `Scheduled`, `Completed`, `Cancelled`)
  - `remarks` (`VARCHAR(255)`, nullable)
- **Mapped Endpoints:**
  - `GET /api/v1/appointments/`, `POST /api/v1/appointments/`, `GET/PUT/PATCH/DELETE /api/v1/appointments/{appointment_id}/`
  - Custom: `PATCH /api/v1/appointments/{appointment_id}/status/`

---

## 3. Stored Procedures Mapping (`database/schema.sql` Lines 322–356)

| Stored Procedure | SQL Query Behavior | Equivalent RESTful DRF Endpoint |
| --- | --- | --- |
| `GetDonorsByBloodGroup(blood_group1)` | `SELECT * FROM blood_request WHERE blood_group1 = blood_group` *(Schema naming mismatch: filters `blood_request`, not `donor`)* | `GET /api/v1/blood-requests/?blood_group={bg}` (plus `GET /api/v1/donors/?blood_group={bg}` for donors) |
| `GetDonationsByDonor(id)` | `SELECT * FROM blood_donation WHERE donor_id = id` | `GET /api/v1/donors/{donor_id}/donations/` (or `?donor_id={id}`) |
| `GetRecipientsByHospital(id)` | `SELECT * FROM recipient WHERE hospital_id = id` | `GET /api/v1/hospitals/{hospital_id}/recipients/` (or `?hospital_id={id}`) |
| `GetAvailableStockByBank(id)` | `SELECT bank_id, blood_group, units_available FROM blood_stock WHERE bank_id = id` | `GET /api/v1/blood-banks/{bank_id}/stock/` (or `?bank_id={id}`) |

---

## 4. Non-Schema Auth Requirement Justification

`database/schema.sql` contains **12 clinical/operational tables** and **zero authentication/user tables**. However, `client/src/components/LoginView.jsx` and `client/src/App.jsx` enforce role-gated access (`Admin`, `Doctor`, `Staff`) with Sign In and Account Registration.  
**Recommendation:** Do **not** alter the 12 schema tables; use Django's built-in `django.contrib.auth.models.User` (or a thin `PortalUser` model adding `role` choices `['Admin', 'Doctor', 'Staff']`) strictly for authentication and RBAC in the future Django backend.
