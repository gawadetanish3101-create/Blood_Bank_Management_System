"""DRF serializers mapped to database/schema.sql columns and constraints."""

from django.db import transaction
from django.db.models import Max
from rest_framework import serializers

from .models import (
    Appointment,
    BloodBank,
    BloodDonation,
    BloodRequest,
    BloodStock,
    BloodTest,
    BloodTransaction,
    Doctor,
    Donor,
    Hospital,
    Recipient,
    Staff,
)


def _next_manual_pk(model_cls, pk_field: str) -> int:
    agg = model_cls.objects.aggregate(max_id=Max(pk_field))
    return int(agg['max_id'] or 0) + 1


class DonorSerializer(serializers.ModelSerializer):
    donor_id = serializers.IntegerField(required=False)

    class Meta:
        model = Donor
        fields = ('donor_id', 'name', 'age', 'blood_group', 'phone', 'city', 'email')

    def validate_age(self, value):
        if value is not None and value < 18:
            raise serializers.ValidationError('Donor age must be >= 18.')
        return value

    def create(self, validated_data):
        with transaction.atomic():
            if not validated_data.get('donor_id'):
                validated_data['donor_id'] = _next_manual_pk(Donor, 'donor_id')
            return super().create(validated_data)


class HospitalSerializer(serializers.ModelSerializer):
    hospital_id = serializers.IntegerField(required=False)

    class Meta:
        model = Hospital
        fields = ('hospital_id', 'Address', 'city', 'phone', 'register_number', 'contact_persson')

    def create(self, validated_data):
        with transaction.atomic():
            if not validated_data.get('hospital_id'):
                validated_data['hospital_id'] = _next_manual_pk(Hospital, 'hospital_id')
            return super().create(validated_data)


class RecipientSerializer(serializers.ModelSerializer):
    recipient_id = serializers.IntegerField(required=False)
    hospital_id = serializers.PrimaryKeyRelatedField(
        source='hospital', queryset=Hospital.objects.all(), allow_null=True, required=False
    )

    class Meta:
        model = Recipient
        fields = ('recipient_id', 'hospital_id', 'name', 'age', 'blood_group', 'phone', 'city', 'gender')

    def validate_age(self, value):
        if value is not None and value < 0:
            raise serializers.ValidationError('Recipient age must be >= 0.')
        return value

    def create(self, validated_data):
        with transaction.atomic():
            if not validated_data.get('recipient_id'):
                validated_data['recipient_id'] = _next_manual_pk(Recipient, 'recipient_id')
            return super().create(validated_data)


class BloodBankSerializer(serializers.ModelSerializer):
    class Meta:
        model = BloodBank
        fields = ('bank_id', 'bank_name', 'address', 'city', 'state', 'phone', 'email')
        read_only_fields = ('bank_id',)


class BloodStockSerializer(serializers.ModelSerializer):
    bank_id = serializers.PrimaryKeyRelatedField(
        source='bank', queryset=BloodBank.objects.all(), allow_null=True, required=False
    )

    class Meta:
        model = BloodStock
        fields = ('stock_id', 'bank_id', 'blood_group', 'component_type', 'units_available', 'collection_date', 'expiry_date')
        read_only_fields = ('stock_id',)

    def validate_units_available(self, value):
        if value is not None and value < 0:
            raise serializers.ValidationError('Units available must be >= 0.')
        return value


class BloodDonationSerializer(serializers.ModelSerializer):
    donor_id = serializers.PrimaryKeyRelatedField(
        source='donor', queryset=Donor.objects.all(), allow_null=True, required=False
    )
    bank_id = serializers.PrimaryKeyRelatedField(
        source='bank', queryset=BloodBank.objects.all(), allow_null=True, required=False
    )

    class Meta:
        model = BloodDonation
        fields = ('donation_id', 'donor_id', 'bank_id', 'donation_date', 'blood_group', 'quantity', 'hemoglobin_level', 'donation_status')
        read_only_fields = ('donation_id',)

    def validate_quantity(self, value):
        if value is not None and (value <= 0 or value >= 350):
            raise serializers.ValidationError('Donation quantity must be between 1 and 349 ml.')
        return value


