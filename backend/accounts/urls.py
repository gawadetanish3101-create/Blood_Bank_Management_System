from django.urls import path

from .views import (
    AuthConfigView,
    CookieTokenRefreshView,
    GoogleAuthView,
    GoogleLinkView,
    LocalLoginView,
    LogoutView,
    MeView,
    RegisterView,
    TokenVerifyAPIView,
)

urlpatterns = [
    path('auth/config/', AuthConfigView.as_view(), name='auth-config'),
    path('auth/google/', GoogleAuthView.as_view(), name='auth-google'),
    path('auth/google/link/', GoogleLinkView.as_view(), name='auth-google-link'),
    path('auth/login/', LocalLoginView.as_view(), name='auth-login'),
    path('auth/register/', RegisterView.as_view(), name='auth-register'),
    path('auth/token/refresh/', CookieTokenRefreshView.as_view(), name='auth-token-refresh'),
    path('auth/token/verify/', TokenVerifyAPIView.as_view(), name='auth-token-verify'),
    path('auth/logout/', LogoutView.as_view(), name='auth-logout'),
    path('auth/me/', MeView.as_view(), name='auth-me'),
]
