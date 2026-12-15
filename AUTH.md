# Google Authentication & Credentials Setup Guide (`AUTH.md`)

This beginner-friendly guide explains how to obtain your Google OAuth 2.0 Client ID and configure environment variables to activate **Sign in with Google** and live **MySQL + Django REST Framework** connectivity in **LifeLine Hub**.

> **How Authentication Works in This Project:**  
> The React frontend loads **Google Identity Services (GIS)** (`https://accounts.google.com/gsi/client`) to render the Google Sign-In button in `client/src/components/LoginView.jsx`. When a user signs in, Google returns a signed **Google ID Token (JWT)** directly to the frontend via JavaScript popup/One Tap, and the frontend sends that ID token (`id_token`) over `POST /api/auth/google/` to the Django backend (`backend/accounts/google_auth.py`). Django verifies the token server-side with `google-auth`, authenticates/creates the user by Google's stable `sub` identifier, returns a short-lived **Simple JWT access token**, and stores the **refresh token** in a secure **`HttpOnly` cookie**.  
> Because this project uses the GIS ID Token flow (no authorization-code server callback URL is used), **Authorized JavaScript origins** are mandatory and `GOOGLE_CLIENT_SECRET` is optional.

---

## A. Google Cloud Console Setup

Follow these steps in order:

1. **Open Google Cloud Console:** Go to https://console.cloud.google.com/.
2. **Sign in** using your Google account.
3. **Create or Select a Project:**
   - Click the project dropdown in the top bar → **New Project**.
   - Enter a project name such as `LifeLine Hub Blood Bank` and click **Create**.
   - Make sure the new project is selected in the top dropdown.
4. **Configure Google Auth Platform:**
   - In the left navigation menu, go to **APIs & Services → OAuth consent screen** (or search **Google Auth Platform** in the top search bar) and click **Get Started** if shown.
5. **Configure OAuth Consent Screen & Application Branding:**
   - **App name:** `LifeLine Hub`
   - **User support email:** Select your Google email.
   - Click **Next**.
6. **Configure Audience and Test Users:**
   - Choose **External** (unless you belong to a Google Workspace organization and want internal-only access) → **Create**.
   - Open the **Audience** section on the left. While publishing status is **Testing**, click **+ Add Users** under **Test users** and add the Gmail addresses you want to test with (for example, your own Gmail address).
   - *(When you are ready for any public Google account to sign in, publish the app or complete verification as required by Google.)*
7. **Navigate to Clients:**
   - In Google Auth Platform / **APIs & Services → Credentials**, click **Clients** (or **+ Create Credentials → OAuth client ID**).
8. **Create an OAuth 2.0 Client ID:**
   - Click **+ Create Client**.
9. **Select Application Type:**
   - Choose **Web application**.
   - Name it `LifeLine Hub Web Client`.
10. **Configure Authorized JavaScript Origins:**
    - Under **Authorized JavaScript origins**, click **+ Add URI** and add:
      - `http://localhost:5173` *(local Vite frontend)*
      - `http://127.0.0.1:5173` *(if opening localhost via IP)*
      - Add your production frontend URL later when deployed (for example, `https://your-domain.com`).
    - *Important:* Google treats `localhost` and `127.0.0.1` as distinct origins, and does NOT allow trailing slashes `/` or paths on JavaScript origins.
11. **Authorized Redirect URIs (If Required):**
    - This project uses the **Google Identity Services ID Token (`credential`) JavaScript callback**, so no backend `/callback` URL is hit by Google.
    - Leave **Authorized redirect URIs** blank unless you customize the flow later to use OAuth Authorization Code redirect flow. (Some strict setups optionally add `http://localhost:5173` cleanly, with no trailing slash.)
12. **Save the Configuration:**
    - Click **Create** (or **Save**).
    - Copy the **Client ID** shown (it ends with `.apps.googleusercontent.com`). Keep it handy for `.env`.

Official Google reference: https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid

---

## B. Credentials Required

