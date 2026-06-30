import uuid
from django.db import models
from django.contrib.auth.models import AbstractUser
from pgvector.django import VectorField

class Project(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)

class User(AbstractUser):
    ROLE_CHOICES = [
        ('LEADER', 'Project Leader'),
        ('MEMBER', 'Project Member'),
    ]
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, null=True, blank=True, related_name='users')
    role = models.CharField(max_length=15, choices=ROLE_CHOICES, default='MEMBER')
    google_id = models.CharField(max_length=255, null=True, blank=True, unique=True, db_index=True)

class TranscriptSegment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    meeting = models.ForeignKey('meetings.Meeting', on_delete=models.CASCADE, related_name='transcript_segments')
    start_time = models.FloatField(db_index=True)
    end_time = models.FloatField()
    speaker_label = models.CharField(max_length=64, default="SPEAKER_UNKNOWN")
    text = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['start_time']

class ProjectWorkspace(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'tenant_project_workspace'

class ProjectMembership(models.Model):
    ROLE_CHOICES = [
        ('LEADER', 'Project Leader'),
        ('MEMBER', 'Project Member'),
    ]
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(ProjectWorkspace, on_delete=models.CASCADE, related_name='memberships')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='project_roles')
    role = models.CharField(max_length=16, choices=ROLE_CHOICES)

    class Meta:
        db_table = 'tenant_project_membership'
        unique_together = ('project', 'user')

class ProjectTask(models.Model):
    KANBAN_COLUMN_CHOICES = [
        ('TODO', 'To Do'),
        ('IN_PROGRESS', 'In Progress'),
        ('DONE', 'Done'),
    ]
    STATUS_CHOICES = [
        ('ACTIVE', 'Active'),
        ('DUPLICATE_HOLD', 'Duplicate Hold'),
        ('RESOLVED_DISCARDED', 'Resolved Discarded'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    meeting = models.ForeignKey('meetings.Meeting', on_delete=models.CASCADE, related_name='tasks')
    project = models.ForeignKey(ProjectWorkspace, on_delete=models.CASCADE, null=True, related_name='tasks')
    title = models.CharField(max_length=255)
    description = models.TextField()
    assignees = models.JSONField(default=list)
    status = models.CharField(max_length=32, choices=STATUS_CHOICES, default='ACTIVE')
    kanban_column = models.CharField(max_length=16, choices=KANBAN_COLUMN_CHOICES, default='TODO')
    embedding = VectorField(dimensions=384, null=True, blank=True)
    historical_lineage_tags = models.JSONField(default=list, help_text="Stores historical transcript line hashes and origin parameters linked to this task item.")
    latest_submission_attempt = models.IntegerField(default=0, help_text="Monotonically increasing counter for tracking total historical work submissions.")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'authentication_projecttask'

class ProjectTaskContextSegment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project_task = models.ForeignKey(ProjectTask, on_delete=models.CASCADE, related_name='context_mappings')
    transcript_segment = models.ForeignKey('TranscriptSegment', on_delete=models.CASCADE, related_name='task_mappings')

    class Meta:
        db_table = 'tasks_projecttask_context_segments'
        unique_together = ('project_task', 'transcript_segment')


class TaskDuplicateConflict(models.Model):
    STATUS_CHOICES = [
        ('PENDING', 'Pending Resolution'),
        ('MERGED', 'Merged Context'),
        ('OVERRIDDEN', 'Overridden Custom'),
    ]
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey('ProjectWorkspace', on_delete=models.CASCADE, related_name='workspace_conflicts')
    existing_task = models.ForeignKey('ProjectTask', on_delete=models.CASCADE, related_name='conflicts')
    proposed_title = models.CharField(max_length=255)
    proposed_description = models.TextField()
    calculated_cosine_distance = models.FloatField()
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default='PENDING')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'tasks_duplicate_conflict'


class TaskEvidenceAttachment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    task = models.ForeignKey('ProjectTask', on_delete=models.CASCADE, related_name='evidence_attachments')
    submission_attempt = models.IntegerField()
    storage_path = models.CharField(max_length=1024, unique=True)
    original_filename = models.CharField(max_length=255)
    file_size_bytes = models.BigIntegerField()
    uploaded_by = models.ForeignKey('User', on_delete=models.PROTECT, related_name='submitted_evidences')
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'tasks_evidence_attachment'
        ordering = ['-submission_attempt']
        unique_together = ('task', 'submission_attempt')
