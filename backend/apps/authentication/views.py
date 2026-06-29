import uuid
from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import serializers
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from apps.authentication.models import User, Project
from apps.authentication.oauth_services import validate_google_id_token
from apps.authentication.auth_utils import set_refresh_cookie
from apps.meetings.models import Meeting
from apps.authentication.models import TranscriptSegment
from apps.authentication.tasks import execute_async_meeting_processing_pipeline


@api_view(['GET'])
@permission_classes([AllowAny])
def media_subsystem_diagnostic_ping(request):
    """
    Returns environmental parameters to verify backend configuration readiness.
    """
    return Response({
        "status": "online",
        "subsystem_scope": "client_side_transcoding_sandbox",
        "coop_header_active": True,
        "coep_header_active": True
    }, status=200)


@api_view(['POST'])
@permission_classes([AllowAny])
def google_oauth_authenticate(request):
    token_string = request.data.get("id_token")
    if not token_string:
        return Response({"detail": "Missing mandatory Google ID Token assertion string."}, status=400)

    profile_data = validate_google_id_token(token_string)

    google_email = profile_data.get("email")
    google_sub_id = profile_data.get("sub")
    first_name = profile_data.get("given_name", "")
    last_name = profile_data.get("family_name", "")

    with transaction.atomic():
        user = User.objects.filter(google_id=google_sub_id).first()

        if not user:
            if User.objects.filter(email=google_email).exists():
                return Response({"detail": "An account linked with this email address already exists."}, status=400)

            new_workspace = Project.objects.create(
                name=f"{first_name}'s Workspace" if first_name else "Personal Workspace"
            )

            user = User.objects.create_user(
                username=f"google_{google_sub_id[:12]}",
                email=google_email,
                password=str(uuid.uuid4()),
                first_name=first_name,
                last_name=last_name,
                project=new_workspace,
                role='LEADER',
                google_id=google_sub_id
            )

    refresh = RefreshToken.for_user(user)
    response = Response({
        "access": str(refresh.access_token),
        "user_id": str(user.id),
        "username": user.username,
        "project_id": str(user.project.id) if user.project else None
    }, status=200)

    return set_refresh_cookie(response, str(refresh))


@api_view(['POST'])
@permission_classes([AllowAny])
def initiate_meeting_analysis_job(request):
    """
    Instantiates an analysis tracking row, shifts state to AWAITING_CONTEXT,
    and forwards the processing load directly to the Redis background worker pool.
    """
    title = request.data.get("title", "Automated Operational Audit Sync")
    
    meeting = Meeting.objects.create(
        title=title,
        processing_status='AWAITING_CONTEXT'
    )
    
    execute_async_meeting_processing_pipeline.delay(str(meeting.id))
    
    return Response({
        "meeting_id": str(meeting.id),
        "title": meeting.title,
        "processing_status": meeting.processing_status
    }, status=202)


@api_view(['GET'])
@permission_classes([AllowAny])
def query_meeting_analysis_status(request, meeting_id):
    """
    Exposes an explicit long-polling status resolution checkpoint interface.
    """
    meeting = get_object_or_404(Meeting, id=meeting_id)
    return Response({
        "meeting_id": str(meeting.id),
        "title": meeting.title,
        "processing_status": meeting.processing_status,
        "error_log": meeting.error_log
    }, status=200)


class TranscriptSegmentOutboundSerializer(serializers.ModelSerializer):
    class Meta:
        model = TranscriptSegment
        fields = ['id', 'start_time', 'end_time', 'speaker_label', 'text', 'created_at']


@api_view(['GET'])
@permission_classes([AllowAny])
def fetch_incremental_transcript_stream(request, meeting_id):
    """
    Returns full chronological segment indices recorded for a meeting tracking reference target.
    Can be polled incrementally to stream live text sequences into the frontend layout view dashboard.
    """
    meeting = get_object_or_404(Meeting, id=meeting_id)
    segments_queryset = meeting.transcript_segments.all().order_by('start_time')

    return Response({
        "meeting_id": str(meeting.id),
        "title": meeting.title,
        "processing_status": meeting.processing_status,
        "segments": TranscriptSegmentOutboundSerializer(segments_queryset, many=True).data
    }, status=200)
