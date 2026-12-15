# Production Deployment Guide (`DEPLOYMENT.md`)

LifeLine Hub is configured as a **unified single-service full-stack deployment** on **Render** (serving both the built React frontend via WhiteNoise and the Django REST API via Gunicorn on the same HTTPS origin) backed by **Cloud MySQL**.

Hosting React and Django on the same Render domain prevents cross-site cookie blocking so the `HttpOnly` JWT refresh cookie (`SameSite=Lax`, `Secure=True`) works reliably across all browsers.

---

## 1. Cloud MySQL Database Setup (e.g., Aiven Free MySQL)

1. Create a MySQL 8 database service (such as Aiven Free MySQL or Railway MySQL).
2. Import `database/schema.sql` using MySQL client / CLI:
   ```bash
   mysql -h <DB_HOST> -P <DB_PORT> -u <DB_USER> -p --ssl-mode=REQUIRED < database/schema.sql
   ```
3. Copy your connection parameters (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME=Blood_Bank_Management_System`).

---

## 2. Deploy Full Stack to Render

Repository includes `render.yaml` and `scripts/render-build.sh`.

1. Sign in to https://render.com with your GitHub account.
2. Click **New → Blueprint** (or **New → Web Service** connected to `Blood_Bank_Management_System`):
   - **Build Command:** `bash scripts/render-build.sh`
   - **Start Command:** `python backend/manage.py migrate && gunicorn config.wsgi:application --chdir backend --bind 0.0.0.0:$PORT --workers 2 --timeout 120`
3. Set these Environment Variables on Render:
   ```dotenv
   PYTHON_VERSION=3.12.8
   NODE_VERSION=20.18.0
   DJANGO_DEBUG=False
   DJANGO_SECRET_KEY=<generate-strong-64-char-secret>
   DB_ENGINE=django.db.backends.mysql
   DB_NAME=Blood_Bank_Management_System
   DB_USER=<cloud-mysql-user>
   DB_PASSWORD=<cloud-mysql-password>
   DB_HOST=<cloud-mysql-host>
   DB_PORT=<cloud-mysql-port>
   DB_SSL=True
   DB_SSL_VERIFY=False
   GOOGLE_CLIENT_ID=<your-web-oauth-client-id>
   VITE_GOOGLE_CLIENT_ID=<your-web-oauth-client-id>
   VITE_API_URL=/api
   JWT_ACCESS_TOKEN_LIFETIME_MINUTES=15
   JWT_REFRESH_TOKEN_LIFETIME_DAYS=7
   JWT_REFRESH_COOKIE_SAMESITE=Lax
   JWT_REFRESH_COOKIE_SECURE=True
   ```
   *(If your cloud MySQL provides a custom CA certificate, optionally set `DB_SSL_VERIFY=True` and paste the certificate text into `DB_SSL_CA_PEM` or set `DB_SSL_CA`.)*

---

## 3. Update Google Cloud Console for Production

In **Google Cloud Console → Google Auth Platform → Clients → Web Client**:
1. Add your live Render URL (`https://<your-service>.onrender.com`, no trailing `/`) under **Authorized JavaScript origins** and click **Save**.
2. Publish your OAuth Consent Screen (under **Audience**) if external users beyond your test list will sign in.

---

## 4. Verify Production Deployment

- Health check: `GET https://<your-service>.onrender.com/api/health/` → `200 OK`
- Open `https://<your-service>.onrender.com/#login` and test **Sign in with Google**.
- Confirm `GET /api/health/database/` returns `{"ok": true, "database_reachable": true, "backend": "mysql"}` when signed in.
