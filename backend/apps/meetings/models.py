import uuid
from django.db import models
from apps.authentication.models import Project

class Meeting(models.Model):
    PROCESSING_STATUS_CHOICES = [
        ('AWAITING_CONTEXT', 'AWAITING_CONTEXT'),
        ('PROCESSING', 'PROCESSING'),
        ('SUCCESS', 'SUCCESS'),
        ('FAILURE', 'FAILURE'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='meetings')
    title = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)
    processing_status = models.CharField(
        max_length=32,
        choices=PROCESSING_STATUS_CHOICES,
        default='AWAITING_CONTEXT',
        db_index=True
    )
    error_log = models.TextField(blank=True, null=True)


