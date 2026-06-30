import os
import logging
import boto3
from botocore.config import Config
from django.conf import settings
from django.db import transaction
from apps.authentication.models import ProjectTask, TaskEvidenceAttachment

logger = logging.getLogger(__name__)


def get_supabase_s3_client():
    """Initializes a thread-safe connection to the Supabase S3-compatible object storage infrastructure."""
    return boto3.client(
        's3',
        endpoint_url=settings.SUPABASE_STORAGE_S3_ENDPOINT,
        aws_access_key_id=settings.SUPABASE_STORAGE_ACCESS_KEY,
        aws_secret_access_key=settings.SUPABASE_STORAGE_SECRET_KEY,
        region_name=settings.SUPABASE_STORAGE_REGION,
        config=Config(signature_version='s3v4')
    )


def execute_version_safe_evidence_upload(task_id, file_obj, user_profile):
    """
    Atomically reserves the next attempt number, uploads to object storage
    outside the database lock, then records the attachment.
    """
    with transaction.atomic():
        task = ProjectTask.objects.select_for_update().get(id=task_id)
        next_attempt = task.latest_submission_attempt + 1
        clean_base_filename = os.path.basename(file_obj.name).replace(" ", "_")
        structured_storage_key = f"projects/{task.project_id}/tasks/{task.id}/sub_v{next_attempt}_{clean_base_filename}"
        task.latest_submission_attempt = next_attempt
        task.save(update_fields=['latest_submission_attempt'])

    s3_client = get_supabase_s3_client()
    s3_client.upload_fileobj(
        file_obj,
        settings.SUPABASE_STORAGE_BUCKET_NAME,
        structured_storage_key,
        ExtraArgs={"ContentType": file_obj.content_type or "application/octet-stream"}
    )

    evidence_record = TaskEvidenceAttachment.objects.create(
        task_id=task_id,
        submission_attempt=next_attempt,
        storage_path=structured_storage_key,
        original_filename=clean_base_filename,
        file_size_bytes=file_obj.size,
        uploaded_by=user_profile
    )

    return evidence_record
