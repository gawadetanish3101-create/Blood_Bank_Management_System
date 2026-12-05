# LifeLine Hub — Blood Bank Management System

A complete, responsive full-stack **Blood Bank Management System** (**LifeLine Hub**) built with **React (Vite)**, **Node.js + Express**, and **MySQL 8.0**, designed directly around the `Blood_Bank_Management_System` database schema.

## Features

- **Full-Stage Bio-Telemetry Home Page**: Interactive `<canvas>` red-blood-cell network, shockwave bio-core orb, instant ABO/Rh compatibility scanner, and clickable system module cards.
- **Command Overview Dashboard**: Live KPIs, interactive liquid blood-group vials & compatibility matrix, Emergency Blood Dispatch & Cross-Match Simulator, Regional City Network Hub, Component Mix SVG donut chart, and Clinical Alert Radar.
- **Full CRUD Management for All 12 MySQL Tables**:
  - `donor`, `recipient`, `hospital`, `blood_bank`
  - `blood_stock`, `blood_donation`, `blood_request`, `blood_transaction`
  - `blood_test`, `appointment`, `doctor`, `staff`
- **Search, Filter, Sort, Cards View & CSV Export**: Instant search across columns, blood-group filtering, sortable headers, dual Table/Cards layout, SQL constraint badges, and one-click CSV export.
- **Foreign-Key Smart Dropdowns**: Linked fields (`donor_id`, `hospital_id`, `bank_id`, `recipient_id`, `donation_id`, `request_id`, `stock_id`) load readable options from the database.
- **Frontend Preview Mode + Live Backend Integration**:
  - Works **out-of-the-box as a standalone frontend on Vercel** using sample data seeded from `database/schema.sql` (persisted in `localStorage` with full SQL constraint checks).
  - Automatically switches to **live MySQL data** whenever the Express backend (`server/`) is connected (locally via Vite proxy or via `VITE_API_URL` in production).

---

## Project Structure

```text
Blood_Bank_Management/
├── database/
│   └── schema.sql          # Full MySQL schema, sample data & stored procedures
├── server/
│   ├── db.js               # MySQL connection pool (mysql2/promise)
│   ├── tableConfig.js      # Schema metadata & validation definitions
│   ├── routes/
│   │   ├── crud.js         # Generic CRUD endpoints (/api/tables/:table)
│   │   └── dashboard.js    # Health, dashboard metrics & stored procedures
│   ├── index.js            # Express server (API + production static build)
│   └── .env.example        # Environment variable template
├── client/
│   ├── src/
│   │   ├── api.js          # Live API client with automatic sample-data preview fallback
│   │   ├── sampleData.js   # Exact schema metadata & initial SQL sample records
│   │   ├── App.jsx
│   │   ├── styles.css
│   │   └── components/
│   │       ├── BioCanvas.jsx
│   │       ├── DashboardView.jsx
│   │       ├── DataTableView.jsx
│   │       └── HomeView.jsx
│   └── package.json
├── scripts/
│   └── dev.js              # Starts Express API + Vite React dev server
├── vercel.json             # Vercel frontend build configuration
└── package.json
```

---

## API Endpoints Configured (Ready for Backend Integration)

- `GET /api/health` — Database connection check
- `GET /api/meta` — Table metadata for all 12 tables
- `GET /api/dashboard` — Aggregated KPIs, blood group stock, bank totals, recent records
- `GET /api/tables/:table` — List all rows for a table
- `POST /api/tables/:table` — Insert a new row
- `PUT /api/tables/:table/:id` — Update an existing row
- `DELETE /api/tables/:table/:id` — Delete a row
- `GET /api/procedures/donors-by-blood-group?blood_group=B+`
- `GET /api/procedures/donations-by-donor/:id`
- `GET /api/procedures/recipients-by-hospital/:id`
- `GET /api/procedures/stock-by-bank/:id`

---

## Running Locally

### Frontend Only (Instant Preview)

```bash
npm --prefix client install
npm --prefix client run dev
```

Open [http://localhost:5173](http://localhost:5173).

### Full Stack (React + Express + MySQL)

1. **Import the MySQL Database** (`database/schema.sql`) in MySQL Workbench or CLI:
   ```sql
   SOURCE database/schema.sql;
   ```
2. **Configure `server/.env`**: Copy `server/.env.example` to `server/.env` and set your `DB_PASSWORD`.
3. **Install & Run**:
   ```bash
   npm run install:all
   npm run dev
   ```

## Deploying Frontend on Vercel

1. Push this repository to GitHub.
2. Import the repository in **Vercel** (`vercel.json` automatically builds `client` and outputs `client/dist`).
3. Later, when connecting a hosted Express + MySQL backend, add the environment variable `VITE_API_URL=https://your-backend-url/api` in Vercel.
