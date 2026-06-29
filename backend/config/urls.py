from django.conf import settings
from django.contrib import admin
from django.urls import path, include
from django.http import JsonResponse
from apps.tasks.views import database_table_inventory


def local_health_check(request):
    return JsonResponse({
        "status": "online",
        "service": "smat-backend-core",
        "environment": "native-workstation"
    })


urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/health/', local_health_check),
    path('', include('apps.authentication.urls')),
]

if settings.DEBUG:
    urlpatterns += [
        path('api/v1/system/db-status/', database_table_inventory, name='system-db-status'),
    ]
