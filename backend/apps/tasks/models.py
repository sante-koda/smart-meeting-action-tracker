import uuid
from django.db import models
from pgvector.django import VectorField
from apps.authentication.models import Project, User
from apps.meetings.models import TranscriptSegment

class ProjectTask(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='tasks')
    assignee = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='assigned_tasks')
    title = models.CharField(max_length=255)
    description = models.TextField()
    submission_attempt = models.IntegerField(default=0)

    # 384-Dimensional array footprint matching local embedding dimensions
    embedding = VectorField(dimensions=384, null=True, blank=True)

    # Explicit 3NF Junction Mapping Configuration
    context_segments = models.ManyToManyField(
        TranscriptSegment,
        db_table='tasks_projecttask_context_segments',
        related_name='associated_tasks'
    )
