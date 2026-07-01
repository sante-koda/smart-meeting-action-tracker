import uuid
from django.db import models
from django.contrib.auth.models import AbstractUser
from django.contrib.postgres.search import SearchVectorField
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
    THEME_CHOICES = [
        ('light', 'Light'),
        ('dark', 'Dark'),
        ('system', 'System'),
    ]
    LANGUAGE_CHOICES = [
        ('en', 'English'),
        ('es', 'Spanish'),
        ('fr', 'French'),
        ('de', 'German'),
        ('pt', 'Portuguese'),
        ('ja', 'Japanese'),
        ('zh', 'Chinese'),
    ]
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, null=True, blank=True, related_name='users')
    role = models.CharField(max_length=15, choices=ROLE_CHOICES, default='MEMBER')
    google_id = models.CharField(max_length=255, null=True, blank=True, unique=True, db_index=True)
    clerk_user_id = models.CharField(max_length=255, null=True, blank=True, unique=True, db_index=True)
    avatar_url = models.URLField(max_length=1024, null=True, blank=True)
    display_name = models.CharField(max_length=255, null=True, blank=True)
    bio = models.TextField(blank=True, default='')
    timezone = models.CharField(max_length=64, blank=True, default='UTC')
    preferred_language = models.CharField(max_length=8, choices=LANGUAGE_CHOICES, default='en')
    theme = models.CharField(max_length=8, choices=THEME_CHOICES, default='system')
    default_project = models.ForeignKey('ProjectWorkspace', on_delete=models.SET_NULL, null=True, blank=True, related_name='default_for_users')
    updated_at = models.DateTimeField(auto_now=True)
    search_vector = SearchVectorField(null=True, editable=False)

class TranscriptSegment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    meeting = models.ForeignKey('meetings.Meeting', on_delete=models.CASCADE, related_name='transcript_segments')
    start_time = models.FloatField(db_index=True)
    end_time = models.FloatField()
    speaker_label = models.CharField(max_length=64, default="SPEAKER_UNKNOWN")
    text = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    search_vector = SearchVectorField(null=True, editable=False)

    class Meta:
        ordering = ['start_time']

class ProjectWorkspace(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True, default='')
    logo_url = models.URLField(max_length=1024, blank=True, default='')
    visibility = models.CharField(max_length=16, choices=[('private', 'Private'), ('public', 'Public')], default='private')
    settings = models.JSONField(default=dict, blank=True)
    archived = models.BooleanField(default=False)
    archived_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    search_vector = SearchVectorField(null=True, editable=False)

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
    archived = models.BooleanField(default=False)
    archived_at = models.DateTimeField(null=True, blank=True)
    search_vector = SearchVectorField(null=True, editable=False)

    class Meta:
        db_table = 'authentication_projecttask'

class ProjectTaskContextSegment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project_task = models.ForeignKey(ProjectTask, on_delete=models.CASCADE, related_name='context_mappings')
    transcript_segment = models.ForeignKey('TranscriptSegment', on_delete=models.CASCADE, related_name='task_mappings')

    class Meta:
        db_table = 'tasks_projecttask_context_segments'
        unique_together = ('project_task', 'transcript_segment')


class ProjectInvitation(models.Model):
    STATUS_CHOICES = [
        ('PENDING', 'Pending'),
        ('ACCEPTED', 'Accepted'),
        ('EXPIRED', 'Expired'),
        ('REVOKED', 'Revoked'),
    ]
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(ProjectWorkspace, on_delete=models.CASCADE, related_name='invitations')
    email = models.EmailField()
    invited_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sent_invitations')
    role = models.CharField(max_length=16, choices=ProjectMembership.ROLE_CHOICES)
    token = models.UUIDField(default=uuid.uuid4, unique=True, db_index=True)
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default='PENDING')
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()

    class Meta:
        db_table = 'tenant_project_invitation'

    def is_expired(self):
        from django.utils import timezone
        return self.expires_at < timezone.now()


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


class Notification(models.Model):
    NOTIFICATION_TYPES = [
        ('MEETING_COMPLETED', 'Meeting Processing Completed'),
        ('MEETING_FAILED', 'Meeting Processing Failed'),
        ('TASK_ASSIGNED', 'Task Assigned'),
        ('TASK_REASSIGNED', 'Task Reassigned'),
        ('TASK_APPROVED', 'Task Approved'),
        ('TASK_REJECTED', 'Task Rejected'),
        ('VERIFICATION_REQUESTED', 'Verification Requested'),
        ('DUPLICATE_DETECTED', 'Duplicate Task Detected'),
        ('ROLE_CHANGED', 'Project Role Changed'),
        ('MEMBER_JOINED', 'New Member Joined'),
        ('MEMBER_REMOVED', 'Member Removed'),
        ('MENTION', 'User Mentioned'),
        ('INVITATION_SENT', 'Invitation Sent'),
        ('PROJECT_UPDATED', 'Project Updated'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications')
    project = models.ForeignKey(ProjectWorkspace, on_delete=models.CASCADE, null=True, blank=True, related_name='notifications')
    notification_type = models.CharField(max_length=32, choices=NOTIFICATION_TYPES)
    title = models.CharField(max_length=255)
    message = models.TextField()
    link = models.CharField(max_length=1024, null=True, blank=True)
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'notifications_notification'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', 'is_read']),
            models.Index(fields=['user', 'project']),
        ]

    def __str__(self):
        return f"[{self.notification_type}] {self.title} — {'read' if self.is_read else 'unread'}"


class NotificationPreference(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='notification_preferences')
    email_notifications = models.BooleanField(default=True)
    in_app_notifications = models.BooleanField(default=True)
    browser_notifications = models.BooleanField(default=False)
    daily_digest = models.BooleanField(default=False)
    weekly_summary = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'notifications_preference'

    def __str__(self):
        return f"Preferences for {self.user.email}"


class AuditLog(models.Model):
    ACTION_CHOICES = [
        ('CREATE', 'Create'),
        ('UPDATE', 'Update'),
        ('DELETE', 'Delete'),
        ('LOGIN', 'Login'),
        ('INVITE', 'Invite'),
        ('PROCESS', 'Process'),
        ('EXPORT', 'Export'),
        ('VERIFY', 'Verify'),
        ('REJECT', 'Reject'),
        ('APPROVE', 'Approve'),
    ]
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='audit_logs')
    project = models.ForeignKey(ProjectWorkspace, on_delete=models.CASCADE, null=True, blank=True, related_name='audit_logs')
    action = models.CharField(max_length=16, choices=ACTION_CHOICES)
    entity_type = models.CharField(max_length=64, help_text="Model/entity name (e.g., Meeting, ProjectTask)")
    entity_id = models.CharField(max_length=255, null=True, blank=True)
    description = models.TextField(blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'analytics_audit_log'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['project', 'action']),
            models.Index(fields=['user', 'created_at']),
            models.Index(fields=['entity_type', 'entity_id']),
        ]

    def __str__(self):
        return f"[{self.action}] {self.entity_type} by {self.user_id}"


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
