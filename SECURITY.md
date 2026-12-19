# Security Policy

## Implemented Safeguards

**LifeLine Hub** enforces layered authentication and authorization controls:

- **Google OAuth 2.0 Verification:** Server-side Google ID token validation (`backend/accounts/google_auth.py`) checking signature, issuer, audience (`GOOGLE_CLIENT_ID`), expiration, and immutable `sub` binding to prevent email takeover.
- **Dual JWT Session Model:** Short-lived Access Tokens remain in client memory (RAM) rather than `localStorage`, while Refresh Tokens rotate inside `HttpOnly`, `Secure`, `SameSite=None` cookies.
- **Role-Based & Anti-IDOR Isolation:** `backend/bloodbank/permissions.py` enforces object-level and hospital/donor-scoped filtering across Admin, Staff, Doctor, and Donor roles.
- **Rate Limiting & Password Hashing:** DRF auth throttling and PBKDF2 password hashing.

## Reporting a Vulnerability

If you discover a security issue, please do **not** open a public issue with exploit details. Contact the repository maintainers privately so the issue can be investigated and patched promptly.
