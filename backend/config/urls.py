"""URL configuration for LifeLine Hub backend & built React SPA."""

from django.conf import settings
from django.contrib import admin
from django.http import HttpResponse, JsonResponse
from django.urls import include, path, re_path


def spa_index(request):
    index_file = settings.CLIENT_DIST_DIR / 'index.html'
    if index_file.exists():
        return HttpResponse(index_file.read_text(encoding='utf-8'), content_type='text/html; charset=utf-8')
    return JsonResponse(
        {
            'service': 'LifeLine Hub Blood Bank API',
            'status': 'running',
            'frontend_built': False,
        }
    )


urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include('accounts.urls')),
    path('api/', include('bloodbank.urls')),
    re_path(r'^(?!api/|admin/|static/|assets/|kpi/).*$', spa_index, name='spa-index'),
]
