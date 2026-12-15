"""Serializers for Google OAuth, JWT auth, and user profiles."""

from django.contrib.auth import authenticate
from rest_framework import serializers

from .models import PortalUser


class PortalUserSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source='display_name', read_only=True)

    class Meta:
        model = PortalUser
        fields = (
            'id',
            'email',
            'name',
            'full_name',
            'role',
            'avatar_url',
            'locale',
            'email_verified',
            'auth_provider',
        )
        read_only_fields = fields


class GoogleLoginSerializer(serializers.Serializer):
    id_token = serializers.CharField(required=False, allow_blank=False, trim_whitespace=True)
    credential = serializers.CharField(required=False, allow_blank=False, trim_whitespace=True)

    def validate(self, attrs):
        token = attrs.get('id_token') or attrs.get('credential')
        if not token:
            raise serializers.ValidationError({'id_token': 'Google ID token (`id_token` or `credential`) is required.'})
        attrs['token'] = token
        return attrs


class LocalLoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)
    role = serializers.ChoiceField(choices=PortalUser.ROLE_CHOICES, required=False)

    def validate(self, attrs):
        email = attrs['email'].strip().lower()
        user = authenticate(request=self.context.get('request'), username=email, password=attrs['password'])
        if not user:
            raise serializers.ValidationError({'detail': 'Invalid email or password.'})
        if not user.is_active:
            raise serializers.ValidationError({'detail': 'This account is disabled.'})
        requested_role = attrs.get('role')
        if requested_role and user.role != requested_role:
            raise serializers.ValidationError({'role': f'Account belongs to role {user.role}, not {requested_role}.'})
        attrs['user'] = user
        return attrs


class RegisterSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=150, required=False, allow_blank=False)
    name = serializers.CharField(max_length=150, required=False, allow_blank=False)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=8, trim_whitespace=False)

    def validate(self, attrs):
        display_name = (attrs.get('full_name') or attrs.get('name') or '').strip()
        if not display_name:
            raise serializers.ValidationError({'full_name': 'Full name is required.'})
        email = attrs['email'].strip().lower()
        if PortalUser.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError({'email': 'An account with this email already exists.'})
        attrs['clean_name'] = display_name
        attrs['clean_email'] = email
        return attrs

    def create(self, validated_data):
        # Enforce least privilege: public registration always creates Donor role
        # and prevents mass assignment of privileged flags.
        return PortalUser.objects.create_user(
            email=validated_data['clean_email'],
            password=validated_data['password'],
            full_name=validated_data['clean_name'],
            role=PortalUser.ROLE_DONOR,
            auth_provider=PortalUser.AUTH_LOCAL,
            email_verified=False,
        )
