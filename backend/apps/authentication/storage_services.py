import os
import tempfile
import logging
import shutil
from pathlib import Path
from django.conf import settings
from django.db import transaction
from apps.authentication.models import ProjectTask, TaskEvidenceAttachment

logger = logging.getLogger(__name__)

AUDIO_BUCKET = 'smat-audio'

LOCAL_STORAGE_ROOT = Path(settings.BASE_DIR) / 'local_storage'


def _supabase_configured():
    return bool(settings.SUPABASE_STORAGE_S3_ENDPOINT and settings.SUPABASE_STORAGE_ACCESS_KEY and settings.SUPABASE_STORAGE_SECRET_KEY)


def get_supabase_s3_client():
    """Initializes a thread-safe connection to the Supabase S3-compatible object storage infrastructure."""
    import boto3
    from botocore.config import Config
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
    Falls back to local disk when Supabase is not configured or unreachable.
    """
    with transaction.atomic():
        task = ProjectTask.objects.select_for_update().get(id=task_id)
        next_attempt = task.latest_submission_attempt + 1
        clean_base_filename = os.path.basename(file_obj.name).replace(" ", "_")
        structured_storage_key = f"projects/{task.project_id}/tasks/{task.id}/sub_v{next_attempt}_{clean_base_filename}"
        task.latest_submission_attempt = next_attempt
        task.save(update_fields=['latest_submission_attempt'])

    uploaded = False
    if _supabase_configured():
        try:
            s3_client = get_supabase_s3_client()
            s3_client.upload_fileobj(
                file_obj,
                settings.SUPABASE_STORAGE_BUCKET_NAME,
                structured_storage_key,
                ExtraArgs={"ContentType": getattr(file_obj, 'content_type', None) or "application/octet-stream"}
            )
            uploaded = True
        except Exception:
            logger.warning("Supabase unavailable, falling back to local storage", exc_info=True)
            file_obj.seek(0)

    if not uploaded:
        local_path = LOCAL_STORAGE_ROOT / structured_storage_key
        local_path.parent.mkdir(parents=True, exist_ok=True)
        with open(local_path, 'wb+') as f:
            shutil.copyfileobj(file_obj, f)

    evidence_record = TaskEvidenceAttachment.objects.create(
        task_id=task_id,
        submission_attempt=next_attempt,
        storage_path=structured_storage_key,
        original_filename=clean_base_filename,
        file_size_bytes=file_obj.size,
        uploaded_by=user_profile
    )

    return evidence_record


def upload_meeting_audio(meeting_id, project_id, file_obj):
    """
    Uploads a recorded meeting audio file to Supabase storage.
    Falls back to local disk when Supabase is not configured or unreachable.
    Path pattern: projects/{project_id}/meetings/{meeting_id}.mp3
    """
    clean_filename = os.path.basename(file_obj.name).replace(" ", "_")
    if not clean_filename.lower().endswith('.mp3'):
        clean_filename = f"{meeting_id}.mp3"
    storage_key = f"projects/{project_id}/meetings/{clean_filename}"

    if _supabase_configured():
        try:
            s3_client = get_supabase_s3_client()
            s3_client.upload_fileobj(
                file_obj,
                AUDIO_BUCKET,
                storage_key,
                ExtraArgs={"ContentType": file_obj.content_type or "audio/mpeg"}
            )
            logger.info(f"Audio uploaded to Supabase: {AUDIO_BUCKET}/{storage_key}")
            return storage_key
        except Exception:
            logger.warning("Supabase unavailable, falling back to local storage", exc_info=True)
            file_obj.seek(0)

    local_path = LOCAL_STORAGE_ROOT / storage_key
    local_path.parent.mkdir(parents=True, exist_ok=True)
    with open(local_path, 'wb+') as f:
        shutil.copyfileobj(file_obj, f)
    logger.info(f"Audio stored locally: {local_path}")

    return storage_key


def download_meeting_audio_to_temp(storage_key):
    """
    Downloads a meeting audio file from Supabase storage to a temporary local file.
    Falls back to local disk when Supabase is not configured or unreachable.
    Returns the absolute path to the temp file.
    """
    if _supabase_configured():
        try:
            s3_client = get_supabase_s3_client()
            tmp = tempfile.NamedTemporaryFile(delete=False, suffix='.mp3')
            s3_client.download_fileobj(AUDIO_BUCKET, storage_key, tmp)
            tmp_path = tmp.name
            tmp.close()
            logger.info(f"Audio downloaded from Supabase to temp path: {tmp_path}")
            return tmp_path
        except Exception:
            logger.warning("Supabase download failed, trying local storage", exc_info=True)

    local_path = LOCAL_STORAGE_ROOT / storage_key
    if not local_path.exists():
        raise FileNotFoundError(f"Audio not found at {local_path}")
    return str(local_path)
