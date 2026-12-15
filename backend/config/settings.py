"""Django settings for LifeLine Hub Blood Bank Management System."""

import os
import sys
import tempfile
from datetime import timedelta
from pathlib import Path

import certifi
from django.core.exceptions import ImproperlyConfigured
from django.core.management.utils import get_random_secret_key
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
ROOT_DIR = BASE_DIR.parent

# Load project root .env first, then optional backend/.env without overriding OS env vars
load_dotenv(ROOT_DIR / '.env', override=False)
load_dotenv(BASE_DIR / '.env', override=False)

TESTING = len(sys.argv) > 1 and sys.argv[1] == 'test'


def _env_bool(name: str, default: bool = False) -> bool:
    raw = os.getenv(name)
    if raw is None:
        return default
    return raw.strip().lower() in {'1', 'true', 'yes', 'on'}


def _env_list(name: str, default: str = '') -> list[str]:
    raw = os.getenv(name, default)
    return [item.strip() for item in raw.split(',') if item.strip()]


DEBUG = _env_bool('DJANGO_DEBUG', default=False)

_raw_secret = (os.getenv('DJANGO_SECRET_KEY') or '').strip()
if not _raw_secret or _raw_secret.startswith('CHANGE_ME'):
    if DEBUG or TESTING:
        # Ephemeral key for local dev/test until user fills DJANGO_SECRET_KEY in .env
        SECRET_KEY = get_random_secret_key()
    else:
        raise ImproperlyConfigured(
            'DJANGO_SECRET_KEY must be set to a secure random value in .env when DJANGO_DEBUG=False.'
        )
else:
    SECRET_KEY = _raw_secret

ALLOWED_HOSTS = _env_list('DJANGO_ALLOWED_HOSTS', 'localhost,127.0.0.1')
RENDER_EXTERNAL_HOSTNAME = (os.getenv('RENDER_EXTERNAL_HOSTNAME') or '').strip()
if RENDER_EXTERNAL_HOSTNAME and RENDER_EXTERNAL_HOSTNAME not in ALLOWED_HOSTS:
    ALLOWED_HOSTS.append(RENDER_EXTERNAL_HOSTNAME)
if TESTING and 'testserver' not in ALLOWED_HOSTS:
    ALLOWED_HOSTS.append('testserver')

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'corsheaders',
    'rest_framework',
    'rest_framework_simplejwt',
    'rest_framework_simplejwt.token_blacklist',
    'accounts',
    'bloodbank',
]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'config.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'config.wsgi.application'

# Database configuration (MySQL via official django.db.backends.mysql)
DB_ENGINE = os.getenv('DB_ENGINE', 'django.db.backends.mysql')
DB_NAME = os.getenv('DB_NAME', 'Blood_Bank_Management_System')
DB_USER = os.getenv('DB_USER', 'root')
DB_PASSWORD = os.getenv('DB_PASSWORD', '')
DB_HOST = os.getenv('DB_HOST', 'localhost')
DB_PORT = os.getenv('DB_PORT', '3306')
DB_CONN_MAX_AGE = int(os.getenv('DB_CONN_MAX_AGE', '60'))

if TESTING and os.getenv('DJANGO_TEST_DB_ENGINE', 'sqlite3').lower() == 'sqlite3':
    DATABASES = {
        'default': {
            'ENGINE': 'django.db.backends.sqlite3',
            'NAME': ':memory:',
        }
    }
elif DB_ENGINE == 'django.db.backends.sqlite3':
    DATABASES = {
        'default': {
            'ENGINE': 'django.db.backends.sqlite3',
            'NAME': os.getenv('SQLITE_DB_PATH', str(BASE_DIR / 'db.sqlite3')),
        }
    }
else:
    mysql_options = {
        'charset': 'utf8mb4',
        'connect_timeout': 10,
    }
    _ssl_ca_pem = (os.getenv('DB_SSL_CA_PEM') or '').strip()
    _ssl_ca_path = (os.getenv('DB_SSL_CA') or '').strip()
    if _ssl_ca_pem:
        _pem_file = Path(tempfile.gettempdir()) / 'lifeline_mysql_ca.pem'
        _pem_file.write_text(_ssl_ca_pem.replace('\\n', '\n'), encoding='utf-8')
        mysql_options['ssl'] = {'ca': str(_pem_file)}
    elif _ssl_ca_path:
        mysql_options['ssl'] = {'ca': _ssl_ca_path}
    elif _env_bool('DB_SSL', default=False):
        mysql_options['ssl'] = {'ca': certifi.where()} if _env_bool('DB_SSL_VERIFY', default=True) else {'check_hostname': False}
    DATABASES = {
        'default': {
            'ENGINE': DB_ENGINE,
            'NAME': DB_NAME,
            'USER': DB_USER,
            'PASSWORD': '' if DB_PASSWORD.startswith('CHANGE_ME') else DB_PASSWORD,
            'HOST': DB_HOST,
            'PORT': DB_PORT,
            'CONN_MAX_AGE': DB_CONN_MAX_AGE,
            'CONN_HEALTH_CHECKS': True,
            'OPTIONS': mysql_options if DB_ENGINE == 'django.db.backends.mysql' else {},
        }
    }

