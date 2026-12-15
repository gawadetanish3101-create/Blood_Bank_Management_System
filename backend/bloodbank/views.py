"""DRF API views for health, telemetry, protected CRUD, and clinical procedures."""

from django.db import DatabaseError, IntegrityError, connection
from django.db.models import Count, Q, Sum
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import PortalUser

from .models import (
    MODEL_REGISTRY,
    Appointment,
    BloodBank,
    BloodDonation,
    BloodRequest,
    BloodStock,
    BloodTest,
    Donor,
    Hospital,
    Recipient,
)
from .permissions import (
    can_access_table,
    check_object_ownership_or_role,
    filter_queryset_for_user,
    get_donor_record,
    validate_create_ownership,
)
from .serializers import SERIALIZER_REGISTRY
from .table_config import TABLE_CONFIG

BLOOD_GROUP_ORDER = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-']


def _stock_by_group_rows():
    grouped = (
        BloodStock.objects.values('blood_group')
        .annotate(total_units=Sum('units_available'), batch_count=Count('stock_id'))
    )
    by_name = {row['blood_group']: row for row in grouped}
    ordered = []
    for bg in BLOOD_GROUP_ORDER:
        row = by_name.pop(bg, None)
        if row:
            ordered.append({
                'blood_group': row['blood_group'],
                'total_units': int(row['total_units'] or 0),
                'batch_count': int(row['batch_count'] or 0),
            })
    for row in by_name.values():
        ordered.append({
            'blood_group': row['blood_group'],
            'total_units': int(row['total_units'] or 0),
            'batch_count': int(row['batch_count'] or 0),
        })
    return ordered


class HealthView(APIView):
    """Public lightweight application health endpoint (exposes zero secrets)."""

    permission_classes = (AllowAny,)

    def get(self, request):
        return Response({'ok': True, 'status': 'healthy', 'mode': 'live'}, status=status.HTTP_200_OK)


def _check_database_ping() -> str:
    with connection.cursor() as cursor:
        cursor.execute('SELECT 1')
        cursor.fetchone()
    return connection.vendor


