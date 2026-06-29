from django.db import connection
from django.http import JsonResponse
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAdminUser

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
