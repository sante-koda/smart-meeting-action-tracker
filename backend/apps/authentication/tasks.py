import os
import time
import logging
from celery import shared_task
from django.db import transaction
from apps.meetings.models import Meeting
from apps.authentication.models import TranscriptSegment
from faster_whisper import WhisperModel

logger = logging.getLogger(__name__)

_MODEL_CACHE = None

def get_loaded_whisper_engine():
    global _MODEL_CACHE
    if _MODEL_CACHE is None:
        logger.info("Initializing local faster-whisper model into system context memory space...")
        _MODEL_CACHE = WhisperModel("tiny.en", device="cpu", compute_type="float32")
    return _MODEL_CACHE


@shared_task(bind=True)
def run_audio_transcription_pipeline(self, meeting_id_str: str, file_path_on_disk: str):
    logger.info(f"Beginning Whisper transcription routing pass for absolute path location: {file_path_on_disk}")

    if not os.path.exists(file_path_on_disk):
        logger.error(f"Target transcription source binary missing from disk arrays: {file_path_on_disk}")
        with transaction.atomic():
            meeting = Meeting.objects.select_for_update().get(id=meeting_id_str)
            meeting.processing_status = 'FAILURE'
            meeting.error_log = f"Target file absent from local block storage tracking paths: {file_path_on_disk}"
            meeting.save()
        return False

    try:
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

        return True

    except Exception as exc:
        logger.exception(f"Fatal processing exception emerged during token stream execution loops: {str(exc)}")
        with transaction.atomic():
            meeting = Meeting.objects.select_for_update().get(id=meeting_id_str)
            meeting.processing_status = 'FAILURE'
            meeting.error_log = f"Whisper pipeline processing exception: {str(exc)}"
            meeting.save()
        return False


@shared_task(bind=True, max_retries=3)
def execute_async_meeting_processing_pipeline(self, meeting_id_str: str):
    logger.info(f"Asynchronous task worker claimed execution block for meeting: {meeting_id_str}")

    with transaction.atomic():
        try:
            meeting = Meeting.objects.select_for_update().get(id=meeting_id_str)
            meeting.processing_status = 'PROCESSING'
            meeting.error_log = None
            meeting.save()
        except Meeting.DoesNotExist:
            logger.error(f"Target object definition row completely missing for lookup: {meeting_id_str}")
            return False

    try:
        time.sleep(5)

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

        raise self.retry(exc=exc, countdown=10)


@shared_task(bind=True)
def run_ai_task_extraction(self, meeting_id_str: str):
    logger.info(f"AI task extraction task started for meeting: {meeting_id_str}")
    from apps.authentication.extraction_engine import execute_structured_ai_extraction
    success = execute_structured_ai_extraction(meeting_id_str)
    if success:
        logger.info(f"AI task extraction completed for meeting: {meeting_id_str}")
    else:
        logger.warning(f"AI task extraction failed for meeting: {meeting_id_str}")
    return success
