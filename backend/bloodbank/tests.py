"""Automated tests for Blood Bank models, MySQL health checks, and anti-IDOR RBAC."""

from datetime import date, time
from unittest.mock import MagicMock, patch

from django.db import DatabaseError, IntegrityError, connection
from rest_framework import status
from rest_framework.test import APITransactionTestCase

from accounts.models import PortalUser
from accounts.tokens import issue_jwt_pair

from .models import (
    MODEL_REGISTRY,
    Appointment,
    BloodBank,
    BloodDonation,
    BloodRequest,
    BloodStock,
    BloodTest,
    Doctor,
    Donor,
    Hospital,
    Recipient,
    Staff,
)


def _create_unmanaged_test_tables():
    existing = set(connection.introspection.table_names())
    was_disabled = False
    if connection.vendor == 'sqlite':
        was_disabled = connection.disable_constraint_checking()
    try:
        with connection.schema_editor() as editor:
            for model_cls in MODEL_REGISTRY.values():
                if model_cls._meta.db_table not in existing:
                    model_cls._meta.managed = True
                    editor.create_model(model_cls)
    finally:
        if was_disabled:
            connection.enable_constraint_checking()


def _drop_unmanaged_test_tables():
    with connection.schema_editor() as editor:
        for model_cls in reversed(list(MODEL_REGISTRY.values())):
            model_cls._meta.managed = False