class BloodRequestSerializer(serializers.ModelSerializer):
    recipient_id = serializers.PrimaryKeyRelatedField(
        source='recipient', queryset=Recipient.objects.all(), allow_null=True, required=False
    )
    hospital_id = serializers.PrimaryKeyRelatedField(
        source='hospital', queryset=Hospital.objects.all(), allow_null=True, required=False
    )

    class Meta:
        model = BloodRequest
        fields = ('request_id', 'recipient_id', 'hospital_id', 'blood_group', 'request_date', 'priority', 'request_status')
        read_only_fields = ('request_id',)


class BloodTransactionSerializer(serializers.ModelSerializer):
    request_id = serializers.PrimaryKeyRelatedField(
        source='request', queryset=BloodRequest.objects.all(), allow_null=True, required=False
    )
    stock_id = serializers.PrimaryKeyRelatedField(
        source='stock', queryset=BloodStock.objects.all(), allow_null=True, required=False
    )

    class Meta:
        model = BloodTransaction
        fields = ('transaction_id', 'request_id', 'stock_id', 'transaction_date', 'units_issued', 'transaction_type', 'status')
        read_only_fields = ('transaction_id',)

    def validate_units_issued(self, value):
        if value is not None and value <= 0:
            raise serializers.ValidationError('Units issued must be > 0.')
        return value


class DoctorSerializer(serializers.ModelSerializer):
    hospital_id = serializers.PrimaryKeyRelatedField(
        source='hospital', queryset=Hospital.objects.all(), allow_null=True, required=False
    )

    class Meta:
        model = Doctor
        fields = ('doctor_id', 'doctor_name', 'specilization', 'hospital_id', 'phone', 'email', 'experience', 'licence_number')
        read_only_fields = ('doctor_id',)

    def validate_phone(self, value):
        if len(str(value or '').strip()) != 10:
            raise serializers.ValidationError('Doctor phone must be exactly 10 digits.')
        return value.strip()

    def validate_experience(self, value):
        if value is not None and value < 0:
            raise serializers.ValidationError('Experience must be >= 0.')
        return value


class StaffSerializer(serializers.ModelSerializer):
    class Meta:
        model = Staff
        fields = ('staff_id', 'staff_name', 'gender', 'phone', 'email', 'address', 'role', 'salary')
        read_only_fields = ('staff_id',)

    def validate_gender(self, value):
        if str(value or '').lower() not in {'male', 'female', 'other'}:
            raise serializers.ValidationError('Gender must be male, female, or other.')
        return value

    def validate_phone(self, value):
        if len(str(value or '').strip()) != 10:
            raise serializers.ValidationError('Staff phone must be exactly 10 digits.')
        return value.strip()

    def validate_salary(self, value):
        if value is not None and float(value) <= 0:
            raise serializers.ValidationError('Salary must be > 0.')
        return value


class BloodTestSerializer(serializers.ModelSerializer):
    donation_id = serializers.PrimaryKeyRelatedField(
        source='donation', queryset=BloodDonation.objects.all(), allow_null=True, required=False
    )
    donor_id = serializers.PrimaryKeyRelatedField(
        source='donor', queryset=Donor.objects.all(), allow_null=True, required=False
    )

    class Meta:
        model = BloodTest
        fields = ('test_id', 'donation_id', 'donor_id', 'blood_group', 'HIV_result', 'Hepatitis_result', 'malaria_result', 'test_date')
        read_only_fields = ('test_id',)


class AppointmentSerializer(serializers.ModelSerializer):
    donor_id = serializers.PrimaryKeyRelatedField(
        source='donor', queryset=Donor.objects.all(), allow_null=True, required=False
    )
    bank_id = serializers.PrimaryKeyRelatedField(
        source='bank', queryset=BloodBank.objects.all(), allow_null=True, required=False
    )

    class Meta:
        model = Appointment
        fields = ('appointment_id', 'donor_id', 'bank_id', 'appointment_date', 'appointment_time', 'purpose', 'appointment_status', 'remarks')
        read_only_fields = ('appointment_id',)


SERIALIZER_REGISTRY = {
    'donor': DonorSerializer,
    'hospital': HospitalSerializer,
    'recipient': RecipientSerializer,
    'blood_bank': BloodBankSerializer,
    'blood_stock': BloodStockSerializer,
    'blood_donation': BloodDonationSerializer,
    'blood_request': BloodRequestSerializer,
    'blood_transaction': BloodTransactionSerializer,
    'doctor': DoctorSerializer,
    'staff': StaffSerializer,
    'blood_test': BloodTestSerializer,
    'appointment': AppointmentSerializer,
}
