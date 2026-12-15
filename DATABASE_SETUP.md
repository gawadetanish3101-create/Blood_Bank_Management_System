# MySQL Database Setup & Schema Mapping (`DATABASE_SETUP.md`)

---

## 1. MySQL Database Creation & Seed

Import the existing 12-table MySQL schema (`database/schema.sql`) into your local or cloud MySQL 8.0 instance:

```powershell
mysql -u root -p < database/schema.sql
```

Or open `database/schema.sql` inside **MySQL Workbench** and execute the script. This creates the `Blood_Bank_Management_System` database, all 12 domain tables, foreign keys, check constraints, and stored procedures.

---

## 2. Configure Credentials in `.env`

Edit `Blood_Bank_Management/.env` with your MySQL credentials (never commit `.env`):

```dotenv
DB_ENGINE=django.db.backends.mysql
DB_NAME=Blood_Bank_Management_System
DB_USER=root
DB_PASSWORD=YOUR_ACTUAL_MYSQL_PASSWORD
DB_HOST=localhost
DB_PORT=3306
DB_CONN_MAX_AGE=60
```

> Django uses the official `django.db.backends.mysql` engine. `backend/config/__init__.py` automatically uses `mysqlclient` if installed, or pure-Python `PyMySQL` (`backend/requirements.txt`) transparently on Windows without needing C++ build tools.

---

## 3. Schema Mapping Details

| Source Table (`database/schema.sql`) | Django Model (`backend/bloodbank/models.py`) | `managed` | Primary Key | Notes |
| --- | --- | --- | --- | --- |
| `donor` | `Donor` | `False` | `donor_id` (manual PK) | Preserves `age >= 18`, `phone`/`email` unique |
| `hospital` | `Hospital` | `False` | `hospital_id` (manual PK) | Preserves `Address`, `contact_persson` exact column names |
| `recipient` | `Recipient` | `False` | `recipient_id` (manual PK) | FK `hospital_id -> hospital` |
| `blood_bank` | `BloodBank` | `False` | `bank_id` (Auto) | Unique `email` |
| `blood_stock` | `BloodStock` | `False` | `stock_id` (Auto) | FK `bank_id -> blood_bank` |
| `blood_donation` | `BloodDonation` | `False` | `donation_id` (Auto) | FKs `donor_id`, `bank_id`; `quantity < 350` |
| `blood_request` | `BloodRequest` | `False` | `request_id` (Auto) | FKs `recipient_id`, `hospital_id` |
| `blood_transaction` | `BloodTransaction` | `False` | `transaction_id` (Auto) | FKs `request_id`, `stock_id` |
| `doctor` | `Doctor` | `False` | `doctor_id` (Auto) | FK `hospital_id`; exact column `specilization` |
| `staff` | `Staff` | `False` | `staff_id` (Auto) | Unique `phone`, `email`; `salary > 0` |
| `blood_test` | `BloodTest` | `False` | `test_id` (Auto) | FKs `donation_id`, `donor_id` |
| `appointment` | `Appointment` | `False` | `appointment_id` (Auto) | FKs `donor_id`, `bank_id` |
| `portal_user` *(Django Auth)* | `PortalUser` (`accounts/models.py`) | `True` | `id` (Auto) | Stores `google_sub`, `role`, `auth_provider` |
| `token_blacklist_*` | Simple JWT Blacklist | `True` | `id` (Auto) | Invalidates rotated & logged-out refresh tokens |

---

## 4. Run Django Migrations Safely

Because all 12 domain models use `managed = False`, running `migrate` creates **only** Django's authentication (`portal_user`), admin, session, and `token_blacklist` tables without touching or overwriting your 12 clinical tables:

```powershell
python backend/manage.py migrate
```

Verify connectivity after starting the server by calling `GET /api/health/database/` with a valid Bearer JWT.
