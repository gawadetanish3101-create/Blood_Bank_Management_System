"""Server-side verification of Google Identity Services ID tokens."""

from django.conf import settings
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token

VALID_GOOGLE_ISSUERS = {'accounts.google.com', 'https://accounts.google.com'}


class GoogleAuthConfigError(Exception):
    """Raised when GOOGLE_CLIENT_ID is missing or not configured."""


class GoogleTokenValidationError(Exception):
    """Raised when a supplied Google ID token fails signature or claim checks."""


def verify_google_id_token(raw_token: str) -> dict:
    """
    Verify a Google ID token using Google's official verification library.

    Validates token signature, issuer, audience (`GOOGLE_CLIENT_ID`),
    expiration, issued-at presence, stable `sub`, and `email_verified`.
    """
    client_id = (getattr(settings, 'GOOGLE_CLIENT_ID', '') or '').strip()
    if not client_id:
        raise GoogleAuthConfigError(
            'Google OAuth is not configured on the server. Set GOOGLE_CLIENT_ID in .env.'
        )

    if not raw_token or not isinstance(raw_token, str):
        raise GoogleTokenValidationError('A valid Google ID token is required.')

    try:
        payload = google_id_token.verify_oauth2_token(
            raw_token.strip(),
            google_requests.Request(),
            audience=client_id,
        )
    except Exception as exc:
        raise GoogleTokenValidationError('Invalid, expired, or tampered Google ID token.') from exc

    if not isinstance(payload, dict):
        raise GoogleTokenValidationError('Malformed Google token payload.')

    if payload.get('iss') not in VALID_GOOGLE_ISSUERS:
        raise GoogleTokenValidationError('Google ID token has an invalid issuer.')

    if payload.get('aud') != client_id:
        raise GoogleTokenValidationError('Google ID token audience mismatch.')

    if not payload.get('exp') or not payload.get('iat'):
        raise GoogleTokenValidationError('Google ID token is missing required timing claims.')

    sub = (payload.get('sub') or '').strip()
    email = (payload.get('email') or '').strip().lower()
    email_verified = payload.get('email_verified') is True

    if not sub:
        raise GoogleTokenValidationError('Google ID token is missing the subject identifier.')

    if not email or not email_verified:
        raise GoogleTokenValidationError('Google account email must be verified before signing in.')

    return {
        'sub': sub,
        'email': email,
        'email_verified': True,
        'name': (payload.get('name') or '').strip(),
        'given_name': (payload.get('given_name') or '').strip(),
        'family_name': (payload.get('family_name') or '').strip(),
        'picture': (payload.get('picture') or '').strip(),
        'locale': (payload.get('locale') or '').strip(),
    }
