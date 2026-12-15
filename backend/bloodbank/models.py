"""
Unmanaged Django ORM models mapped 1-to-1 to database/schema.sql.

These 12 tables already exist in MySQL (`Blood_Bank_Management_System`), so
`managed = False` preserves primary keys, foreign keys, CHECKs, and ENUMs
without Django trying to drop or recreate externally managed tables.
"""

from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class Donor(models.Model):
    donor_id = models.IntegerField(primary_key=True)
    name = models.CharField(max_length=100)
    age = models.IntegerField(null=True, blank=True, validators=[MinValueValidator(18)])
    blood_group = models.CharField(max_length=10)
    phone = models.CharField(max_length=15, unique=True, null=True, blank=True)
    city = models.CharField(max_length=50, default='Unknown', null=True, blank=True)
    email = models.EmailField(max_length=100, unique=True, null=True, blank=True)

    class Meta:
        managed = False
        db_table = 'donor'
        ordering = ['donor_id']

    def __str__(self):
        return f'{self.donor_id}: {self.name} ({self.blood_group})'


class Hospital(models.Model):
    hospital_id = models.IntegerField(primary_key=True)
    Address = models.TextField(null=True, blank=True)
    city = models.CharField(max_length=30, null=True, blank=True)
    phone = models.CharField(max_length=10, unique=True, null=True, blank=True)
    register_number = models.IntegerField(null=True, blank=True)
    contact_persson = models.CharField(max_length=20, null=True, blank=True)

    class Meta:
        managed = False
        db_table = 'hospital'
        ordering = ['hospital_id']

    def __str__(self):
        return f'{self.hospital_id}: {self.Address}, {self.city}'


class Recipient(models.Model):
    recipient_id = models.IntegerField(primary_key=True)
    hospital = models.ForeignKey(
        Hospital,
        db_column='hospital_id',
        null=True,
        blank=True,
        on_delete=models.DO_NOTHING,
        related_name='recipients',
    )
    name = models.CharField(max_length=100)
    age = models.IntegerField(null=True, blank=True, validators=[MinValueValidator(0)])
    blood_group = models.CharField(max_length=10)
    phone = models.CharField(max_length=15, unique=True, null=True, blank=True)
    city = models.CharField(max_length=50, default='Unknown', null=True, blank=True)
    gender = models.CharField(max_length=20)

    class Meta:
        managed = False
        db_table = 'recipient'
        ordering = ['recipient_id']

    def __str__(self):
        return f'{self.recipient_id}: {self.name} ({self.blood_group})'


class BloodBank(models.Model):
    bank_id = models.AutoField(primary_key=True)
    bank_name = models.CharField(max_length=100)
    address = models.CharField(max_length=200, null=True, blank=True)
    city = models.CharField(max_length=50, null=True, blank=True)
    state = models.CharField(max_length=50, null=True, blank=True)
    phone = models.CharField(max_length=15, null=True, blank=True)
    email = models.EmailField(max_length=100, unique=True, null=True, blank=True)

    class Meta:
        managed = False
        db_table = 'blood_bank'
        ordering = ['bank_id']

    def __str__(self):
        return f'{self.bank_id}: {self.bank_name}'


class BloodStock(models.Model):
    stock_id = models.AutoField(primary_key=True)
    bank = models.ForeignKey(
        BloodBank,
        db_column='bank_id',
        null=True,
        blank=True,
        on_delete=models.DO_NOTHING,
        related_name='stocks',
    )
    blood_group = models.CharField(max_length=5)
    component_type = models.CharField(max_length=50, null=True, blank=True)
    units_available = models.IntegerField(default=0, null=True, blank=True, validators=[MinValueValidator(0)])
    collection_date = models.DateField(null=True, blank=True)
    expiry_date = models.DateField(null=True, blank=True)

    class Meta:
        managed = False
        db_table = 'blood_stock'
        ordering = ['stock_id']

    def __str__(self):
        return f'{self.stock_id}: {self.blood_group} ({self.units_available}u)'


class BloodDonation(models.Model):
    donation_id = models.AutoField(primary_key=True)
    donor = models.ForeignKey(
        Donor,
        db_column='donor_id',
        null=True,
        blank=True,
        on_delete=models.DO_NOTHING,
        related_name='donations',
    )
    bank = models.ForeignKey(
        BloodBank,
        db_column='bank_id',
        null=True,
        blank=True,
        on_delete=models.DO_NOTHING,
        related_name='donations',
    )
    donation_date = models.DateField()
    blood_group = models.CharField(max_length=3)
    quantity = models.IntegerField(null=True, blank=True, validators=[MinValueValidator(1), MaxValueValidator(349)])
    hemoglobin_level = models.IntegerField(validators=[MinValueValidator(1)])
    donation_status = models.CharField(max_length=20, null=True, blank=True)

    class Meta:
        managed = False
        db_table = 'blood_donation'
        ordering = ['donation_id']


