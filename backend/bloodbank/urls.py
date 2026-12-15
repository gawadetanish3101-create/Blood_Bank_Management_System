from django.urls import path

from .views import (
    DashboardView,
    DatabaseHealthView,
    DonationsByDonorProcView,
    DonorsByBloodGroupProcView,
    HealthView,
    MetaView,
    PublicOverviewView,
    RecipientsByHospitalProcView,
    StockByBankProcView,
    TableDetailView,
    TableListCreateView,
)

urlpatterns = [
    path('health/', HealthView.as_view(), name='health'),
    path('health/database/', DatabaseHealthView.as_view(), name='health-database'),
    path('public/overview/', PublicOverviewView.as_view(), name='public-overview'),
    path('meta/', MetaView.as_view(), name='meta'),
    path('dashboard/', DashboardView.as_view(), name='dashboard'),
    path('tables/<str:table_name>/', TableListCreateView.as_view(), name='table-list-create'),
    path('tables/<str:table_name>/<int:pk>/', TableDetailView.as_view(), name='table-detail'),
    path('procedures/donors-by-blood-group/', DonorsByBloodGroupProcView.as_view(), name='proc-donors-group'),
    path('procedures/donations-by-donor/<int:donor_id>/', DonationsByDonorProcView.as_view(), name='proc-donations-donor'),
    path('procedures/recipients-by-hospital/<int:hospital_id>/', RecipientsByHospitalProcView.as_view(), name='proc-recipients-hospital'),
    path('procedures/stock-by-bank/<int:bank_id>/', StockByBankProcView.as_view(), name='proc-stock-bank'),
]
