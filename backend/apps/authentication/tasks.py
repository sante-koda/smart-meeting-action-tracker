import os
import time
import logging
from celery import shared_task
from django.db import transaction
from django.conf import settings
from apps.meetings.models import Meeting
from apps.authentication.models import TranscriptSegment
from apps.authentication.signals import create_notification

logger = logging.getLogger(__name__)

_MODEL_CACHE = None

def get_loaded_whisper_engine():
    global _MODEL_CACHE
    if _MODEL_CACHE is None:
        from faster_whisper import WhisperModel
        logger.info("Initializing local faster-whisper model into system context memory space...")
        _MODEL_CACHE = WhisperModel("tiny.en", device="cpu", compute_type="float32")
    return _MODEL_CACHE


@shared_task(bind=True, max_retries=3, default_retry_delay=60, acks_late=True, reject_on_worker_lost=True)
def run_audio_transcription_pipeline(self, meeting_id_str: str, file_path_on_disk: str):
    logger.info(f"Beginning Whisper transcription routing pass for absolute path location: {file_path_on_disk}")

    try:
        if not os.path.exists(file_path_on_disk):
            logger.error(f"Target transcription source binary missing from disk arrays: {file_path_on_disk}")
            with transaction.atomic():
                meeting = Meeting.objects.select_for_update().get(id=meeting_id_str)
                meeting.processing_status = 'FAILURE'
                meeting.error_log = f"Target file absent from local block storage tracking paths: {file_path_on_disk}"
                meeting.save()
            return False

        with transaction.atomic():
            meeting = Meeting.objects.select_for_update().get(id=meeting_id_str)
            meeting.processing_status = 'PROCESSING'
            meeting.save()

        whisper_engine = get_loaded_whisper_engine()

        segments_generator, info = whisper_engine.transcribe(file_path_on_disk, beam_size=5)

        logger.info(f"Audio file details analyzed: Language={info.language} Duration={info.duration}s")

        for segment in segments_generator:
            with transaction.atomic():
                TranscriptSegment.objects.create(
                    meeting_id=meeting_id_str,
                    start_time=round(segment.start, 2),
                    end_time=round(segment.end, 2),
                    speaker_label="SPEAKER_00",
                    text=segment.text.strip()
                )
            logger.debug(f"Saved chunk: [{segment.start:.2f} -> {segment.end:.2f}]: {segment.text}")

        with transaction.atomic():
            meeting = Meeting.objects.select_for_update().get(id=meeting_id_str)
            meeting.processing_status = 'SUCCESS'
            meeting.save()

        from apps.authentication.models import ProjectMembership
        members = ProjectMembership.objects.filter(project=meeting.project).select_related('user')
        for member in members:
            create_notification(
                user=member.user,
                notification_type='MEETING_COMPLETED',
                title='Meeting Processing Completed',
                message=f"Meeting '{meeting.title}' has been processed successfully.",
                project=meeting.project,
                link=f"/dashboard/transcript?meeting={meeting.id}",
            )

        return True

    except Exception as exc:
        logger.exception(f"Fatal processing exception emerged during token stream execution loops: {str(exc)}")
        try:
            raise self.retry(exc=exc, countdown=min(60 * (2 ** self.request.retries), 600))
        except self.MaxRetriesExceededError:
            with transaction.atomic():
                meeting = Meeting.objects.select_for_update().get(id=meeting_id_str)
                meeting.processing_status = 'FAILURE'
                meeting.error_log = f"Whisper pipeline processing exception: {str(exc)}"
                meeting.save()
            from apps.authentication.models import ProjectMembership
            members = ProjectMembership.objects.filter(project=meeting.project).select_related('user')
            for member in members:
                create_notification(
                    user=member.user,
                    notification_type='MEETING_FAILED',
                    title='Meeting Processing Failed',
                    message=f"Meeting '{meeting.title}' failed during transcription.",
                    project=meeting.project,
                    link=f"/dashboard/recorder",
                )
            return False
    finally:
        if file_path_on_disk and os.path.exists(file_path_on_disk):
            os.unlink(file_path_on_disk)
            logger.info(f"Cleaned up temp audio file: {file_path_on_disk}")


