"""User account model supporting Google Identity Services ('sub') and Portal Roles."""

from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models


class PortalUserManager(BaseUserManager):
    """Custom manager using normalized email as primary login identifier."""

    use_in_migrations = True

    def _create_user(self, email, password, **extra_fields):
        if not email:
            raise ValueError('An email address must be provided.')
        email = self.normalize_email(email).lower()
        username = extra_fields.pop('username', None) or email
        user = self.model(email=email, username=username, **extra_fields)
        if password:
            user.set_password(password)
        else:
            user.set_unusable_password()
        user.save(using=self._db)
        return user

    def create_user(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', False)
        extra_fields.setdefault('is_superuser', False)
        extra_fields.setdefault('role', PortalUser.ROLE_DONOR)
        return self._create_user(email, password, **extra_fields)

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('role', PortalUser.ROLE_ADMIN)
        extra_fields.setdefault('email_verified', True)
        if not extra_fields.get('is_staff') or not extra_fields.get('is_superuser'):
            raise ValueError('Superuser must have is_staff=True and is_superuser=True.')
        return self._create_user(email, password, **extra_fields)


class PortalUser(AbstractUser):
    ROLE_ADMIN = 'Admin'
    ROLE_DOCTOR = 'Doctor'
    ROLE_STAFF = 'Staff'
    ROLE_DONOR = 'Donor'

    ROLE_CHOICES = (
        (ROLE_ADMIN, 'Admin'),
        (ROLE_DOCTOR, 'Doctor'),
        (ROLE_STAFF, 'Staff'),
        (ROLE_DONOR, 'Donor'),
    )

    AUTH_LOCAL = 'local'
    AUTH_GOOGLE = 'google'
    AUTH_PROVIDERS = (
        (AUTH_LOCAL, 'Local Password'),
        (AUTH_GOOGLE, 'Google OAuth 2.0'),
    )

    email = models.EmailField(unique=True)
    full_name = models.CharField(max_length=150, blank=True)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default=ROLE_DONOR)
    google_sub = models.CharField(max_length=255, unique=True, null=True, blank=True)
    avatar_url = models.URLField(max_length=500, blank=True)
    locale = models.CharField(max_length=32, blank=True)
    email_verified = models.BooleanField(default=False)
    auth_provider = models.CharField(max_length=20, choices=AUTH_PROVIDERS, default=AUTH_LOCAL)
    updated_at = models.DateTimeField(auto_now=True)

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = []

    objects = PortalUserManager()

    class Meta:
        db_table = 'portal_user'
        ordering = ['id']

    @property
    def display_name(self):
        return self.full_name or self.get_full_name() or self.email.split('@')[0]

    def __str__(self):
        return f'{self.email} ({self.role})'
