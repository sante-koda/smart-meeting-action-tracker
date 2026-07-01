from django.conf import settings
from django.contrib import admin
from django.urls import path, include
from django.http import JsonResponse
from django.db import connection
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAdminUser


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
    @api_view(['GET'])
    @permission_classes([IsAdminUser])
    def database_table_inventory(request):
        try:
            with connection.cursor() as cursor:
                cursor.execute("SELECT extname FROM pg_extension WHERE extname = 'pgvector';")
                has_vector_ext = cursor.fetchone() is not None
        except Exception:
            return JsonResponse({"status": "unavailable"}, status=503)
        return JsonResponse({
            "status": "operational",
            "pgvector_registered": has_vector_ext,
        }, status=200)

    urlpatterns += [
        path('api/v1/system/db-status/', database_table_inventory, name='system-db-status'),
    ]
