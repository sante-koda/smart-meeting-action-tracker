from django.urls import path
from apps.authentication.views import google_oauth_authenticate, media_subsystem_diagnostic_ping, initiate_meeting_analysis_job, query_meeting_analysis_status, fetch_incremental_transcript_stream

urlpatterns = [
    path('api/v1/auth/google/', google_oauth_authenticate, name='auth_google_callback'),
    path('api/v1/media/diagnostic/', media_subsystem_diagnostic_ping, name='media_diagnostic'),
    path('api/v1/grid/dispatch/', initiate_meeting_analysis_job, name='grid_dispatch'),
    path('api/v1/grid/status/<uuid:meeting_id>/', query_meeting_analysis_status, name='grid_status'),
    path('api/v1/transcript/stream/<uuid:meeting_id>/', fetch_incremental_transcript_stream, name='transcript_stream'),
]