class BloodRequest(models.Model):
    request_id = models.AutoField(primary_key=True)
    recipient = models.ForeignKey(
        Recipient,
        db_column='recipient_id',
        null=True,
        blank=True,
        on_delete=models.DO_NOTHING,
        related_name='requests',
    )
    hospital = models.ForeignKey(
        Hospital,
        db_column='hospital_id',
        null=True,
        blank=True,
        on_delete=models.DO_NOTHING,
        related_name='requests',
    )
    blood_group = models.CharField(max_length=5, null=True, blank=True)
    request_date = models.DateField()
    priority = models.CharField(max_length=10, null=True, blank=True)
    request_status = models.CharField(max_length=10, null=True, blank=True)

    class Meta:
        managed = False
        db_table = 'blood_request'
        ordering = ['request_id']


class BloodTransaction(models.Model):
    transaction_id = models.AutoField(primary_key=True)
    request = models.ForeignKey(
        BloodRequest,
        db_column='request_id',
        null=True,
        blank=True,
        on_delete=models.DO_NOTHING,
        related_name='transactions',
    )
    stock = models.ForeignKey(
        BloodStock,
        db_column='stock_id',
        null=True,
        blank=True,
        on_delete=models.DO_NOTHING,
        related_name='transactions',
    )
    transaction_date = models.DateField()
    units_issued = models.IntegerField(validators=[MinValueValidator(1)])
    transaction_type = models.CharField(max_length=20, null=True, blank=True)
    status = models.CharField(max_length=20, null=True, blank=True)

    class Meta:
        managed = False
        db_table = 'blood_transaction'
        ordering = ['transaction_id']


class Doctor(models.Model):
    doctor_id = models.AutoField(primary_key=True)
    doctor_name = models.CharField(max_length=100)
    specilization = models.CharField(max_length=100, default='general')
    hospital = models.ForeignKey(
        Hospital,
        db_column='hospital_id',
        null=True,
        blank=True,
        on_delete=models.DO_NOTHING,
        related_name='doctors',
    )
    phone = models.CharField(max_length=10, unique=True)
    email = models.EmailField(max_length=100, unique=True)
    experience = models.IntegerField(default=0, validators=[MinValueValidator(0)])
    licence_number = models.CharField(max_length=50, unique=True)

    class Meta:
        managed = False
        db_table = 'doctor'
        ordering = ['doctor_id']


class Staff(models.Model):
    staff_id = models.AutoField(primary_key=True)
    staff_name = models.CharField(max_length=100)
    gender = models.CharField(max_length=10)
    phone = models.CharField(max_length=10, unique=True)
    email = models.EmailField(max_length=100, unique=True)
    address = models.CharField(max_length=255)
    role = models.CharField(max_length=50, default='helper')
    salary = models.DecimalField(max_digits=10, decimal_places=2, default=15000.00)

    class Meta:
        managed = False
        db_table = 'staff'
        ordering = ['staff_id']


class BloodTest(models.Model):
    test_id = models.AutoField(primary_key=True)
    donation = models.ForeignKey(
        BloodDonation,
        db_column='donation_id',
        null=True,
        blank=True,
        on_delete=models.DO_NOTHING,
        related_name='tests',
    )
    donor = models.ForeignKey(
        Donor,
        db_column='donor_id',
        null=True,
        blank=True,
        on_delete=models.DO_NOTHING,
        related_name='tests',
    )
    blood_group = models.CharField(max_length=5)
    HIV_result = models.CharField(max_length=20)
    Hepatitis_result = models.CharField(max_length=20)
    malaria_result = models.CharField(max_length=20)
    test_date = models.DateField()

    class Meta:
        managed = False
        db_table = 'blood_test'
        ordering = ['test_id']


class Appointment(models.Model):
    appointment_id = models.AutoField(primary_key=True)
    donor = models.ForeignKey(
        Donor,
        db_column='donor_id',
        null=True,
        blank=True,
        on_delete=models.DO_NOTHING,
        related_name='appointments',
    )
    bank = models.ForeignKey(
        BloodBank,
        db_column='bank_id',
        null=True,
        blank=True,
        on_delete=models.DO_NOTHING,
        related_name='appointments',
    )
    appointment_date = models.DateField()
    appointment_time = models.TimeField()
    purpose = models.CharField(max_length=100)
    appointment_status = models.CharField(max_length=30)
    remarks = models.CharField(max_length=255, null=True, blank=True)

    class Meta:
        managed = False
        db_table = 'appointment'
        ordering = ['appointment_id']


MODEL_REGISTRY = {
    'donor': Donor,
    'hospital': Hospital,
    'recipient': Recipient,
    'blood_bank': BloodBank,
    'blood_stock': BloodStock,
    'blood_donation': BloodDonation,
    'blood_request': BloodRequest,
    'blood_transaction': BloodTransaction,
    'doctor': Doctor,
    'staff': Staff,
    'blood_test': BloodTest,
    'appointment': Appointment,
}