class BloodBankSchemaAndSecurityTests(APITransactionTestCase):
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        _create_unmanaged_test_tables()

    @classmethod
    def tearDownClass(cls):
        _drop_unmanaged_test_tables()
        super().tearDownClass()

    def setUp(self):
        self.admin_user = PortalUser.objects.create_user(
            email='admin@lifelinehub.com',
            password='StrongPassword123',
            full_name='Admin User',
            role=PortalUser.ROLE_ADMIN,
        )
        self.donor_user = PortalUser.objects.create_user(
            email='rohi@gmail.com',
            password='StrongPassword123',
            full_name='Rohi Sharma',
            role=PortalUser.ROLE_DONOR,
        )
        self.other_donor_user = PortalUser.objects.create_user(
            email='other.donor@example.com',
            password='StrongPassword123',
            full_name='Other Donor',
            role=PortalUser.ROLE_DONOR,
        )
        self.doctor_user = PortalUser.objects.create_user(
            email='rajesh.mehta@example.com',
            password='StrongPassword123',
            full_name='Dr. Rajesh Mehta',
            role=PortalUser.ROLE_DOCTOR,
        )

        self.hosp1 = Hospital.objects.create(
            hospital_id=1, Address='Parel Road', city='Mumbai', phone='111222233', register_number=2, contact_persson='Desk1'
        )
        self.hosp2 = Hospital.objects.create(
            hospital_id=2, Address='Vashi Sector 9', city='Navi_Mumbai', phone='222133344', register_number=3, contact_persson='Desk2'
        )
        self.bank1 = BloodBank.objects.create(
            bank_id=1, bank_name='Life Care Blood Bank', address='MG Road', city='Mumbai', state='MH', phone='9876543210', email='lifecare@gmail.com'
        )
        self.donor1 = Donor.objects.create(
            donor_id=1, name='Rohi Sharma', age=22, blood_group='A+', phone='9876543210', city='Mumbai', email='rohi@gmail.com'
        )
        self.donor2 = Donor.objects.create(
            donor_id=2, name='Amit Patil', age=25, blood_group='B+', phone='9876543211', city='Thane', email='amit@gmail.com'
        )
        self.stock1 = BloodStock.objects.create(
            bank=self.bank1, blood_group='A+', component_type='Whole Blood', units_available=20, collection_date=date(2026, 11, 1), expiry_date=date(2026, 12, 13)
        )
        self.recipient1 = Recipient.objects.create(
            recipient_id=1, hospital=self.hosp1, name='Patient One', age=30, blood_group='A+', phone='8888888881', city='Mumbai', gender='Male'
        )
        self.recipient2 = Recipient.objects.create(
            recipient_id=2, hospital=self.hosp2, name='Patient Two', age=40, blood_group='O+', phone='8888888882', city='Thane', gender='Female'
        )
        self.doctor1 = Doctor.objects.create(
            doctor_name='Dr. Rajesh Mehta', specilization='Cardiology', hospital=self.hosp1, phone='9876501001', email='rajesh.mehta@example.com', experience=15, licence_number='MH-LIC-1001'
        )
        self.appt1 = Appointment.objects.create(
            donor=self.donor1, bank=self.bank1, appointment_date=date(2026, 12, 1), appointment_time=time(9, 0), purpose='Blood Donation', appointment_status='Scheduled'
        )
        self.appt2 = Appointment.objects.create(
            donor=self.donor2, bank=self.bank1, appointment_date=date(2026, 12, 2), appointment_time=time(10, 0), purpose='Blood Donation', appointment_status='Scheduled'
        )

    def _auth_as(self, user):
        access, _ = issue_jwt_pair(user)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access}')

    def test_health_and_protected_database_health_no_credential_leak(self):
        pub = self.client.get('/api/health/')
        self.assertEqual(pub.status_code, status.HTTP_200_OK)
        self.assertTrue(pub.data['ok'])

        unauth_db = self.client.get('/api/health/database/')
        self.assertEqual(unauth_db.status_code, status.HTTP_401_UNAUTHORIZED)

        self._auth_as(self.admin_user)
        db_res = self.client.get('/api/health/database/')
        self.assertEqual(db_res.status_code, status.HTTP_200_OK)
        self.assertTrue(db_res.data['database_reachable'])
        self.assertNotIn('PASSWORD', str(db_res.data).upper())
        self.assertNotIn('HOST', str(db_res.data).upper())

        with patch('bloodbank.views._check_database_ping', side_effect=DatabaseError('DB down')):
            err_res = self.client.get('/api/health/database/')
        self.assertEqual(err_res.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)
        self.assertFalse(err_res.data['ok'])

    def test_unauthenticated_private_apis_blocked(self):
        for url in ['/api/meta/', '/api/dashboard/', '/api/tables/donor/', '/api/tables/staff/']:
            res = self.client.get(url)
            self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED, url)

    def test_public_overview_returns_only_anonymized_aggregates(self):
        res = self.client.get('/api/public/overview/')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['counts']['totalDonors'], 2)
        self.assertEqual(res.data['counts']['totalUnits'], 20)
        self.assertNotIn('rohi@gmail.com', str(res.data))

    def test_donor_anti_idor_and_least_privilege(self):
        self._auth_as(self.donor_user)

        # Donor sees ONLY their own donor profile and own appointment
        donors_res = self.client.get('/api/tables/donor/')
        self.assertEqual(donors_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(donors_res.data), 1)
        self.assertEqual(donors_res.data[0]['donor_id'], self.donor1.donor_id)

        # Direct IDOR attempt on donor #2 -> 403 Forbidden
        idor_donor = self.client.get(f'/api/tables/donor/{self.donor2.donor_id}/')
        self.assertEqual(idor_donor.status_code, status.HTTP_403_FORBIDDEN)

        # Direct IDOR attempt on another donor's appointment -> 403 Forbidden
        idor_appt = self.client.get(f'/api/tables/appointment/{self.appt2.appointment_id}/')
        self.assertEqual(idor_appt.status_code, status.HTTP_403_FORBIDDEN)

        # Donor cannot access staff table
        staff_res = self.client.get('/api/tables/staff/')
        self.assertEqual(staff_res.status_code, status.HTTP_403_FORBIDDEN)

    def test_doctor_scoped_to_own_hospital_prevents_cross_hospital_idor(self):
        self._auth_as(self.doctor_user)
        rec_list = self.client.get('/api/tables/recipient/')
        self.assertEqual(rec_list.status_code, status.HTTP_200_OK)
        self.assertEqual(len(rec_list.data), 1)
        self.assertEqual(rec_list.data[0]['hospital_id'], self.hosp1.hospital_id)

        # Cross-hospital recipient read -> 403 Forbidden
        cross_read = self.client.get(f'/api/tables/recipient/{self.recipient2.recipient_id}/')
        self.assertEqual(cross_read.status_code, status.HTTP_403_FORBIDDEN)

        # Cross-hospital blood_request creation -> 403 Forbidden
        cross_create = self.client.post(
            '/api/tables/blood_request/',
            {
                'recipient_id': self.recipient2.recipient_id,
                'hospital_id': self.hosp2.hospital_id,
                'blood_group': 'O+',
                'request_date': '2026-12-15',
                'priority': 'High',
                'request_status': 'Pending',
            },
            format='json',
        )
        self.assertEqual(cross_create.status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_crud_and_schema_constraints_enforced(self):
        self._auth_as(self.admin_user)

        # Underage donor blocked (age < 18)
        bad_donor = self.client.post(
            '/api/tables/donor/',
            {'name': 'Young Donor', 'age': 16, 'blood_group': 'O+', 'phone': '9000011111', 'email': 'young@example.com'},
            format='json',
        )
        self.assertEqual(bad_donor.status_code, status.HTTP_400_BAD_REQUEST)

        # Valid donor creation (manual PK auto-assigned cleanly)
        good_donor = self.client.post(
            '/api/tables/donor/',
            {'name': 'Kiran Rao', 'age': 24, 'blood_group': 'O-', 'phone': '9000011112', 'email': 'kiran@example.com'},
            format='json',
        )
        self.assertEqual(good_donor.status_code, status.HTTP_201_CREATED)
        new_id = good_donor.data['donor_id']

        # Update & delete lifecycle
        upd = self.client.put(f'/api/tables/donor/{new_id}/', {'city': 'Pune'}, format='json')
        self.assertEqual(upd.status_code, status.HTTP_200_OK)
        self.assertEqual(upd.data['city'], 'Pune')

        dele = self.client.delete(f'/api/tables/donor/{new_id}/')
        self.assertEqual(dele.status_code, status.HTTP_200_OK)

        # Unique phone constraint at DB level
        with self.assertRaises(IntegrityError):
            Donor.objects.create(donor_id=99, name='Dup', age=25, blood_group='A+', phone='9876543210', email='uniq@example.com')

        # Foreign-key relationship check
        donation = BloodDonation.objects.create(
            donor=self.donor1, bank=self.bank1, donation_date=date(2026, 12, 1), blood_group='A+', quantity=250, hemoglobin_level=14, donation_status='done'
        )
        test_rec = BloodTest.objects.create(
            donation=donation, donor=self.donor1, blood_group='A+', HIV_result='Negative', Hepatitis_result='Negative', malaria_result='Negative', test_date=date(2026, 12, 2)
        )
        self.assertEqual(test_rec.donor.email, 'rohi@gmail.com')
        self.assertEqual(self.donor1.tests.count(), 1)

    def test_spa_root_route_returns_200(self):
        res = self.client.get('/')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.headers.get('Cross-Origin-Opener-Policy'), 'same-origin-allow-popups')
