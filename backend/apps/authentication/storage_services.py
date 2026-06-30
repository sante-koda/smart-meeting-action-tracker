import os
import boto3
from django.conf import settings
from django.db import transaction
from apps.authentication.models import ProjectTask, TaskEvidenceAttachment

def get_supabase_s3_client():
    """Initializes a thread-safe connection to the Supabase S3-compatible object storage infrastructure."""
    return boto3.client(
        's3',
        endpoint_url=settings.SUPABASE_STORAGE_S3_ENDPOINT,
        aws_access_key_id=settings.SUPABASE_STORAGE_ACCESS_KEY,
        aws_secret_access_key=settings.SUPABASE_STORAGE_SECRET_KEY,
        region_name=settings.SUPABASE_STORAGE_REGION,
        config=boto3.session.Config(signature_version='s3v4')
    )

def execute_version_safe_evidence_upload(task_id, file_obj, user_profile):
    """
    Increments task attempt metrics under atomic transaction locks and saves 
    unalterable proof-of-work files directly to Supabase object containers.
    """
    with transaction.atomic():
        # Enforce pessimistic lock structures on rows to eliminate split-second upload state conflicts
        task = ProjectTask.objects.select_for_update().get(id=task_id)
        
        # Calculate next incremental value parameters
        next_attempt = task.latest_submission_attempt + 1
        
        # Sanitize file name properties securely
        clean_base_filename = os.path.basename(file_obj.name).replace(" ", "_")
        
        # Build path using requested format matching Section 3 target rules
        structured_storage_key = f"projects/{task.project_id}/tasks/{task.id}/sub_v{next_attempt}_{clean_base_filename}"
        
        # Instantiate object stream upload sequences using standard S3 APIs
        s3_client = get_supabase_s3_client()
        
        # Stream file payload directly to storage provider bucket
        s3_client.upload_fileobj(
            file_obj,
            settings.SUPABASE_STORAGE_BUCKET_NAME,
            structured_storage_key,
            ExtraArgs={"ContentType": file_obj.content_type or "application/octet-stream"}
        )
        
        # Commit updated tracking parameters back to PostgreSQL data spaces
        task.latest_submission_attempt = next_attempt
        task.save()
        
        # Create unalterable tracking records inside log models
        evidence_record = TaskEvidenceAttachment.objects.create(
            task=task,
            submission_attempt=next_attempt,
            storage_path=structured_storage_key,
            original_filename=clean_base_filename,
            file_size_bytes=file_obj.size,
            uploaded_by=user_profile
        )
        
        return evidence_record
