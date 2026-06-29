from django.db import connection
from django.http import JsonResponse
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny

@api_view(['GET'])
@permission_classes([AllowAny])
def database_table_inventory(request):
    """
    Exposes raw system catalog tables to verify 3NF mounting parameters dynamically.
    """
    with connection.cursor() as cursor:
        # Pull active application relation records from system catalogs
        cursor.execute("""
            SELECT table_name
            FROM information_schema.tables
            WHERE table_schema = 'public'
            AND (table_name LIKE 'tasks_%' OR table_name LIKE 'meetings_%' OR table_name LIKE 'authentication_%');
        """)
        installed_tables = [row[0] for row in cursor.fetchall()]

        # Verify active pgvector installation state
        cursor.execute("SELECT extname FROM pg_extension WHERE extname = 'pgvector';")
        has_vector_ext = cursor.fetchone() is not None

    return JsonResponse({
        "status": "operational",
        "pgvector_registered": has_vector_ext,
        "database_tables": installed_tables
    }, status=200)
