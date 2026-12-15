from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import PortalUser


@admin.register(PortalUser)
class PortalUserAdmin(UserAdmin):
    list_display = ('id', 'email', 'full_name', 'role', 'auth_provider', 'email_verified', 'is_active')
    list_filter = ('role', 'auth_provider', 'email_verified', 'is_active')
    search_fields = ('email', 'full_name', 'google_sub')
    ordering = ('id',)
    fieldsets = (
        (None, {'fields': ('email', 'password')}),
        ('Profile', {'fields': ('full_name', 'first_name', 'last_name', 'avatar_url', 'locale')}),
        ('Authorization & OAuth', {'fields': ('role', 'auth_provider', 'google_sub', 'email_verified')}),
        ('Permissions', {'fields': ('is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions')}),
        ('Dates', {'fields': ('last_login', 'date_joined')}),
    )
    add_fieldsets = (
        (
            None,
            {
                'classes': ('wide',),
                'fields': ('email', 'full_name', 'role', 'password1', 'password2'),
            },
        ),
    )