| Credential | Purpose | Where to Obtain | Requirement |
| --- | --- | --- | --- |
| `GOOGLE_CLIENT_ID` | Identifies your web app to Google and verifies the `aud` claim on the Django backend | Google Cloud Console → Google Auth Platform → Clients | **Mandatory** for Google Login |
| `VITE_GOOGLE_CLIENT_ID` | Same public Client ID exposed to Vite/React so GIS renders the button (never a secret) | Same Client ID from Google Cloud Console | **Mandatory** for Google Login UI (`AUTH_CONFIG` fallback also reads `GOOGLE_CLIENT_ID`) |
| `GOOGLE_CLIENT_SECRET` | Server-side OAuth secret; **not required** by the GIS ID Token flow implemented here | Google Cloud OAuth Client details | **Optional** |
| `DJANGO_SECRET_KEY` | Cryptographic signing key for Django & HS256 Simple JWT tokens | Generate locally via Python (`get_random_secret_key()`) | **Mandatory** in production (`DJANGO_DEBUG=False`) |
| `DB_NAME` | Target MySQL database name (`Blood_Bank_Management_System`) | Your local MySQL or cloud DB provider | **Mandatory** |
| `DB_USER` | MySQL username (`root` or dedicated app user) | Your local MySQL or cloud DB provider | **Mandatory** |
| `DB_PASSWORD` | Password for the MySQL user | Your local MySQL or cloud DB provider | **Mandatory** |
| `DB_HOST` | MySQL server hostname (`localhost` locally or cloud endpoint) | Your local MySQL or cloud DB provider | **Mandatory** |
| `DB_PORT` | MySQL TCP port (`3306` default) | Your local MySQL or cloud DB provider | **Mandatory** |

Generate a fresh `DJANGO_SECRET_KEY` anytime in PowerShell/terminal without storing secrets in code:

```powershell
python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
```

---

## C. Google OAuth Configuration Details

- **Authorized JavaScript Origins:** The exact scheme + host + port of the **web page hosting the Google Sign-In button** (the frontend, NOT the Django API port). No paths, no trailing slashes.
- **Authorized Redirect URIs:** Only used if the browser redirects away to Google and Google redirects back to a callback endpoint with `?code=...`. Our implementation uses Google Identity Services `verify_oauth2_token` on the ID token posted from React to Django `POST /api/auth/google/`, so Google never redirects to `http://localhost:8000/...`.
- **Frontend Origin vs Backend API URL:**
  - Google checks the **Frontend Origin** (`http://localhost:5173` in dev, `https://your-domain.com` in prod).
  - React sends the verified credential to the **Backend API** (`/api/auth/google/` via Vite proxy to `http://localhost:8000` in dev, or `https://api.your-domain.com/api/auth/google/` in prod).
- **Resolving `origin_mismatch` / `redirect_uri_mismatch`:**
  - Verify the browser address bar URL (`http://localhost:5173` vs `http://127.0.0.1:5173`) matches an entry in **Authorized JavaScript origins** character-for-character (including `http://` vs `https://` and exact port).
  - Never include a trailing `/` on JavaScript origins.
  - Wait 5 minutes after saving in Google Cloud Console for changes to propagate globally.

**Example Origin & URL Pairs (Replace with your actual domains):**

```text
Development frontend (add to Authorized JavaScript origins): http://localhost:5173
Development backend  (Vite /api proxy target):               http://localhost:8000

Production frontend  (add to Authorized JavaScript origins): https://your-domain.com
Production backend   (CORS/API target):                      https://api.your-domain.com
```

---

## D. Configure the `.env` File

1. **Location:** Place `.env` in the **project root directory**:
   `Blood_Bank_Management/.env` (copy from `.env.example`).
2. **Example Configuration (Placeholders Only):**

```dotenv
# Django Core
DJANGO_SECRET_KEY=CHANGE_ME
DJANGO_DEBUG=True
DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1

# MySQL Database
DB_ENGINE=django.db.backends.mysql
DB_NAME=Blood_Bank_Management_System
DB_USER=root
DB_PASSWORD=CHANGE_ME
DB_HOST=localhost
DB_PORT=3306
DB_CONN_MAX_AGE=60

# Google OAuth 2.0
GOOGLE_CLIENT_ID=CHANGE_ME
GOOGLE_CLIENT_SECRET=CHANGE_ME_IF_REQUIRED_BY_FLOW

# Vite Frontend Public Env
VITE_GOOGLE_CLIENT_ID=CHANGE_ME
VITE_API_URL=/api

# Simple JWT
JWT_ACCESS_TOKEN_LIFETIME_MINUTES=15
JWT_REFRESH_TOKEN_LIFETIME_DAYS=7
JWT_REFRESH_COOKIE_NAME=lifeline_refresh_token
JWT_REFRESH_COOKIE_SAMESITE=Lax
JWT_REFRESH_COOKIE_SECURE=False

# CORS & CSRF
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000
CSRF_TRUSTED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000

# Frontend
FRONTEND_URL=http://localhost:5173
```

