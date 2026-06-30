# current-issues

read `context/AGENTS.md` before starting

keep changes minimal and skip if an issue has already been resolved 

## issue 1
The issue below was found during a code review. Follow the provided context and guidance below and implement a solution

## Issue description
The endpoints `trigger_ai_task_extraction_endpoint` and `fetch_extracted_tasks_by_meeting` are `AllowAny` and do not enforce per-project access control.

## Issue Context
Other meeting-related endpoints (e.g., `transcript_stream`, `query_meeting_analysis_status`) require authentication and explicitly deny access when `meeting.project != request.user.project`.

## Fix Focus Areas
- backend/apps/authentication/views.py[183-199]
 - Change permissions to `IsAuthenticated`.
 - Add the same project scoping check used elsewhere (`meeting.project != request.user.project` -> 403).
 - Consider returning 404 for non-owned meetings to reduce ID probing.
- backend/apps/authentication/urls.py[14-15]
 - No route changes required, but ensure the updated view permissions are effective.

## issue 2
The issue below was found during a code review. Follow the provided context and guidance below and implement a solution

## Issue description
The extraction engine updates `meeting.processing_status` even though that field represents the meeting’s overall processing state for other pipelines (grid/transcription). On failure it also doesn’t write anything to `meeting.error_log`.

## Issue Context
- `processing_status` is returned to clients and used by the processing monitor.
- The transcription/grid tasks explicitly set `processing_status` and populate `error_log`.

## Fix Focus Areas
- backend/apps/authentication/extraction_engine.py[90-103]
 - Stop overwriting `Meeting.processing_status` for task extraction, OR introduce a dedicated field such as `task_extraction_status` / `task_extraction_error_log`.
 - Persist exception details (either to `Meeting.error_log` if that field is intended, or to the new dedicated extraction error field).
- backend/apps/meetings/models.py[6-23]
 - If separating state, add new status/error fields and migrate accordingly.

## issue 3
The issue below was found during a code review. Follow the provided context and guidance below and implement a solution

## Issue description
The mapping creation loop can attempt to insert the same `(project_task, transcript_segment)` pair multiple times when multiple quotes match the same segment.

## Issue Context
`ProjectTaskContextSegment` enforces uniqueness on `(project_task, transcript_segment)`.

## Fix Focus Areas
- backend/apps/authentication/extraction_engine.py[73-88]
 - Track a `set()` of matched `transcript_segment_id`s per task and only create each mapping once.
 - Alternatively, use `get_or_create(...)` or `bulk_create(..., ignore_conflicts=True)`.
 - Consider parsing the bracketed index (e.g. `"[3]"`) to map deterministically and avoid fuzzy `seg.text in quote` matching.
- backend/apps/authentication/models.py[40-47]
 - Constraint is correct; fix should respect it.

## issue 4 
The issue below was found during a code review. Follow the provided context and guidance below and implement a solution

## Issue description
The new authentication migration references `meetings.meeting` but only depends on authentication migrations, leaving migration ordering undefined on a fresh database.

## Issue Context
`meetings.0001_initial` depends on `authentication.0001_initial`, so without an explicit dependency from `authentication.0005` to `meetings`, Django may schedule authentication migrations before meetings migrations.

## Fix Focus Areas
- backend/apps/authentication/migrations/0005_create_project_tasks_and_junction.py[7-9]
 - Add a dependency on the meetings app (e.g., `('meetings', '0002_add_processing_states')` or the appropriate latest).
 - (Optional) normalize `to='authentication.ProjectTask'` style to match existing generated migrations.

## issue 5 
The issue below was found during a code review. Follow the provided context and guidance below and implement a solution

## Issue description
The endpoint performs a potentially long-running network call directly in the request/response cycle.

## Issue Context
The codebase already uses Celery for long-running meeting processing (`execute_async_meeting_processing_pipeline.delay`).

## Fix Focus Areas
- backend/apps/authentication/views.py[185-191]
 - Queue extraction work to a Celery task and return `202 Accepted` with a task/status reference.
- backend/apps/authentication/extraction_engine.py[25-95]
 - Keep engine logic callable from a Celery task.
- backend/apps/authentication/tasks.py[75-110]
 - Add a new `@shared_task` for structured AI extraction (parallel to existing processing tasks).

## issue 6


## issue 7

## issue 8