class DatabaseHealthView(APIView):
    """Protected database connectivity endpoint without credential exposure."""

    permission_classes = (IsAuthenticated,)

    def get(self, request):
        try:
            vendor = _check_database_ping()
            return Response(
                {
                    'ok': True,
                    'database_reachable': True,
                    'backend': vendor,
                },
                status=status.HTTP_200_OK,
            )
        except DatabaseError:
            return Response(
                {
                    'ok': False,
                    'database_reachable': False,
                    'error': 'Database connection check failed.',
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )


class PublicOverviewView(APIView):
    """Anonymized public telemetry for landing page (zero PII)."""

    permission_classes = (AllowAny,)

    def get(self, request):
        try:
            total_units = BloodStock.objects.aggregate(total=Sum('units_available'))['total'] or 0
            return Response(
                {
                    'counts': {
                        'totalDonors': Donor.objects.count(),
                        'totalUnits': int(total_units),
                        'totalBanks': BloodBank.objects.count(),
                        'totalHospitals': Hospital.objects.count(),
                    },
                    'stockByGroup': _stock_by_group_rows(),
                },
                status=status.HTTP_200_OK,
            )
        except DatabaseError:
            return Response({'error': 'Unable to load public overview metrics.'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)


class MetaView(APIView):
    """Authenticated schema metadata for the 12 Blood Bank tables."""

    permission_classes = (IsAuthenticated,)

    def get(self, request):
        return Response(TABLE_CONFIG, status=status.HTTP_200_OK)


class DashboardView(APIView):
    """Protected live operational dashboard telemetry."""

    permission_classes = (IsAuthenticated,)

    def get(self, request):
        try:
            counts = {
                'totalDonors': Donor.objects.count(),
                'totalRecipients': Recipient.objects.count(),
                'totalBanks': BloodBank.objects.count(),
                'totalHospitals': Hospital.objects.count(),
                'totalUnits': int(BloodStock.objects.aggregate(total=Sum('units_available'))['total'] or 0),
                'pendingRequests': BloodRequest.objects.filter(request_status='Pending').count(),
                'pendingDonations': BloodDonation.objects.filter(donation_status__icontains='pending').count(),
                'scheduledAppointments': Appointment.objects.filter(appointment_status='Scheduled').count(),
                'flaggedTests': BloodTest.objects.filter(
                    Q(HIV_result='Positive') | Q(Hepatitis_result='Positive') | Q(malaria_result='Positive')
                ).count(),
            }

            bank_stocks = [
                {
                    'bank_id': b.bank_id,
                    'bank_name': b.bank_name,
                    'city': b.city,
                    'total_units': int(b.total_units or 0),
                }
                for b in BloodBank.objects.annotate(total_units=Sum('stocks__units_available')).order_by('-total_units')
            ]

            # Least privilege: Donors receive aggregate telemetry without other patients' PII
            if request.user.role == PortalUser.ROLE_DONOR:
                donor = get_donor_record(request.user)
                own_appointments = (
                    Appointment.objects.select_related('donor', 'bank')
                    .filter(donor=donor)
                    .order_by('appointment_date', 'appointment_time')[:6]
                    if donor
                    else []
                )
                own_donations = (
                    BloodDonation.objects.select_related('donor', 'bank')
                    .filter(donor=donor)
                    .order_by('-donation_id')[:6]
                    if donor
                    else []
                )
                recent_requests = []
            else:
                own_appointments = Appointment.objects.select_related('donor', 'bank').order_by(
                    'appointment_date', 'appointment_time'
                )[:6]
                own_donations = BloodDonation.objects.select_related('donor', 'bank').order_by('-donation_id')[:6]
                recent_requests = [
                    {
                        'request_id': br.request_id,
                        'blood_group': br.blood_group,
                        'request_date': br.request_date,
                        'priority': br.priority,
                        'request_status': br.request_status,
                        'recipient_name': br.recipient.name if br.recipient else None,
                        'hospital_city': br.hospital.city if br.hospital else None,
                        'hospital_address': br.hospital.Address if br.hospital else None,
                    }
                    for br in BloodRequest.objects.select_related('recipient', 'hospital').order_by('-request_id')[:6]
                ]

            return Response(
                {
                    'counts': counts,
                    'stockByGroup': _stock_by_group_rows(),
                    'recentRequests': recent_requests,
                    'recentDonations': [
                        {
                            'donation_id': bd.donation_id,
                            'donation_date': bd.donation_date,
                            'blood_group': bd.blood_group,
                            'quantity': bd.quantity,
                            'hemoglobin_level': bd.hemoglobin_level,
                            'donation_status': bd.donation_status,
                            'donor_name': bd.donor.name if bd.donor else None,
                            'bank_name': bd.bank.bank_name if bd.bank else None,
                        }
                        for bd in own_donations
                    ],
                    'bankStocks': bank_stocks,
                    'upcomingAppointments': [
                        {
                            'appointment_id': a.appointment_id,
                            'appointment_date': a.appointment_date,
                            'appointment_time': a.appointment_time,
                            'purpose': a.purpose,
                            'appointment_status': a.appointment_status,
                            'donor_name': a.donor.name if a.donor else None,
                            'bank_name': a.bank.bank_name if a.bank else None,
                        }
                        for a in own_appointments
                    ],
                },
                status=status.HTTP_200_OK,
            )
        except DatabaseError:
            return Response({'error': 'Database query failed while loading dashboard.'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)


class TableListCreateView(APIView):
    """Protected, role-scoped GET/POST across the 12 schema tables."""

    permission_classes = (IsAuthenticated,)

    def _resolve(self, table_name):
        model_cls = MODEL_REGISTRY.get(table_name)
        serializer_cls = SERIALIZER_REGISTRY.get(table_name)
        return model_cls, serializer_cls

    def get(self, request, table_name):
        model_cls, serializer_cls = self._resolve(table_name)
        if not model_cls:
            return Response({'error': 'Unknown table'}, status=status.HTTP_404_NOT_FOUND)
        if not can_access_table(request.user, table_name, 'GET'):
            return Response({'error': 'You do not have permission to view this resource.'}, status=status.HTTP_403_FORBIDDEN)

        qs = filter_queryset_for_user(request.user, table_name, model_cls.objects.all())
        serializer = serializer_cls(qs, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request, table_name):
        model_cls, serializer_cls = self._resolve(table_name)
        if not model_cls:
            return Response({'error': 'Unknown table'}, status=status.HTTP_404_NOT_FOUND)
        if not can_access_table(request.user, table_name, 'POST'):
            return Response({'error': 'You do not have permission to create records in this table.'}, status=status.HTTP_403_FORBIDDEN)

        ownership_err = validate_create_ownership(request.user, table_name, request.data)
        if ownership_err:
            return Response({'error': ownership_err}, status=status.HTTP_403_FORBIDDEN)

        payload = request.data.copy() if hasattr(request.data, 'copy') else dict(request.data)
        pk_name = TABLE_CONFIG[table_name]['primaryKey']
        if payload.get(pk_name) in ('', None):
            payload.pop(pk_name, None)

        serializer = serializer_cls(data=payload)
        if not serializer.is_valid():
            first_msg = next(iter(serializer.errors.values()))
            detail = first_msg[0] if isinstance(first_msg, list) else str(first_msg)
            return Response({'error': str(detail), 'errors': serializer.errors}, status=status.HTTP_400_BAD_REQUEST)

        try:
            instance = serializer.save()
        except IntegrityError:
            return Response(
                {'error': 'Database integrity constraint violated (duplicate unique field or invalid reference).'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(serializer_cls(instance).data, status=status.HTTP_201_CREATED)


class TableDetailView(APIView):
    """Protected, object-level anti-IDOR GET/PUT/PATCH/DELETE for a single record."""

    permission_classes = (IsAuthenticated,)

    def _get_object(self, table_name, pk):
        model_cls = MODEL_REGISTRY.get(table_name)
        serializer_cls = SERIALIZER_REGISTRY.get(table_name)
        if not model_cls:
            return None, None, None
        obj = model_cls.objects.filter(pk=pk).first()
        return model_cls, serializer_cls, obj

    def get(self, request, table_name, pk):
        model_cls, serializer_cls, obj = self._get_object(table_name, pk)
        if not model_cls:
            return Response({'error': 'Unknown table'}, status=status.HTTP_404_NOT_FOUND)
        if not obj:
            return Response({'error': 'Record not found'}, status=status.HTTP_404_NOT_FOUND)
        if not check_object_ownership_or_role(request.user, table_name, obj, 'GET'):
            return Response({'error': 'You do not have permission to access this record.'}, status=status.HTTP_403_FORBIDDEN)
        return Response(serializer_cls(obj).data, status=status.HTTP_200_OK)

    def put(self, request, table_name, pk):
        return self._update(request, table_name, pk, partial=True)

    def patch(self, request, table_name, pk):
        return self._update(request, table_name, pk, partial=True)

    def _update(self, request, table_name, pk, partial=True):
        model_cls, serializer_cls, obj = self._get_object(table_name, pk)
        if not model_cls:
            return Response({'error': 'Unknown table'}, status=status.HTTP_404_NOT_FOUND)
        if not obj:
            return Response({'error': 'Record not found'}, status=status.HTTP_404_NOT_FOUND)
        if not check_object_ownership_or_role(request.user, table_name, obj, request.method):
            return Response({'error': 'You do not have permission to modify this record.'}, status=status.HTTP_403_FORBIDDEN)

        ownership_err = validate_create_ownership(request.user, table_name, request.data)
        if ownership_err:
            return Response({'error': ownership_err}, status=status.HTTP_403_FORBIDDEN)

        serializer = serializer_cls(obj, data=request.data, partial=partial)
        if not serializer.is_valid():
            first_msg = next(iter(serializer.errors.values()))
            detail = first_msg[0] if isinstance(first_msg, list) else str(first_msg)
            return Response({'error': str(detail), 'errors': serializer.errors}, status=status.HTTP_400_BAD_REQUEST)

        try:
            updated = serializer.save()
        except IntegrityError:
            return Response({'error': 'Database constraint violated during update.'}, status=status.HTTP_400_BAD_REQUEST)
        return Response(serializer_cls(updated).data, status=status.HTTP_200_OK)

    def delete(self, request, table_name, pk):
        model_cls, _, obj = self._get_object(table_name, pk)
        if not model_cls:
            return Response({'error': 'Unknown table'}, status=status.HTTP_404_NOT_FOUND)
        if not obj:
            return Response({'error': 'Record not found'}, status=status.HTTP_404_NOT_FOUND)
        if not check_object_ownership_or_role(request.user, table_name, obj, 'DELETE'):
            return Response({'error': 'You do not have permission to delete this record.'}, status=status.HTTP_403_FORBIDDEN)
        try:
            obj.delete()
        except IntegrityError:
            return Response({'error': 'Cannot delete record referenced by another table.'}, status=status.HTTP_400_BAD_REQUEST)
        return Response({'deleted': True, 'id': pk}, status=status.HTTP_200_OK)


class DonorsByBloodGroupProcView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        if request.user.role not in {PortalUser.ROLE_ADMIN, PortalUser.ROLE_STAFF, PortalUser.ROLE_DOCTOR}:
            return Response({'error': 'Forbidden for Donor role.'}, status=status.HTTP_403_FORBIDDEN)
        blood_group = (request.query_params.get('blood_group') or '').strip()
        if not blood_group:
            return Response({'error': 'blood_group query parameter is required.'}, status=status.HTTP_400_BAD_REQUEST)
        qs = BloodRequest.objects.filter(blood_group=blood_group)
        serializer = SERIALIZER_REGISTRY['blood_request'](qs, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class DonationsByDonorProcView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, donor_id):
        donor = Donor.objects.filter(pk=donor_id).first()
        if not donor:
            return Response({'error': 'Donor not found.'}, status=status.HTTP_404_NOT_FOUND)
        if request.user.role == PortalUser.ROLE_DONOR and (donor.email or '').lower() != request.user.email.lower():
            return Response({'error': 'You may only view your own donations.'}, status=status.HTTP_403_FORBIDDEN)
        qs = BloodDonation.objects.filter(donor=donor)
        serializer = SERIALIZER_REGISTRY['blood_donation'](qs, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class RecipientsByHospitalProcView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, hospital_id):
        if request.user.role not in {PortalUser.ROLE_ADMIN, PortalUser.ROLE_STAFF, PortalUser.ROLE_DOCTOR}:
            return Response({'error': 'Forbidden.'}, status=status.HTTP_403_FORBIDDEN)
        qs = filter_queryset_for_user(request.user, 'recipient', Recipient.objects.filter(hospital_id=hospital_id))
        serializer = SERIALIZER_REGISTRY['recipient'](qs, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class StockByBankProcView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, bank_id):
        rows = list(
            BloodStock.objects.filter(bank_id=bank_id).values('bank_id', 'blood_group', 'units_available')
        )
        return Response(rows, status=status.HTTP_200_OK)
