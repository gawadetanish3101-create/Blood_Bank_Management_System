"""JWT issuance and HttpOnly refresh cookie helpers."""

from django.conf import settings
from rest_framework_simplejwt.tokens import RefreshToken


def issue_jwt_pair(user) -> tuple[str, str]:
    """Generate Simple JWT (access, refresh) pair for an authenticated user."""
    refresh = RefreshToken.for_user(user)
    refresh['role'] = user.role
    refresh['email'] = user.email
    refresh['name'] = user.display_name
    return str(refresh.access_token), str(refresh)


def set_refresh_cookie(response, refresh_token: str) -> None:
    """Attach refresh token in an HttpOnly, SameSite, Secure-in-prod cookie."""
    response.set_cookie(
        key=settings.JWT_REFRESH_COOKIE_NAME,
        value=refresh_token,
        max_age=settings.JWT_REFRESH_DAYS * 24 * 60 * 60,
        httponly=True,
        secure=settings.JWT_REFRESH_COOKIE_SECURE,
        samesite=settings.JWT_REFRESH_COOKIE_SAMESITE,
        path=settings.JWT_REFRESH_COOKIE_PATH,
    )


def clear_refresh_cookie(response) -> None:
    """Delete the HttpOnly refresh token cookie on logout."""
    response.delete_cookie(
        key=settings.JWT_REFRESH_COOKIE_NAME,
        path=settings.JWT_REFRESH_COOKIE_PATH,
        samesite=settings.JWT_REFRESH_COOKIE_SAMESITE,
    )