AUTH_USER_MODEL = 'accounts.PortalUser'

AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator', 'OPTIONS': {'min_length': 8}},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'Asia/Kolkata'
USE_I18N = True
USE_TZ = True

STATIC_URL = '/static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'
CLIENT_DIST_DIR = ROOT_DIR / 'client' / 'dist'
if CLIENT_DIST_DIR.exists():
    WHITENOISE_ROOT = CLIENT_DIST_DIR
DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# Google OAuth 2.0 Settings (Client ID comes strictly from .env)
_raw_google_client_id = (os.getenv('GOOGLE_CLIENT_ID') or '').strip()
GOOGLE_CLIENT_ID = '' if _raw_google_client_id.startswith('CHANGE_ME') else _raw_google_client_id

# DRF & Simple JWT Configuration
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ),
    'DEFAULT_PERMISSION_CLASSES': (
        'rest_framework.permissions.IsAuthenticated',
    ),
    'DEFAULT_THROTTLE_CLASSES': (
        'rest_framework.throttling.AnonRateThrottle',
        'rest_framework.throttling.UserRateThrottle',
        'rest_framework.throttling.ScopedRateThrottle',
    ),
    'DEFAULT_THROTTLE_RATES': {
        'anon': '1000/minute' if TESTING else '120/minute',
        'user': '2000/minute' if TESTING else '300/minute',
        'auth': '1000/minute' if TESTING else '20/minute',
    },
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 50,
}

JWT_ACCESS_MINUTES = int(os.getenv('JWT_ACCESS_TOKEN_LIFETIME_MINUTES', '15'))
JWT_REFRESH_DAYS = int(os.getenv('JWT_REFRESH_TOKEN_LIFETIME_DAYS', '7'))

SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=JWT_ACCESS_MINUTES),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=JWT_REFRESH_DAYS),
    'ROTATE_REFRESH_TOKENS': True,
    'BLACKLIST_AFTER_ROTATION': True,
    'UPDATE_LAST_LOGIN': True,
    'ALGORITHM': 'HS256',
    'SIGNING_KEY': SECRET_KEY,
    'AUTH_HEADER_TYPES': ('Bearer',),
    'USER_ID_FIELD': 'id',
    'USER_ID_CLAIM': 'user_id',
}

# Refresh Token HttpOnly Cookie Settings
JWT_REFRESH_COOKIE_NAME = os.getenv('JWT_REFRESH_COOKIE_NAME', 'lifeline_refresh_token')
JWT_REFRESH_COOKIE_SAMESITE = os.getenv('JWT_REFRESH_COOKIE_SAMESITE', 'Lax')
JWT_REFRESH_COOKIE_SECURE = _env_bool('JWT_REFRESH_COOKIE_SECURE', default=(not DEBUG))
JWT_REFRESH_COOKIE_PATH = '/api/'

# CORS & CSRF Settings
FRONTEND_URL = (
    f'https://{RENDER_EXTERNAL_HOSTNAME}'
    if RENDER_EXTERNAL_HOSTNAME and not os.getenv('FRONTEND_URL')
    else os.getenv('FRONTEND_URL', 'http://localhost:5173').strip()
)
CORS_ALLOWED_ORIGINS = _env_list(
    'CORS_ALLOWED_ORIGINS',
    'http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000',
)
if RENDER_EXTERNAL_HOSTNAME:
    _render_origin = f'https://{RENDER_EXTERNAL_HOSTNAME}'
    if _render_origin not in CORS_ALLOWED_ORIGINS:
        CORS_ALLOWED_ORIGINS.append(_render_origin)
CORS_ALLOW_CREDENTIALS = True

CSRF_TRUSTED_ORIGINS = _env_list(
    'CSRF_TRUSTED_ORIGINS',
    ','.join(CORS_ALLOWED_ORIGINS),
)
if RENDER_EXTERNAL_HOSTNAME:
    _render_origin = f'https://{RENDER_EXTERNAL_HOSTNAME}'
    if _render_origin not in CSRF_TRUSTED_ORIGINS:
        CSRF_TRUSTED_ORIGINS.append(_render_origin)
CSRF_COOKIE_SAMESITE = JWT_REFRESH_COOKIE_SAMESITE
CSRF_COOKIE_SECURE = not DEBUG and not TESTING
SESSION_COOKIE_SECURE = not DEBUG and not TESTING

# Production HTTP Security Headers
SECURE_CONTENT_TYPE_NOSNIFF = True
X_FRAME_OPTIONS = 'DENY'
REFERRER_POLICY = 'strict-origin-when-cross-origin'
# Required for Google Identity Services popup (`accounts.google.com/gsi/transform`) to post credential back
SECURE_CROSS_ORIGIN_OPENER_POLICY = 'same-origin-allow-popups'
if not DEBUG and not TESTING:
    SECURE_SSL_REDIRECT = _env_bool('DJANGO_SECURE_SSL_REDIRECT', default=True)
    SECURE_HSTS_SECONDS = int(os.getenv('DJANGO_SECURE_HSTS_SECONDS', '31536000'))
    SECURE_HSTS_INCLUDE_SUBDOMAINS = True
    SECURE_HSTS_PRELOAD = True
    SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
