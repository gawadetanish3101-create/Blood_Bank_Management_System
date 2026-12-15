"""Authentication views: Google OAuth 2.0, JWT Refresh, Verify, Logout, and Profile."""

from django.conf import settings
from django.db import IntegrityError, transaction
from django.middleware.csrf import get_token
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from rest_framework_simplejwt.serializers import TokenRefreshSerializer, TokenVerifySerializer
from rest_framework_simplejwt.tokens import RefreshToken

from .google_auth import GoogleAuthConfigError, GoogleTokenValidationError, verify_google_id_token
from .models import PortalUser
from .serializers import (
    GoogleLoginSerializer,
    LocalLoginSerializer,
    PortalUserSerializer,
    RegisterSerializer,
)
from .tokens import clear_refresh_cookie, issue_jwt_pair, set_refresh_cookie


def _auth_success_response(user: PortalUser, status_code: int = status.HTTP_200_OK) -> Response:
    access_token, refresh_token = issue_jwt_pair(user)
    response = Response(
        {
            'access': access_token,
            'token_type': 'Bearer',
            'expires_in': settings.JWT_ACCESS_MINUTES * 60,
            'user': PortalUserSerializer(user).data,
        },
        status=status_code,
    )
    set_refresh_cookie(response, refresh_token)
    return response


class AuthConfigView(APIView):
    """Public non-secret OAuth configuration endpoint (also ensures CSRF cookie)."""

    permission_classes = (AllowAny,)

    def get(self, request):
        get_token(request)
        client_id = settings.GOOGLE_CLIENT_ID
        return Response(
            {
                'google_enabled': bool(client_id),
                'google_client_id': client_id,
            }
        )


