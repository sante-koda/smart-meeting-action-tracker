import os
import logging
from typing import List
from pydantic import BaseModel, Field
import instructor
from openai import OpenAI
from django.db import transaction
from apps.meetings.models import Meeting
from apps.authentication.models import TranscriptSegment, ProjectTask, ProjectTaskContextSegment

logger = logging.getLogger(__name__)

class TaskExtractionSchema(BaseModel):
    title: str = Field(description="A concise, high-impact agile task summary title.")
    description: str = Field(description="Detailed scope parameters, execution criteria, and definitions of done.")
    assignees: List[str] = Field(default=[], description="Explicit names or identifiers of individuals assigned to this item.")
    supporting_quote_strings: List[str] = Field(
        default=[],
        description="Verbatim text snippets from the transcript that directly justify the creation of this task."
    )

class MeetingAgilePayloadSchema(BaseModel):
    tasks: List[TaskExtractionSchema] = Field(default=[], description="A list of structural agile tasks discovered within the text payload context.")

def execute_structured_ai_extraction(meeting_id_str: str) -> bool:
    logger.info(f"Starting structured AI task extraction for meeting entry context reference: {meeting_id_str}")

    base_client = OpenAI(api_key=os.environ.get("OPENAI_API_KEY", "mock-placeholder-key"))
    instructor_client = instructor.from_openai(base_client)

    try:
        meeting = Meeting.objects.get(id=meeting_id_str)
        segments = list(meeting.transcript_segments.all().order_by('start_time'))

        if not segments:
            logger.warning(f"No transcript database segments found for meeting reference: {meeting_id_str}")
            return False

        context_block_lines = []
        for index, seg in enumerate(segments):
            context_block_lines.append(f"[{index}] {seg.speaker_label}: {seg.text}")

        compiled_transcript_context = "\n".join(context_block_lines)

        system_instruction_prompt = (
            "You are an enterprise-grade agile project manager assistant entity.\n"
            "Analyze the meeting transcript text blocks provided below and extract clear, actionable tasks.\n"
            "For each task, provide a descriptive title, a detailed description, and a list of assignees.\n"
            "You must provide verbatim quotes in the supporting_quote_strings field to justify each task.\n"
            "Include the matching bracketed array prefix integer index (e.g. '[3]') inside the quote text "
            "so the engine can safely map the task back to its underlying database segment model instance."
        )

        extracted_payload: MeetingAgilePayloadSchema = instructor_client.chat.completions.create(
            model="gpt-4o-mini",
            response_model=MeetingAgilePayloadSchema,
            messages=[
                {"role": "system", "content": system_instruction_prompt},
                {"role": "user", "content": f"Source Transcript Context Text Block:\n{compiled_transcript_context}"}
            ],
            temperature=0.0
        )

        with transaction.atomic():
            for task_data in extracted_payload.tasks:
                task_record = ProjectTask.objects.create(
                    meeting=meeting,
                    title=task_data.title,
                    description=task_data.description,
                    assignees=task_data.assignees
                )

                matched_segment_ids = set()
                for quote in task_data.supporting_quote_strings:
                    for idx, seg in enumerate(segments):
                        if f"[{idx}]" in quote or seg.text in quote:
                            if seg.id not in matched_segment_ids:
                                ProjectTaskContextSegment.objects.create(
                                    project_task=task_record,
                                    transcript_segment=seg
                                )
                                matched_segment_ids.add(seg.id)
                            break

                if not matched_segment_ids and segments:
                    ProjectTaskContextSegment.objects.create(
                        project_task=task_record,
                        transcript_segment=segments[0]
                    )

        logger.info(f"AI Task Extraction Engine completed successfully for meeting context: {meeting_id_str}")
        return True

    except Exception as exc:
        logger.exception(f"An unhandled structural exception occurred during data extraction processing loops: {str(exc)}")
        try:
            with transaction.atomic():
                meeting = Meeting.objects.get(id=meeting_id_str)
                meeting.error_log = (meeting.error_log or '') + f"\nAI Extraction error: {str(exc)}"
                meeting.save()
        except Exception:
            pass
        return False
