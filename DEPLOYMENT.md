# Production Deployment Guide (`DEPLOYMENT.md`)

---

## 1. Backend Deployment Checklist (Django + DRF)

1. Install Python dependencies from `backend/requirements.txt`:
   ```bash
   pip install -r backend/requirements.txt gunicorn
   ```
2. Set production environment variables on your server / host (never commit `.env`):
   ```dotenv
   DJANGO_DEBUG=False
   DJANGO_SECRET_KEY=<strong-random-64-char-secret>
   DJANGO_ALLOWED_HOSTS=api.your-domain.com
   DB_ENGINE=django.db.backends.mysql
   DB_NAME=Blood_Bank_Management_System
   DB_USER=<prod-db-user>
   DB_PASSWORD=<prod-db-password>
   DB_HOST=<prod-mysql-host>
   DB_PORT=3306
   GOOGLE_CLIENT_ID=<prod-web-oauth-client-id>
   JWT_ACCESS_TOKEN_LIFETIME_MINUTES=15
   JWT_REFRESH_TOKEN_LIFETIME_DAYS=7
   JWT_REFRESH_COOKIE_SECURE=True
   JWT_REFRESH_COOKIE_SAMESITE=None
   CORS_ALLOWED_ORIGINS=https://your-domain.com
   CSRF_TRUSTED_ORIGINS=https://your-domain.com
   FRONTEND_URL=https://your-domain.com
   DJANGO_SECURE_SSL_REDIRECT=True
   ```
   *(Use `JWT_REFRESH_COOKIE_SAMESITE=None` only when frontend and backend are on different domains over HTTPS; if hosted under the same domain/proxy, keep `Lax`.)*
3. Import `database/schema.sql` into your production MySQL database, then run Django auth migrations:
   ```bash
   python backend/manage.py migrate
   ```
4. Serve Django behind HTTPS reverse proxy (Nginx / Render / Railway / Cloud Run):
   ```bash
   gunicorn config.wsgi:application --chdir backend --bind 0.0.0.0:8000
   ```

---

## 2. Frontend Deployment (React + Vite)

1. Set build-time environment variables:
   - `VITE_API_URL=https://api.your-domain.com/api`
   - `VITE_GOOGLE_CLIENT_ID=<prod-web-oauth-client-id>`
2. Build production static bundle:
   ```bash
   npm --prefix client install
   npm --prefix client run build
   ```
3. Serve `client/dist/` over HTTPS (Vercel, Netlify, or Nginx).

---

## 3. Google OAuth Production Setup

In **Google Cloud Console → Google Auth Platform → Clients → Web Client**:
- Add `https://your-domain.com` under **Authorized JavaScript origins**.
- Publish your OAuth Consent Screen from **Testing** to **In production** so all verified Google accounts can sign in.