class GoogleAuthView(APIView):
    """Verify Google ID token, upsert safe Google user by `sub`, and issue JWT pair."""

    permission_classes = (AllowAny,)
    throttle_scope = 'auth'

    def post(self, request):
        serializer = GoogleLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            claims = verify_google_id_token(serializer.validated_data['token'])
        except GoogleAuthConfigError as exc:
            return Response({'error': str(exc), 'code': 'GOOGLE_NOT_CONFIGURED'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        except GoogleTokenValidationError as exc:
            return Response({'error': str(exc), 'code': 'INVALID_GOOGLE_TOKEN'}, status=status.HTTP_401_UNAUTHORIZED)

        sub = claims['sub']
        email = claims['email']

        # 1. Authenticate existing user strictly by immutable Google `sub`
        user = PortalUser.objects.filter(google_sub=sub).first()
        if user:
            if not user.is_active:
                return Response({'error': 'Account is disabled.', 'code': 'ACCOUNT_DISABLED'}, status=status.HTTP_403_FORBIDDEN)
            changed_fields = []
            if claims['picture'] and user.avatar_url != claims['picture']:
                user.avatar_url = claims['picture']
                changed_fields.append('avatar_url')
            if claims['name'] and not user.full_name:
                user.full_name = claims['name']
                changed_fields.append('full_name')
            if claims['locale'] and user.locale != claims['locale']:
                user.locale = claims['locale']
                changed_fields.append('locale')
            if not user.email_verified:
                user.email_verified = True
                changed_fields.append('email_verified')
            if changed_fields:
                user.save(update_fields=changed_fields)
            return _auth_success_response(user, status_code=status.HTTP_200_OK)

        # 2. Prevent silent account takeover / unlinked email collision
        existing_email_user = PortalUser.objects.filter(email__iexact=email).first()
        if existing_email_user:
            return Response(
                {
                    'error': (
                        'An account with this email already exists without a linked Google ID. '
                        'Sign in with your password first and link your Google account safely.'
                    ),
                    'code': 'ACCOUNT_LINK_REQUIRED',
                },
                status=status.HTTP_409_CONFLICT,
            )

        # 3. Create new verified Google user with least-privilege default role
        try:
            with transaction.atomic():
                user = PortalUser.objects.create_user(
                    email=email,
                    password=None,
                    full_name=claims['name'] or email.split('@')[0],
                    first_name=claims['given_name'][:150],
                    last_name=claims['family_name'][:150],
                    role=PortalUser.ROLE_DONOR,
                    google_sub=sub,
                    avatar_url=claims['picture'][:500],
                    locale=claims['locale'][:32],
                    email_verified=True,
                    auth_provider=PortalUser.AUTH_GOOGLE,
                )
        except IntegrityError:
            # Handle concurrent request creating the same Google account cleanly
            user = PortalUser.objects.filter(google_sub=sub).first()
            if user:
                return _auth_success_response(user, status_code=status.HTTP_200_OK)
            return Response(
                {'error': 'Unable to create account due to duplicate email or Google ID.', 'code': 'DUPLICATE_ACCOUNT'},
                status=status.HTTP_409_CONFLICT,
            )

        return _auth_success_response(user, status_code=status.HTTP_201_CREATED)


class GoogleLinkView(APIView):
    """Explicitly link Google `sub` for an already-authenticated matching-email user."""

    permission_classes = (IsAuthenticated,)
    throttle_scope = 'auth'

    def post(self, request):
        serializer = GoogleLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            claims = verify_google_id_token(serializer.validated_data['token'])
        except GoogleAuthConfigError as exc:
            return Response({'error': str(exc)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        except GoogleTokenValidationError as exc:
            return Response({'error': str(exc)}, status=status.HTTP_401_UNAUTHORIZED)

        if claims['email'].lower() != request.user.email.lower():
            return Response(
                {'error': 'Google email does not match your signed-in account email.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        sub = claims['sub']
        other = PortalUser.objects.filter(google_sub=sub).exclude(pk=request.user.pk).first()
        if other:
            return Response(
                {'error': 'This Google account is already linked to another user.'},
                status=status.HTTP_409_CONFLICT,
            )

        request.user.google_sub = sub
        request.user.avatar_url = claims['picture'][:500] or request.user.avatar_url
        request.user.email_verified = True
        request.user.save(update_fields=['google_sub', 'avatar_url', 'email_verified'])
        return Response({'user': PortalUserSerializer(request.user).data}, status=status.HTTP_200_OK)


class LocalLoginView(APIView):
    """Email + password sign-in endpoint issuing Simple JWT pair."""

    permission_classes = (AllowAny,)
    throttle_scope = 'auth'

    def post(self, request):
        serializer = LocalLoginSerializer(data=request.data, context={'request': request})
        if not serializer.is_valid():
            errors = serializer.errors
            if 'role' in errors:
                return Response({'error': errors['role'][0]}, status=status.HTTP_403_FORBIDDEN)
            return Response({'error': 'Invalid email or password.'}, status=status.HTTP_401_UNAUTHORIZED)
        return _auth_success_response(serializer.validated_data['user'], status_code=status.HTTP_200_OK)


class RegisterView(APIView):
    """Local account signup (enforces Donor default role)."""

    permission_classes = (AllowAny,)
    throttle_scope = 'auth'

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        if not serializer.is_valid():
            status_code = status.HTTP_409_CONFLICT if 'email' in serializer.errors else status.HTTP_400_BAD_REQUEST
            first_msg = next(iter(serializer.errors.values()))[0]
            return Response({'error': str(first_msg), 'errors': serializer.errors}, status=status_code)
        user = serializer.save()
        return _auth_success_response(user, status_code=status.HTTP_201_CREATED)


class CookieTokenRefreshView(APIView):
    """Rotate refresh token from HttpOnly cookie (or JSON payload) and issue new access token."""

    permission_classes = (AllowAny,)
    throttle_scope = 'auth'

    def post(self, request):
        raw_refresh = request.data.get('refresh') or request.COOKIES.get(settings.JWT_REFRESH_COOKIE_NAME)
        if not raw_refresh:
            return Response({'error': 'Refresh token not found.'}, status=status.HTTP_401_UNAUTHORIZED)

        serializer = TokenRefreshSerializer(data={'refresh': raw_refresh})
        try:
            serializer.is_valid(raise_exception=True)
        except (TokenError, InvalidToken) as exc:
            res = Response({'error': 'Invalid or expired refresh token.'}, status=status.HTTP_401_UNAUTHORIZED)
            clear_refresh_cookie(res)
            return res

        data = serializer.validated_data
        new_refresh = data.get('refresh')
        payload = {
            'access': data['access'],
            'token_type': 'Bearer',
            'expires_in': settings.JWT_ACCESS_MINUTES * 60,
        }
        response = Response(payload, status=status.HTTP_200_OK)
        if new_refresh:
            set_refresh_cookie(response, new_refresh)
        return response


class TokenVerifyAPIView(APIView):
    """Verify an application JWT access token."""

    permission_classes = (AllowAny,)
    throttle_scope = 'auth'

    def post(self, request):
        serializer = TokenVerifySerializer(data=request.data)
        try:
            serializer.is_valid(raise_exception=True)
        except (TokenError, InvalidToken):
            return Response({'valid': False, 'error': 'Invalid or expired token.'}, status=status.HTTP_401_UNAUTHORIZED)
        return Response({'valid': True}, status=status.HTTP_200_OK)


class LogoutView(APIView):
    """Blacklist active refresh token and clear the HttpOnly cookie."""

    permission_classes = (IsAuthenticated,)

    def post(self, request):
        raw_refresh = request.data.get('refresh') or request.COOKIES.get(settings.JWT_REFRESH_COOKIE_NAME)
        if not raw_refresh:
            response = Response({'error': 'Refresh token is required to log out cleanly.'}, status=status.HTTP_400_BAD_REQUEST)
            clear_refresh_cookie(response)
            return response

        try:
            token = RefreshToken(raw_refresh)
            token.blacklist()
        except TokenError:
            response = Response({'error': 'Invalid or already invalidated refresh token.'}, status=status.HTTP_400_BAD_REQUEST)
            clear_refresh_cookie(response)
            return response

        response = Response({'detail': 'Successfully logged out.'}, status=status.HTTP_200_OK)
        clear_refresh_cookie(response)
        return response


class MeView(APIView):
    """Return authenticated user profile."""

    permission_classes = (IsAuthenticated,)

    def get(self, request):
        return Response({'user': PortalUserSerializer(request.user).data}, status=status.HTTP_200_OK)