3. **Formatting & Safety Rules:**
   - Do **not** wrap values in quotes (`GOOGLE_CLIENT_ID=1234.apps.googleusercontent.com`, no extra spaces around `=`).
   - Replace every `CHANGE_ME` value before going live.
   - Keep `.env` out of GitHub (`.gitignore` already ignores `.env`, `backend/.env`, `client/.env`, and `server/.env`). Never commit real keys.
   - Use **separate OAuth Client IDs and strong secrets** for local development vs production (`DJANGO_DEBUG=False`, `JWT_REFRESH_COOKIE_SECURE=True`).
   - **Always restart** both Django (`python backend/manage.py runserver`) and Vite (`npm --prefix client run dev`) after editing `.env`.

---

## E. Google Login Activation Checklist

- [ ] Google Cloud project created.
- [ ] Google Auth Platform configured.
- [ ] OAuth consent screen configured.
- [ ] Test users added if required (while Publishing Status is **Testing**).
- [ ] OAuth Client ID generated (**Web application**).
- [ ] Authorized JavaScript origins configured (`http://localhost:5173`, plus production domain).
- [ ] Redirect URIs configured if required (not required for GIS ID Token flow).
- [ ] `GOOGLE_CLIENT_ID` added to `.env` (and matching `VITE_GOOGLE_CLIENT_ID`).
- [ ] `GOOGLE_CLIENT_SECRET` added if required (optional for GIS ID Token flow).
- [ ] MySQL credentials configured (`DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`).
- [ ] Django database connectivity verified (`python backend/manage.py migrate` & `/api/health/database/`).
- [ ] Google Login tested on localhost (`http://localhost:5173/#login`).
- [ ] Google Login tested on production domain.
- [ ] Application JWT authentication verified (`Bearer` access token, refresh rotation, logout blacklist).

---

## F. Troubleshooting

- **Error 400: `redirect_uri_mismatch` / `origin_mismatch`:**
  Check that the exact browser URL (`http://localhost:5173` vs `http://127.0.0.1:5173`) appears under **Authorized JavaScript origins** with no trailing slash.
- **Error 403: `access_denied`:**
  The user clicked Cancel on Google's popup, OR the Google OAuth Consent Screen is in **Testing** mode and that email is not in **Audience → Test users**.
- **Invalid Google Client ID:**
  Ensure `GOOGLE_CLIENT_ID` in `.env` matches `VITE_GOOGLE_CLIENT_ID` and has no surrounding quotes or spaces, then restart Django & Vite.
- **OAuth consent screen not configured / App in testing mode / User not added as a test user:**
  Complete **Google Auth Platform → Branding & Audience**, add test Gmail accounts under **Test users**, or click **Publish App** when ready.
- **Invalid or expired Google ID token (`401 INVALID_GOOGLE_TOKEN`):**
  Google ID tokens expire quickly and are audience-bound. Confirm system clock sync and ensure `GOOGLE_CLIENT_ID` on Django matches the frontend Client ID.
- **CORS errors:**
  Confirm your frontend origin (`http://localhost:5173` or `https://your-domain.com`) is listed in `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS` in `.env`.
- **Django database connection errors:**
  Verify MySQL service is running, `database/schema.sql` has been imported, and `DB_USER`/`DB_PASSWORD`/`DB_HOST`/`DB_PORT` match your MySQL server.
- **JWT authentication failures (`401 Unauthorized`):**
  Ensure frontend sends `Authorization: Bearer <access_token>` and `credentials: 'include'`. If you rotated/invalidated the refresh cookie or ran `logout`, sign in again.

---

## Credentials I Need to Configure Manually

Configure the following values in `Blood_Bank_Management/.env` before running live Google Login and MySQL:

1. **`GOOGLE_CLIENT_ID`** *(Mandatory for Google Login)* — Obtain from Google Cloud Console → Google Auth Platform → Clients.
2. **`VITE_GOOGLE_CLIENT_ID`** *(Mandatory for Frontend Google Button)* — Same Client ID value as `GOOGLE_CLIENT_ID`.
3. **`DB_NAME`** *(Mandatory)* — MySQL database name (`Blood_Bank_Management_System` from `database/schema.sql`).
4. **`DB_USER`** *(Mandatory)* — MySQL username from your local MySQL / cloud provider.
5. **`DB_PASSWORD`** *(Mandatory)* — MySQL password from your local MySQL / cloud provider.
6. **`DB_HOST`** *(Mandatory)* — `localhost` (local) or your MySQL host endpoint.
7. **`DB_PORT`** *(Mandatory)* — `3306` (or your cloud MySQL port).
8. **`DJANGO_SECRET_KEY`** *(Mandatory in production; auto-fallback in local debug)* — Generate using `django.core.management.utils.get_random_secret_key()`.
9. **`GOOGLE_CLIENT_SECRET`** *(Optional)* — Only needed if you later add a server-side OAuth authorization-code flow.
