from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from apps.authentication.views import google_oauth_authenticate, media_subsystem_diagnostic_ping, initiate_meeting_analysis_job, query_meeting_analysis_status, invite_register, transcript_stream, trigger_ai_task_extraction_endpoint, fetch_extracted_tasks_by_meeting, register_and_deduplicate_task_endpoint, manually_resolve_duplicate_hold_state, KanbanBoardWorkspaceViewSet, ConflictMergeContextAPIView, ConflictOverrideCommitAPIView, TaskEvidenceSubmissionAPIView, EvidenceDownloadAPIView, ProjectDashboardAPIView

urlpatterns = [
    path('api/v1/auth/google/', google_oauth_authenticate, name='auth_google_callback'),
    path('api/v1/auth/token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('api/v1/auth/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('api/v1/auth/invite/register/', invite_register, name='invite_register'),
    path('api/v1/media/diagnostic/', media_subsystem_diagnostic_ping, name='media_diagnostic'),
    path('api/v1/grid/dispatch/', initiate_meeting_analysis_job, name='grid_dispatch'),
    path('api/v1/grid/status/<uuid:meeting_id>/', query_meeting_analysis_status, name='grid_status'),
    path('api/v1/transcript/stream/<uuid:meeting_id>/', transcript_stream, name='transcript_stream'),
    path('api/v1/ai/extract/<uuid:meeting_id>/', trigger_ai_task_extraction_endpoint, name='trigger_ai_extract'),
    path('api/v1/ai/tasks/<uuid:meeting_id>/', fetch_extracted_tasks_by_meeting, name='fetch_ai_tasks'),
    path('api/v1/tasks/create-verify/<uuid:meeting_id>/', register_and_deduplicate_task_endpoint, name='task_create_verify'),
    path('api/v1/tasks/resolve-hold/<uuid:task_id>/', manually_resolve_duplicate_hold_state, name='task_resolve_hold'),
    path('api/v1/projects/<uuid:project_id>/kanban/', KanbanBoardWorkspaceViewSet.as_view({'get': 'list', 'post': 'create'}), name='project_kanban_core'),
    path('api/v1/projects/<uuid:project_id>/kanban/<uuid:id>/', KanbanBoardWorkspaceViewSet.as_view({'patch': 'partial_update', 'put': 'update'}), name='project_kanban_mutate'),
    path('api/v1/tasks/conflict/<uuid:conflict_id>/merge-context/', ConflictMergeContextAPIView.as_view(), name='conflict_merge_context'),
    path('api/v1/tasks/conflict/<uuid:conflict_id>/override-commit/', ConflictOverrideCommitAPIView.as_view(), name='conflict_override_commit'),
    path('api/v1/tasks/<uuid:task_id>/submit-evidence/', TaskEvidenceSubmissionAPIView.as_view(), name='task_evidence_submission'),
    path('api/v1/evidence/<uuid:attachment_id>/download/', EvidenceDownloadAPIView.as_view(), name='evidence_download'),
    path('api/v1/projects/<uuid:project_id>/dashboard/', ProjectDashboardAPIView.as_view(), name='project_dashboard'),
]
