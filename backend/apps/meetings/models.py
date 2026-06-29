import uuid
from django.db import models
from apps.authentication.models import Project

class Meeting(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='meetings')
    title = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)

class TranscriptSegment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    meeting = models.ForeignKey(Meeting, on_delete=models.CASCADE, related_name='segments')
    speaker_label = models.CharField(max_length=100)
    text = models.TextField()
    start_time = models.FloatField()
    end_time = models.FloatField()
