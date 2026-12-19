# Contributing to LifeLine Hub

Thank you for helping improve **LifeLine Hub**!

## Development Workflow

1. Create a feature branch from `main`:
   ```bash
   git checkout -b feat/your-feature-name
   ```
2. Keep changes focused and preserve existing SQL constraints in `database/schema.sql`.
3. Never commit `.env` files, database credentials, or local submission artifacts.

## Verification Checklist Before Pushing

- **Backend tests (Django):**
  ```bash
  cd backend
  python manage.py test
  ```
- **Frontend production build (Vite + React):**
  ```bash
  cd client
  npm run build
  ```

## Commit Style

Use short, imperative commit messages (e.g., `Add donor search filter`, `Fix refresh cookie SameSite config`).
