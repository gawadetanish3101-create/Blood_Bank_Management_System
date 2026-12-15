"""Automated tests for Google OAuth verification, Simple JWT, and account security."""

from datetime import timedelta
from unittest.mock import patch

from django.conf import settings
from django.db import IntegrityError
from django.test import override_settings
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient, APITestCase
from rest_framework_simplejwt.tokens import AccessToken, RefreshToken

from .models import PortalUser

TEST_GOOGLE_CLIENT_ID = 'test-google-client-id.apps.googleusercontent.com'


def _valid_google_claims(**overrides):
    base = {
        'iss': 'https://accounts.google.com',
        'aud': TEST_GOOGLE_CLIENT_ID,
        'sub': 'google-sub-1234567890',
        'email': 'donor.one@example.com',
        'email_verified': True,
        'name': 'Aarav Kulkarni',
        'given_name': 'Aarav',
        'family_name': 'Kulkarni',
        'picture': 'https://lh3.googleusercontent.com/a/avatar',
        'locale': 'en',
        'iat': 1730000000,
        'exp': 1999999999,
    }
    base.update(overrides)
    return base


@override_settings(GOOGLE_CLIENT_ID=TEST_GOOGLE_CLIENT_ID)
class GoogleOAuthAndJWTTests(APITestCase):
    def test_valid_google_token_creates_new_user_and_sets_httponly_cookie(self):
        with patch('accounts.google_auth.google_id_token.verify_oauth2_token', return_value=_valid_google_claims()):
            res = self.client.post('/api/auth/google/', {'id_token': 'fake-valid-token'}, format='json')

        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertIn('access', res.data)
        self.assertNotIn('refresh', res.data)  # refresh token kept out of JS payload; sent via HttpOnly cookie
        self.assertEqual(res.data['user']['email'], 'donor.one@example.com')
        self.assertEqual(res.data['user']['role'], PortalUser.ROLE_DONOR)
        self.assertEqual(res.data['user']['auth_provider'], PortalUser.AUTH_GOOGLE)

        cookie = res.cookies.get(settings.JWT_REFRESH_COOKIE_NAME)
        self.assertIsNotNone(cookie)
        self.assertTrue(cookie['httponly'])

        user = PortalUser.objects.get(google_sub='google-sub-1234567890')
        self.assertFalse(user.has_usable_password())

    def test_existing_google_user_authenticates_without_duplication(self):
        PortalUser.objects.create_user(
            email='donor.one@example.com',
            full_name='Aarav Kulkarni',
            google_sub='google-sub-1234567890',
            auth_provider=PortalUser.AUTH_GOOGLE,
            email_verified=True,
            role=PortalUser.ROLE_DONOR,
        )
        with patch('accounts.google_auth.google_id_token.verify_oauth2_token', return_value=_valid_google_claims()):
            res = self.client.post('/api/auth/google/', {'id_token': 'valid-token'}, format='json')

        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(PortalUser.objects.filter(google_sub='google-sub-1234567890').count(), 1)

    def test_invalid_or_expired_google_token_rejected(self):
        with patch(
            'accounts.google_auth.google_id_token.verify_oauth2_token',
            side_effect=ValueError('Token expired'),
        ):
            res = self.client.post('/api/auth/google/', {'id_token': 'expired-token'}, format='json')
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(res.data['code'], 'INVALID_GOOGLE_TOKEN')

    def test_wrong_audience_rejected(self):
        bad_claims = _valid_google_claims(aud='different-client-id.apps.googleusercontent.com')
        with patch('accounts.google_auth.google_id_token.verify_oauth2_token', return_value=bad_claims):
            res = self.client.post('/api/auth/google/', {'id_token': 'wrong-aud'}, format='json')
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_wrong_issuer_rejected(self):
        bad_claims = _valid_google_claims(iss='https://evil.example.com')
        with patch('accounts.google_auth.google_id_token.verify_oauth2_token', return_value=bad_claims):
            res = self.client.post('/api/auth/google/', {'id_token': 'wrong-iss'}, format='json')
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_unverified_email_rejected(self):
        bad_claims = _valid_google_claims(email_verified=False)
        with patch('accounts.google_auth.google_id_token.verify_oauth2_token', return_value=bad_claims):
            res = self.client.post('/api/auth/google/', {'id_token': 'unverified'}, format='json')
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_existing_password_email_not_auto_linked_without_proof(self):
        PortalUser.objects.create_user(
            email='donor.one@example.com',
            password='StrongPassword123',
            full_name='Existing User',
            role=PortalUser.ROLE_DONOR,
        )
        with patch('accounts.google_auth.google_id_token.verify_oauth2_token', return_value=_valid_google_claims()):
            res = self.client.post('/api/auth/google/', {'id_token': 'valid-token'}, format='json')

        self.assertEqual(res.status_code, status.HTTP_409_CONFLICT)
        self.assertEqual(res.data['code'], 'ACCOUNT_LINK_REQUIRED')
        user = PortalUser.objects.get(email='donor.one@example.com')
        self.assertIsNone(user.google_sub)

    def test_duplicate_google_sub_blocked_at_db_level(self):
        PortalUser.objects.create_user(email='first@example.com', google_sub='dup-sub-99')
        with self.assertRaises(IntegrityError):
            PortalUser.objects.create_user(email='second@example.com', google_sub='dup-sub-99')

    def test_jwt_access_me_refresh_rotation_verify_and_logout_blacklist(self):
        with patch('accounts.google_auth.google_id_token.verify_oauth2_token', return_value=_valid_google_claims()):
            login_res = self.client.post('/api/auth/google/', {'id_token': 'valid-token'}, format='json')

        access_token = login_res.data['access']
        first_refresh = login_res.cookies[settings.JWT_REFRESH_COOKIE_NAME].value

        # Protected /api/auth/me/ without token -> 401
        unauth_res = self.client.get('/api/auth/me/')
        self.assertEqual(unauth_res.status_code, status.HTTP_401_UNAUTHORIZED)

        # Protected /api/auth/me/ with valid Bearer JWT -> 200
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token}')
        me_res = self.client.get('/api/auth/me/')
        self.assertEqual(me_res.status_code, status.HTTP_200_OK)
        self.assertEqual(me_res.data['user']['email'], 'donor.one@example.com')

        # Verify valid token
        verify_res = self.client.post('/api/auth/token/verify/', {'token': access_token}, format='json')
        self.assertEqual(verify_res.status_code, status.HTTP_200_OK)
        self.assertTrue(verify_res.data['valid'])

        # Rotate refresh token using cookie
        refresh_res = self.client.post('/api/auth/token/refresh/', {}, format='json')
        self.assertEqual(refresh_res.status_code, status.HTTP_200_OK)
        new_access = refresh_res.data['access']
        second_refresh = refresh_res.cookies[settings.JWT_REFRESH_COOKIE_NAME].value
        self.assertNotEqual(first_refresh, second_refresh)

        # Old rotated refresh token replayed from another client must fail (blacklisted)
        replay_client = APIClient()
        old_retry = replay_client.post('/api/auth/token/refresh/', {'refresh': first_refresh}, format='json')
        self.assertEqual(old_retry.status_code, status.HTTP_401_UNAUTHORIZED)

        # Logout invalidates active refresh token stored in HttpOnly cookie
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {new_access}')
        logout_res = self.client.post('/api/auth/logout/', {}, format='json')
        self.assertEqual(logout_res.status_code, status.HTTP_200_OK)

        # Refresh after logout must fail
        after_logout = replay_client.post('/api/auth/token/refresh/', {'refresh': second_refresh}, format='json')
        self.assertEqual(after_logout.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_expired_access_token_rejected(self):
        user = PortalUser.objects.create_user(email='exp@example.com', password='Password123')
        token = AccessToken.for_user(user)
        token.set_exp(from_time=timezone.now() - timedelta(hours=1), lifetime=timedelta(minutes=5))
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {str(token)}')
        res = self.client.get('/api/auth/me/')
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_register_prevents_role_escalation_mass_assignment(self):
        res = self.client.post(
            '/api/auth/register/',
            {
                'full_name': 'Normal User',
                'email': 'normal@example.com',
                'password': 'StrongPassword123',
                'role': 'Admin',
                'is_superuser': True,
                'is_staff': True,
            },
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        user = PortalUser.objects.get(email='normal@example.com')
        self.assertEqual(user.role, PortalUser.ROLE_DONOR)
        self.assertFalse(user.is_superuser)
        self.assertFalse(user.is_staff)
