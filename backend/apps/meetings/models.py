import uuid
from django.db import models
from django.contrib.postgres.search import SearchVectorField
from apps.authentication.models import ProjectWorkspace

class Meeting(models.Model):
    PROCESSING_STATUS_CHOICES = [
        ('AWAITING_CONTEXT', 'AWAITING_CONTEXT'),
        ('PROCESSING', 'PROCESSING'),
        ('SUCCESS', 'SUCCESS'),
        ('FAILURE', 'FAILURE'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(ProjectWorkspace, on_delete=models.CASCADE, related_name='meetings')
    title = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)
    audio_storage_path = models.CharField(max_length=1024, blank=True, null=True, help_text="Supabase storage key for the recorded audio file")
    processing_status = models.CharField(
        max_length=32,
        choices=PROCESSING_STATUS_CHOICES,
        default='AWAITING_CONTEXT',
        db_index=True
    )
    error_log = models.TextField(blank=True, null=True)
    archived = models.BooleanField(default=False)
    archived_at = models.DateTimeField(null=True, blank=True)
    search_vector = SearchVectorField(null=True, editable=False)


