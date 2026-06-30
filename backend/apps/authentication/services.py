import logging
from django.db import transaction
from django.core.exceptions import PermissionDenied
from apps.authentication.models import TaskDuplicateConflict, ProjectTask, ProjectMembership, TranscriptSegment, ProjectWorkspace, ProjectTaskContextSegment

logger = logging.getLogger(__name__)


def verify_user_is_project_leader(user, project_id):
    is_leader = ProjectMembership.objects.filter(
        project_id=project_id,
        user=user,
        role='LEADER'
    ).exists()
    if not is_leader:
        raise PermissionDenied("Access Denied: Conflict resolution capabilities are restricted to Project Leaders.")


@transaction.atomic
def execute_merge_context_resolution(conflict_id, user):
    try:
        conflict = TaskDuplicateConflict.objects.select_for_update().get(id=conflict_id)
    except TaskDuplicateConflict.DoesNotExist:
        raise ValueError("Conflict record not found.")

    if conflict.status != 'PENDING':
        raise ValueError("Conflict record has already been processed.")

    verify_user_is_project_leader(user, conflict.project_id)

    target_task = conflict.existing_task

    new_lineage_entry = {
        "merged_from_proposal_title": conflict.proposed_title,
        "description_context": conflict.proposed_description,
        "resolution_timestamp": str(conflict.created_at)
    }

    current_tags = list(target_task.historical_lineage_tags) if target_task.historical_lineage_tags else []
    current_tags.append(new_lineage_entry)
    target_task.historical_lineage_tags = current_tags
    target_task.save(update_fields=['historical_lineage_tags'])

    conflict.status = 'MERGED'
    conflict.save()

    return target_task


@transaction.atomic
def execute_override_commit_resolution(conflict_id, user):
    try:
        conflict = TaskDuplicateConflict.objects.select_for_update().get(id=conflict_id)
    except TaskDuplicateConflict.DoesNotExist:
        raise ValueError("Conflict record not found.")

    if conflict.status != 'PENDING':
        raise ValueError("Conflict record has already been processed.")

    verify_user_is_project_leader(user, conflict.project_id)

    new_task = ProjectTask.objects.create(
        project=conflict.project,
        meeting=conflict.existing_task.meeting,
        title=conflict.proposed_title,
        description=conflict.proposed_description,
        kanban_column='TODO',
        status='ACTIVE',
        historical_lineage_tags=[{"origin_context": "Bypassed via Manual Conflict Portal Override Button"}]
    )

    conflict.status = 'OVERRIDDEN'
    conflict.save()

    return new_task


@transaction.atomic
def execute_deterministic_lineage_task_creation(meeting, title, description, assignees, embedding, context_segment_ids):
    """
    Deterministic Lineage Transaction Gatekeeper.
    Ensures that task creation, high-dimensional vector coordinate generation,
    and structural context segment linking either all succeed or completely roll back.
    Transcript segment IDs are validated to belong to the same meeting.
    """
    task = ProjectTask.objects.create(
        meeting=meeting,
        title=title,
        description=description,
        assignees=assignees,
        embedding=embedding,
    )

    if context_segment_ids:
        segments = TranscriptSegment.objects.filter(
            id__in=context_segment_ids,
            meeting=meeting
        )
        if not segments:
            raise ValueError("No valid transcript segments found for context mapping.")
        if len(segments) != len(context_segment_ids):
            raise ValueError("Some transcript segment IDs do not belong to this meeting.")
        for seg in segments:
            ProjectTaskContextSegment.objects.create(
                project_task=task,
                transcript_segment=seg
            )

    return task


def validate_project_tenancy(project_id, user):
    """
    Validates that the user has an active membership in the given project workspace.
    Returns the ProjectWorkspace instance if valid, raises PermissionDenied otherwise.
    """
    try:
        project = ProjectWorkspace.objects.get(id=project_id)
    except ProjectWorkspace.DoesNotExist:
        raise PermissionDenied("Project workspace not found.")

    has_access = ProjectMembership.objects.filter(
        project=project,
        user=user
    ).exists()
    if not has_access:
        raise PermissionDenied("Access denied: You are not a member of this project workspace.")

    return project
