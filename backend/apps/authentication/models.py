import uuid
from django.db import models
from django.contrib.auth.models import AbstractUser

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
