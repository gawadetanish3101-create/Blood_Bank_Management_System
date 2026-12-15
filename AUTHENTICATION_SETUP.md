# Authentication Architecture & Setup (`AUTHENTICATION_SETUP.md`)

This document describes how Google Identity Services (OAuth 2.0) and Simple JWT authentication work across Django (`backend/accounts/`) and React (`client/`).

---

## 1. Architecture Overview

1. **Frontend Sign-In (`client/src/components/LoginView.jsx`):**
   - Queries `GET /api/auth/config/` to retrieve the public `google_client_id` (or falls back to `VITE_GOOGLE_CLIENT_ID`).
   - Loads `https://accounts.google.com/gsi/client` and renders Google's official button (`google.accounts.id.renderButton`).
   - Upon sign-in, Google calls `handleGoogleCredential(response)` with a signed Google ID token (`response.credential`).
   - Frontend never trusts client-claimed profile fields; it posts `{ "id_token": response.credential }` to `POST /api/auth/google/`.

2. **Backend Verification (`backend/accounts/google_auth.py` & `backend/accounts/views.py`):**
   - `verify_google_id_token` calls `google.oauth2.id_token.verify_oauth2_token(...)` against `settings.GOOGLE_CLIENT_ID`.
   - Enforces issuer (`accounts.google.com` or `https://accounts.google.com`), audience (`GOOGLE_CLIENT_ID`), `exp`, `iat`, non-empty `sub`, and `email_verified is True`.
   - Looks up existing `PortalUser` by `google_sub` (`sub` claim).
   - If not found by `sub` but the email exists on an unlinked local password account, returns `409 Conflict` (`ACCOUNT_LINK_REQUIRED`) rather than silently auto-linking without proof. Authenticated users with matching email can explicitly link via `POST /api/auth/google/link/`.
   - New Google accounts are created with `role = 'Donor'` (least privilege) and unusable password.

3. **Simple JWT Issuance & Secure Cookie Strategy (`backend/accounts/tokens.py`, `client/src/api.js`):**
   - Short-lived `access` JWT (default `15` minutes) is returned in JSON and held **strictly in React memory** (`inMemoryAccessToken`), never `localStorage`.
   - Long-lived `refresh` JWT (default `7` days) is placed in an **`HttpOnly`, `SameSite=Lax`, `Secure` (in production)** cookie (`lifeline_refresh_token`) scoped to `/api/`.
   - `ROTATE_REFRESH_TOKENS = True` and `BLACKLIST_AFTER_ROTATION = True` automatically invalidate old refresh tokens on every refresh and on `POST /api/auth/logout/`.

4. **Authorization & Anti-IDOR Enforcement (`backend/bloodbank/permissions.py`):**
   - All private endpoints default to `IsAuthenticated`.
   - `Donor`, `Doctor`, `Staff`, and `Admin` roles enforce row-level and object-level isolation (`donor.email`, `doctor.hospital_id`, `staff.email`).

---

## 2. Environment Setup Summary

1. Follow **`AUTH.md`** to obtain `GOOGLE_CLIENT_ID` from Google Cloud Console.
2. Fill `.env` at the project root using `.env.example` as template.
3. Run migrations for auth & token blacklist tables:
   ```powershell
   python backend/manage.py migrate
   ```
4. Start Django (`python backend/manage.py runserver 8000`) and Vite (`npm --prefix client run dev`).
5. Visit `http://localhost:5173/#login` to test Sign in with Google.
