# Implemented API Documentation (`API_DOCUMENTATION.md`)

**Base URL (Dev):** `http://localhost:8000/api` (proxied at `/api` by Vite `http://localhost:5173`)  
**Authentication Header:** `Authorization: Bearer <ACCESS_TOKEN>`  
**Refresh Token Storage:** `HttpOnly`, `SameSite=Lax`, `Secure` (production) cookie `lifeline_refresh_token`

---

## 1. Authentication & JWT Endpoints (`backend/accounts/`)

| Method | Endpoint | Auth | Throttled | Purpose |
| --- | --- | --- | --- | --- |
| `GET` | `/api/auth/config/` | `AllowAny` | No | Returns `{ google_enabled, google_client_id }` (public Client ID only; also sets CSRF cookie) |
| `POST` | `/api/auth/google/` | `AllowAny` | Yes (`auth`) | Verifies Google ID token (`id_token`), authenticates/creates user by `sub`, returns `{ access, token_type, expires_in, user }` + sets `HttpOnly` refresh cookie |
| `POST` | `/api/auth/google/link/` | `IsAuthenticated` | Yes (`auth`) | Explicitly binds `google_sub` for an already signed-in matching-email user |
| `POST` | `/api/auth/login/` | `AllowAny` | Yes (`auth`) | Email/password login + role match check; issues access JWT + `HttpOnly` refresh cookie |
| `POST` | `/api/auth/register/` | `AllowAny` | Yes (`auth`) | Local signup (enforces `Donor` least-privilege role, blocks mass assignment) |
| `POST` | `/api/auth/token/refresh/` | `AllowAny` (valid refresh cookie/token) | Yes (`auth`) | Rotates refresh token (`ROTATE_REFRESH_TOKENS=True`), blacklists previous token, returns new `{ access }` |
| `POST` | `/api/auth/token/verify/` | `AllowAny` | Yes (`auth`) | Verifies an application JWT (`{ "token": "..." }` → `{ "valid": true }`) |
| `POST` | `/api/auth/logout/` | `IsAuthenticated` | No | Blacklists refresh token & clears `HttpOnly` cookie |
| `GET` | `/api/auth/me/` | `IsAuthenticated` | No | Returns authenticated `{ "user": ... }` |

### Example: Google Sign-In (`POST /api/auth/google/`)
Request:
```json
{
  "id_token": "<google-gis-credential-jwt>"
}
```
Response (`200 OK` / `201 Created`):
```json
{
  "access": "<simplejwt-access-token>",
  "token_type": "Bearer",
  "expires_in": 900,
  "user": {
    "id": 1,
    "email": "donor@example.com",
    "name": "Aarav Kulkarni",
    "full_name": "Aarav Kulkarni",
    "role": "Donor",
    "avatar_url": "https://lh3.googleusercontent.com/...",
    "locale": "en",
    "email_verified": true,
    "auth_provider": "google"
  }
}
```
Error Responses:
- `401 INVALID_GOOGLE_TOKEN`: Invalid, expired, wrong-audience, wrong-issuer, or unverified email Google token.
- `409 ACCOUNT_LINK_REQUIRED`: Email already exists on a password account without a verified `google_sub`.
- `503 GOOGLE_NOT_CONFIGURED`: `GOOGLE_CLIENT_ID` not yet set in `.env`.

---

## 2. Health, Telemetry & Protected Clinical Endpoints (`backend/bloodbank/`)

| Method | Endpoint | Auth & Permissions | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health/` | `AllowAny` | Lightweight health status (`{ "ok": true, "status": "healthy", "mode": "live" }`) |
| `GET` | `/api/health/database/` | `IsAuthenticated` | Verifies MySQL `SELECT 1` without exposing credentials (`200` or `503`) |
| `GET` | `/api/public/overview/` | `AllowAny` | Anonymized aggregate landing counts & blood group stock sums (zero PII) |
| `GET` | `/api/meta/` | `IsAuthenticated` | Schema metadata for the 12 blood bank tables |
| `GET` | `/api/dashboard/` | `IsAuthenticated` | Role-scoped dashboard metrics (Donors do not receive other patients' PII) |
| `GET`, `POST` | `/api/tables/<table_name>/` | `IsAuthenticated` + RBAC/IDOR | List or create rows in the 12 schema tables |
| `GET`, `PUT`, `PATCH`, `DELETE` | `/api/tables/<table_name>/<id>/` | `IsAuthenticated` + RBAC/IDOR | Object-level authorized single-record operations |
| `GET` | `/api/procedures/donors-by-blood-group/?blood_group=...` | `Admin`, `Staff`, `Doctor` | Requests filtered by blood group |
| `GET` | `/api/procedures/donations-by-donor/<donor_id>/` | `IsAuthenticated` (Donor own-only) | Donation history for a donor |
| `GET` | `/api/procedures/recipients-by-hospital/<hospital_id>/` | `Admin`, `Staff`, `Doctor` (own hospital) | Recipients for a hospital |
| `GET` | `/api/procedures/stock-by-bank/<bank_id>/` | `IsAuthenticated` | Stock units by blood bank |
