"""Role-based and object-level (anti-IDOR) authorization rules for clinical tables."""

from accounts.models import PortalUser
from bloodbank.models import Doctor, Donor, Staff

CLINICAL_OPERATIONAL_TABLES = {
    'donor',
    'hospital',
    'recipient',
    'blood_bank',
    'blood_stock',
    'blood_donation',
    'blood_request',
    'blood_transaction',
    'doctor',
    'staff',
    'blood_test',
    'appointment',
}

DONOR_READ_TABLES = {'blood_bank', 'blood_stock', 'donor', 'blood_donation', 'blood_test', 'appointment'}
DONOR_WRITE_TABLES = {'donor', 'appointment'}

DOCTOR_READ_TABLES = {
    'blood_bank',
    'blood_stock',
    'hospital',
    'donor',
    'recipient',
    'blood_request',
    'blood_test',
    'doctor',
}
DOCTOR_WRITE_TABLES = {'recipient', 'blood_request', 'blood_test'}

STAFF_WRITE_TABLES = {
    'donor',
    'hospital',
    'recipient',
    'blood_bank',
    'blood_stock',
    'blood_donation',
    'blood_request',
    'blood_transaction',
    'appointment',
}


def get_doctor_hospital_id(user: PortalUser):
    doc = Doctor.objects.filter(email__iexact=user.email).only('hospital_id').first()
    return doc.hospital_id if doc else None


def get_donor_record(user: PortalUser):
    return Donor.objects.filter(email__iexact=user.email).first()


def can_access_table(user: PortalUser, table_name: str, method: str) -> bool:
    if not user or not user.is_authenticated:
        return False
    if table_name not in CLINICAL_OPERATIONAL_TABLES:
        return False

    if user.is_superuser or user.role == PortalUser.ROLE_ADMIN:
        return True

    is_read = method in {'GET', 'HEAD', 'OPTIONS'}

    if user.role == PortalUser.ROLE_STAFF:
        if table_name == 'staff':
            return is_read
        return True if is_read else table_name in STAFF_WRITE_TABLES

    if user.role == PortalUser.ROLE_DOCTOR:
        return table_name in (DOCTOR_READ_TABLES if is_read else DOCTOR_WRITE_TABLES)

    if user.role == PortalUser.ROLE_DONOR:
        if method == 'DELETE':
            return False
        return table_name in (DONOR_READ_TABLES if is_read else DONOR_WRITE_TABLES)

    return False


def filter_queryset_for_user(user: PortalUser, table_name: str, queryset):
    """Enforce row-level ownership / tenant boundaries to prevent IDOR."""
    if user.is_superuser or user.role == PortalUser.ROLE_ADMIN:
        return queryset

    if user.role == PortalUser.ROLE_STAFF:
        if table_name == 'staff':
            return queryset.filter(email__iexact=user.email)
        return queryset

    if user.role == PortalUser.ROLE_DOCTOR:
        if table_name == 'doctor':
            return queryset.filter(email__iexact=user.email)
        if table_name in {'recipient', 'blood_request'}:
            hospital_id = get_doctor_hospital_id(user)
            if not hospital_id:
                return queryset.none()
            return queryset.filter(hospital_id=hospital_id)
        return queryset

    if user.role == PortalUser.ROLE_DONOR:
        if table_name == 'donor':
            return queryset.filter(email__iexact=user.email)
        if table_name in {'blood_donation', 'blood_test', 'appointment'}:
            return queryset.filter(donor__email__iexact=user.email)
        if table_name in {'blood_bank', 'blood_stock'}:
            return queryset
        return queryset.none()

    return queryset.none()


def check_object_ownership_or_role(user: PortalUser, table_name: str, obj, method: str) -> bool:
    """Validate object-level write/read ownership before returning or mutating a record."""
    if not can_access_table(user, table_name, method):
        return False

    if user.is_superuser or user.role == PortalUser.ROLE_ADMIN:
        return True

    if user.role == PortalUser.ROLE_STAFF:
        if table_name == 'staff':
            return (obj.email or '').lower() == user.email.lower() and method in {'GET', 'HEAD', 'OPTIONS'}
        return True

    if user.role == PortalUser.ROLE_DOCTOR:
        if table_name == 'doctor':
            return (obj.email or '').lower() == user.email.lower() and method in {'GET', 'HEAD', 'OPTIONS'}
        if table_name in {'recipient', 'blood_request'}:
            hospital_id = get_doctor_hospital_id(user)
            return hospital_id is not None and obj.hospital_id == hospital_id
        return True

    if user.role == PortalUser.ROLE_DONOR:
        if table_name == 'donor':
            return (obj.email or '').lower() == user.email.lower()
        if table_name in {'blood_donation', 'blood_test', 'appointment'}:
            return obj.donor is not None and (obj.donor.email or '').lower() == user.email.lower()
        if table_name in {'blood_bank', 'blood_stock'}:
            return method in {'GET', 'HEAD', 'OPTIONS'}
        return False

    return False


def validate_create_ownership(user: PortalUser, table_name: str, payload: dict) -> str | None:
    """Prevent privilege escalation / cross-tenant FK injection on POST/PUT."""
    if user.is_superuser or user.role == PortalUser.ROLE_ADMIN:
        return None

    if user.role == PortalUser.ROLE_DOCTOR and table_name in {'recipient', 'blood_request'}:
        hospital_id = get_doctor_hospital_id(user)
        if not hospital_id:
            return 'Doctor account is not assigned to a hospital.'
        req_hospital = payload.get('hospital_id')
        if req_hospital is not None and int(req_hospital) != int(hospital_id):
            return 'Doctors may only create or modify records for their assigned hospital.'
        return None

    if user.role == PortalUser.ROLE_DONOR:
        if table_name == 'donor':
            req_email = (payload.get('email') or '').strip().lower()
            if req_email and req_email != user.email.lower():
                return 'Donors may only create or update their own donor profile email.'
        elif table_name == 'appointment':
            donor = get_donor_record(user)
            if not donor:
                return 'Create your donor profile first before booking an appointment.'
            req_donor_id = payload.get('donor_id')
            if req_donor_id is not None and int(req_donor_id) != int(donor.donor_id):
                return 'Donors may only book appointments for their own donor record.'
    return None