@shared_task(bind=True, max_retries=3)
def execute_async_meeting_processing_pipeline(self, meeting_id_str: str):
    logger.info(f"Asynchronous task worker claimed execution block for meeting: {meeting_id_str}")

    meeting = Meeting.objects.filter(id=meeting_id_str).first()
    if not meeting:
        logger.error(f"Meeting not found: {meeting_id_str}")
        return False

    temp_path = None
    try:
        if meeting.audio_storage_path:
            logger.info(f"Downloading audio from Supabase: {meeting.audio_storage_path}")
            from apps.authentication.storage_services import download_meeting_audio_to_temp
            temp_path = download_meeting_audio_to_temp(meeting.audio_storage_path)

        with transaction.atomic():
            meeting = Meeting.objects.select_for_update().get(id=meeting_id_str)
            if meeting.processing_status != 'AWAITING_CONTEXT':
                logger.info(f"Meeting {meeting_id_str} already processed or in progress; aborting duplicate pipeline")
                return True
            meeting.processing_status = 'PROCESSING'
            meeting.error_log = None
            meeting.save()

        if temp_path and os.path.exists(temp_path):
            run_audio_transcription_pipeline.delay(meeting_id_str, temp_path)
        else:
            logger.warning(f"No audio file on Supabase for meeting {meeting_id_str}; marking SUCCESS")
            with transaction.atomic():
                meeting = Meeting.objects.select_for_update().get(id=meeting_id_str)
                meeting.processing_status = 'SUCCESS'
                meeting.save()

        return True

    except Exception as exc:
        logger.error(f"Uncaught pipeline disruption surfaced on worker grid: {str(exc)}")

        with transaction.atomic():
            try:
                meeting = Meeting.objects.select_for_update().get(id=meeting_id_str)
                meeting.processing_status = 'FAILURE'
                meeting.error_log = f"Exception raised: {str(exc)}"
                meeting.save()
            except Meeting.DoesNotExist:
                logger.error(f"Meeting cannot be marked as FAILURE; row missing: {meeting_id_str}")

        try:
            from apps.authentication.models import ProjectMembership
            if meeting:
                members = ProjectMembership.objects.filter(project=meeting.project).select_related('user')
                for member in members:
                    create_notification(
                        user=member.user,
                        notification_type='MEETING_FAILED',
                        title='Meeting Processing Failed',
                        message=f"Meeting '{meeting.title}' encountered an error.",
                        project=meeting.project,
                        link=f"/dashboard/recorder",
                    )
        except Exception:
            logger.exception("Failed to send meeting failure notifications")

        raise self.retry(exc=exc, countdown=10)


@shared_task(bind=True, max_retries=3, default_retry_delay=30, acks_late=True)
def run_ai_task_extraction(self, meeting_id_str: str):
    logger.info(f"AI task extraction task started for meeting: {meeting_id_str}")
    try:
        from apps.authentication.extraction_engine import execute_structured_ai_extraction
        success = execute_structured_ai_extraction(meeting_id_str)
        if success:
            logger.info(f"AI task extraction completed for meeting: {meeting_id_str}")
        else:
            logger.warning(f"AI task extraction failed for meeting: {meeting_id_str}")
        return success
    except Exception as exc:
        logger.exception(f"AI task extraction raised exception for meeting {meeting_id_str}: {exc}")
        raise self.retry(exc=exc, countdown=min(30 * (2 ** self.request.retries), 300))


@shared_task(bind=True, max_retries=3)
def send_invitation_email_task(self, invite_id: str):
    from apps.authentication.models import ProjectInvitation
    from apps.authentication.email_service import send_invitation_email

    invite = ProjectInvitation.objects.select_related('project', 'invited_by').filter(id=invite_id).first()
    if not invite:
        logger.error(f"Invitation not found: {invite_id}")
        return False

    if invite.status != 'PENDING':
        logger.info(f"Invitation {invite_id} already {invite.status}; skipping email")
        return False

    success = send_invitation_email(
        to_email=invite.email,
        inviter_name=invite.invited_by.display_name or invite.invited_by.email or invite.invited_by.username,
        project_name=invite.project.name,
        token=str(invite.token),
    )

    if not success:
        raise self.retry(countdown=60)

    return success
