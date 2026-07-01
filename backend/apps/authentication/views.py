import uuid
import logging
from django.db import transaction
from django.db.models import Q, Avg, Count
from django.contrib.postgres.search import SearchQuery, SearchRank, SearchVector
from django.shortcuts import get_object_or_404, redirect
from rest_framework import serializers, viewsets, status
from rest_framework.decorators import api_view, permission_classes, parser_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

logger = logging.getLogger(__name__)
from apps.authentication.models import User, Project, ProjectTask, ProjectTaskContextSegment, TaskEvidenceAttachment
from apps.authentication.oauth_services import validate_google_id_token
from apps.authentication.auth_utils import set_refresh_cookie
from apps.meetings.models import Meeting
from apps.authentication.models import TranscriptSegment
from apps.authentication.clerk_auth import get_or_create_user_project_workspace
from apps.authentication.permissions import IsProjectLeaderOrReadOnly
from django.utils import timezone
from datetime import timedelta
from apps.authentication.models import ProjectWorkspace, ProjectMembership, ProjectInvitation, Notification, NotificationPreference, AuditLog
from apps.authentication.signals import log_audit
from apps.authentication.serializers import NotificationSerializer, NotificationPreferenceSerializer, UserProfileSerializer, UserPreferencesSerializer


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
def invite_register(request):
    username = request.data.get("username")
    email = request.data.get("email")
    password = request.data.get("password")
    token = request.data.get("token")

    if not all([username, email, password, token]):
        return Response({"detail": "Please fill in all required fields."}, status=400)

    if User.objects.filter(username=username).exists():
        return Response({"detail": "This username is already taken. Please choose another."}, status=400)
    if User.objects.filter(email=email).exists():
        return Response({"detail": "An account with this email already exists. Please sign in instead."}, status=400)

    try:
        with transaction.atomic():
            new_workspace = Project.objects.create(
                name=f"{username}'s Workspace"
            )
            user = User.objects.create_user(
                username=username,
                email=email,
                password=password,
                project=new_workspace,
                role='MEMBER'
            )
    except Exception:
        logger.exception("Registration failed for user: %s", username)
        return Response({"detail": "Registration failed due to a server error. Please try again later."}, status=500)

    return Response({"detail": "Registration successful. Please sign in."}, status=201)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def initiate_meeting_analysis_job(request):
    """
    Instantiates an analysis tracking row, shifts state to AWAITING_CONTEXT,
    and forwards the processing load directly to the Redis background worker pool.
    """
    title = request.data.get("title", "Automated Operational Audit Sync")
    
    meeting = Meeting.objects.create(
        title=title,
        project=request.user.default_project,
        processing_status='AWAITING_CONTEXT'
    )
    
    execute_async_meeting_processing_pipeline.delay(str(meeting.id))
    
    return Response({
        "meeting_id": str(meeting.id),
        "title": meeting.title,
        "processing_status": meeting.processing_status
    }, status=202)


from apps.authentication.storage_services import upload_meeting_audio

MAX_AUDIO_UPLOAD_SIZE = 100 * 1024 * 1024  # 100 MB
ALLOWED_AUDIO_MIME_TYPES = {
    'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/wave',
    'audio/webm', 'audio/ogg', 'audio/x-m4a', 'audio/mp4',
    'audio/x-wav',
}


@api_view(['POST'])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser, FormParser])
def upload_meeting_audio_endpoint(request):
    """
    Accepts an audio file upload, creates a Meeting record,
    stores the audio in Supabase Storage, and dispatches the
    async processing pipeline.
    """
    audio_file = request.FILES.get('audio_file')
    if not audio_file:
        return Response({"error": "Missing 'audio_file' in upload payload."}, status=status.HTTP_400_BAD_REQUEST)

    if audio_file.size > MAX_AUDIO_UPLOAD_SIZE:
        return Response(
            {"error": "File size exceeds the 100 MB upload limit."},
            status=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
        )

    if audio_file.content_type not in ALLOWED_AUDIO_MIME_TYPES:
        return Response(
            {"error": f"File type '{audio_file.content_type}' is not supported. Allowed types: audio/mpeg, audio/wav, audio/webm, audio/ogg."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    title = request.data.get("title", "Meeting Recording")
    project = request.user.default_project
    if project is None:
        project = get_or_create_user_project_workspace(request.user)

    meeting = Meeting.objects.create(
        title=title,
        project=project,
        processing_status='AWAITING_CONTEXT'
    )

    try:
        storage_key = upload_meeting_audio(str(meeting.id), str(project.id), audio_file)
        meeting.audio_storage_path = storage_key
        meeting.save(update_fields=['audio_storage_path'])
    except Exception:
        logger.exception("Audio upload to Supabase storage failed")
        meeting.processing_status = 'FAILURE'
        meeting.error_log = "Audio upload to storage failed."
        meeting.save()
        return Response({"error": "Audio upload to storage failed."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    execute_async_meeting_processing_pipeline.delay(str(meeting.id))

    return Response({
        "meeting_id": str(meeting.id),
        "title": meeting.title,
        "processing_status": meeting.processing_status,
        "audio_storage_path": meeting.audio_storage_path,
    }, status=status.HTTP_202_ACCEPTED)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def transcript_stream(request, meeting_id):
    meeting = get_object_or_404(Meeting, id=meeting_id)
    if not ProjectMembership.objects.filter(project=meeting.project, user=request.user).exists():
        return Response({"detail": "Access denied."}, status=403)
    segments = TranscriptSegment.objects.filter(meeting=meeting).values(
        'id', 'speaker_label', 'text', 'start_time', 'end_time'
    )
    return Response({
        "processing_status": meeting.processing_status,
        "segments": list(segments)
    }, status=200)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def query_meeting_analysis_status(request, meeting_id):
    """
    Exposes an explicit long-polling status resolution checkpoint interface.
    """
    meeting = get_object_or_404(Meeting, id=meeting_id)
    if not ProjectMembership.objects.filter(project=meeting.project, user=request.user).exists():
        return Response({"detail": "You do not have access to this meeting."}, status=403)
    return Response({
        "meeting_id": str(meeting.id),
        "title": meeting.title,
        "processing_status": meeting.processing_status,
        "error_log": meeting.error_log
    }, status=200)


class TaskLineageSegmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProjectTaskContextSegment
        fields = ['transcript_segment_id']

class ExtractedProjectTaskOutboundSerializer(serializers.ModelSerializer):
    context_segments = serializers.SerializerMethodField()

    class Meta:
        model = ProjectTask
        fields = ['id', 'title', 'description', 'assignees', 'created_at', 'context_segments']

    def get_context_segments(self, obj):
        mappings = obj.context_mappings.all()
        return [str(m.transcript_segment_id) for m in mappings]

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def trigger_ai_task_extraction_endpoint(request, meeting_id):
    meeting = get_object_or_404(Meeting, id=meeting_id)
    if not ProjectMembership.objects.filter(project=meeting.project, user=request.user).exists():
        return Response({"detail": "Access denied."}, status=403)
    from apps.authentication.tasks import run_ai_task_extraction
    run_ai_task_extraction.delay(str(meeting.id))

    return Response({
        "status": "ACCEPTED",
        "message": "AI task extraction queued for processing."
    }, status=202)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def fetch_extracted_tasks_by_meeting(request, meeting_id):
    meeting = get_object_or_404(Meeting, id=meeting_id)
    if not ProjectMembership.objects.filter(project=meeting.project, user=request.user).exists():
        return Response({"detail": "Access denied."}, status=403)
    tasks_queryset = meeting.tasks.all().prefetch_related('context_mappings')
    serialized_data = ExtractedProjectTaskOutboundSerializer(tasks_queryset, many=True).data
    return Response({"meeting_id": str(meeting.id), "tasks": serialized_data}, status=200)


from django.conf import settings
from rest_framework.views import APIView
from apps.authentication.services import execute_merge_context_resolution, execute_override_commit_resolution
from apps.authentication.storage_services import execute_version_safe_evidence_upload

from django.core.exceptions import PermissionDenied

from apps.authentication.deduplication_engine import evaluate_and_persist_agile_task
from pgvector.django import CosineDistance


class ConflictMergeContextAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, conflict_id):
        try:
            task = execute_merge_context_resolution(conflict_id, request.user)
            return Response({
                "status": "SUCCESS",
                "message": "Lineage metadata appended successfully.",
                "target_task_id": str(task.id)
        }, status=status.HTTP_200_OK)
        except PermissionDenied as pe:
            return Response({"error": str(pe)}, status=status.HTTP_403_FORBIDDEN)
        except ValueError as ve:
            return Response({"error": str(ve)}, status=status.HTTP_400_BAD_REQUEST)


class ConflictOverrideCommitAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, conflict_id):
        try:
            new_task = execute_override_commit_resolution(conflict_id, request.user)
            return Response({
                "status": "SUCCESS",
                "message": "New row bypassed and inserted into active space grid layouts.",
                "inserted_task_id": str(new_task.id)
            }, status=status.HTTP_201_CREATED)
        except PermissionDenied as pe:
            return Response({"error": str(pe)}, status=status.HTTP_403_FORBIDDEN)
        except ValueError as ve:
            return Response({"error": str(ve)}, status=status.HTTP_400_BAD_REQUEST)


class ProductionTaskVerificationPayloadSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProjectTask
        fields = ['id', 'title', 'description', 'assignees', 'status', 'created_at']


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def register_and_deduplicate_task_endpoint(request, meeting_id):
    meeting = get_object_or_404(Meeting, id=meeting_id)
    if not ProjectMembership.objects.filter(project=meeting.project, user=request.user).exists():
        return Response({"detail": "Access denied."}, status=403)

    title = request.data.get('title', '').strip()
    description = request.data.get('description', '').strip()
    assignees = request.data.get('assignees', [])

    if not title:
        return Response({"error": "title is required."}, status=400)
    if not description:
        return Response({"error": "description is required."}, status=400)
    if not isinstance(assignees, list):
        return Response({"error": "assignees must be a list."}, status=400)

    task, is_duplicate = evaluate_and_persist_agile_task(str(meeting.id), title, description, assignees)

    response_payload = {
        "task_id": str(task.id),
        "is_duplicate_collision": is_duplicate,
        "assigned_status": task.status
    }

    if is_duplicate and task.embedding:
        conflicting_item = ProjectTask.objects.filter(
            meeting_id=meeting.id,
            status='ACTIVE'
        ).exclude(
            id=task.id
        ).annotate(
            dist=CosineDistance('embedding', task.embedding)
        ).order_by('dist').first()

        if conflicting_item:
            response_payload["conflicting_match"] = {
                "id": str(conflicting_item.id),
                "title": conflicting_item.title,
                "description": conflicting_item.description,
                "calculated_distance": float(conflicting_item.dist)
            }

    return Response(response_payload, status=201)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def manually_resolve_duplicate_hold_state(request, task_id):
    task = get_object_or_404(ProjectTask, id=task_id)
    if not ProjectMembership.objects.filter(project=task.meeting.project, user=request.user).exists():
        return Response({"detail": "Access denied."}, status=403)

    if task.status != 'DUPLICATE_HOLD':
        return Response({"error": "Task is not in DUPLICATE_HOLD state."}, status=400)

    resolution_strategy = request.data.get('action', '').strip().upper()

    if resolution_strategy == 'FORCE_RELEASE':
        task.status = 'ACTIVE'
        task.save()
        return Response({"status": "SUCCESS", "message": "Task released to project boards successfully."})

    elif resolution_strategy == 'DISCARD':
        task.status = 'RESOLVED_DISCARDED'
        task.save()
        return Response({"status": "SUCCESS", "message": "Duplicate task reference removed from workspace pools."})

    return Response({"error": "Unsupported action. Use 'FORCE_RELEASE' or 'DISCARD'."}, status=400)


class ProjectTaskKanbanSerializer(serializers.ModelSerializer):
    column = serializers.CharField(source='kanban_column')

    class Meta:
        model = ProjectTask
        fields = ['id', 'title', 'description', 'assignees', 'status', 'column', 'created_at']

class KanbanBoardWorkspaceViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsProjectLeaderOrReadOnly]
    serializer_class = ProjectTaskKanbanSerializer
    lookup_field = 'id'

    def get_queryset(self):
        project_id = self.kwargs.get('project_id')
        return ProjectTask.objects.filter(project_id=project_id, status='ACTIVE')

    def list(self, request, project_id=None):
        project = get_object_or_404(ProjectWorkspace, id=project_id)
        tasks = self.get_queryset()
        serializer = self.get_serializer(tasks, many=True)

        membership = ProjectMembership.objects.filter(project=project, user=request.user).first()
        resolved_role = membership.role if membership else "MEMBER"

        return Response({
            "project_id": str(project.id),
            "project_name": project.name,
            "user_context_role": resolved_role,
            "tasks": serializer.data
        }, status=status.HTTP_200_OK)

    def perform_create(self, serializer):
        project_id = self.kwargs.get('project_id')
        project = get_object_or_404(ProjectWorkspace, id=project_id)
        meeting_id = self.request.data.get('meeting_id')
        if not meeting_id:
            raise serializers.ValidationError({"meeting_id": "meeting_id is required for task creation."})
        meeting = get_object_or_404(Meeting, id=meeting_id)
        serializer.save(project=project, meeting=meeting)

    def perform_update(self, serializer):
        serializer.save()


MAX_EVIDENCE_UPLOAD_SIZE = 25 * 1024 * 1024  # 25 MB
ALLOWED_EVIDENCE_MIME_TYPES = {
    'image/jpeg', 'image/png', 'image/gif', 'image/webp',
    'application/pdf', 'text/plain', 'application/zip',
    'application/x-zip-compressed',
}


class TaskEvidenceSubmissionAPIView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, task_id):
        file_payload = request.FILES.get('evidence_file')
        if not file_payload:
            return Response({"error": "Missing parameter data payload: 'evidence_file' required."}, status=status.HTTP_400_BAD_REQUEST)

        if file_payload.size > MAX_EVIDENCE_UPLOAD_SIZE:
            return Response(
                {"error": "File size exceeds the 25 MB upload limit. Please select a smaller file."},
                status=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            )

        if file_payload.content_type not in ALLOWED_EVIDENCE_MIME_TYPES:
            return Response(
                {"error": f"File type '{file_payload.content_type}' is not supported. Allowed types: JPEG, PNG, GIF, WebP, PDF, TXT, ZIP."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            task = ProjectTask.objects.get(id=task_id)

            has_access = ProjectMembership.objects.filter(project_id=task.project_id, user=request.user).exists()
            if not has_access:
                return Response({"error": "Unauthorized identity frame context detected."}, status=status.HTTP_403_FORBIDDEN)

            attachment = execute_version_safe_evidence_upload(task_id, file_payload, request.user)

            return Response({
                "status": "SUCCESS",
                "message": f"Artifact written to space as tracking level version v{attachment.submission_attempt}.",
                "submission_attempt": attachment.submission_attempt,
                "storage_path": attachment.storage_path,
                "original_filename": attachment.original_filename,
            }, status=status.HTTP_201_CREATED)

        except ProjectTask.DoesNotExist:
            return Response({"error": "Target tracking entity could not be verified."}, status=status.HTTP_404_NOT_FOUND)
        except Exception:
            logger.exception("Evidence upload failed with unexpected error")
            return Response({"error": "An internal server error occurred. Please try again later."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class EvidenceDownloadAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, attachment_id):
        attachment = get_object_or_404(TaskEvidenceAttachment, id=attachment_id)
        task = attachment.task
        has_access = ProjectMembership.objects.filter(project_id=task.project_id, user=request.user).exists()
        if not has_access:
            return Response({"error": "Access denied."}, status=status.HTTP_403_FORBIDDEN)

        public_base = settings.SUPABASE_STORAGE_PUBLIC_URL.rstrip('/')
        download_url = f"{public_base}/{attachment.storage_path}"
        return redirect(download_url)


from apps.authentication.services import validate_project_tenancy


class ProjectDashboardAPIView(APIView):
    """
    Multi-Tenant Project Core Endpoint.
    Validates project tenancy and returns core Kanban board state and
    meeting media records for the authenticated user's session.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request, project_id):
        try:
            project = validate_project_tenancy(project_id, request.user)
        except PermissionDenied as e:
            return Response({"error": str(e)}, status=status.HTTP_403_FORBIDDEN)

        membership = ProjectMembership.objects.filter(
            project=project,
            user=request.user
        ).first()
        resolved_role = membership.role if membership else "MEMBER"

        tasks = ProjectTask.objects.filter(
            project_id=project_id,
            status='ACTIVE'
        ).order_by('created_at')

        member_project_ids = list(
            User.objects.filter(
                project_roles__project=project
            ).values_list('project_id', flat=True).distinct()
        )
        meetings = Meeting.objects.filter(
            project_id__in=member_project_ids
        ).order_by('-created_at')[:20]

        task_serializer = ProjectTaskKanbanSerializer(tasks, many=True)

        return Response({
            "project_id": str(project.id),
            "project_name": project.name,
            "user_context_role": resolved_role,
            "tasks": task_serializer.data,
            "recent_meetings": [
                {
                    "id": str(m.id),
                    "title": m.title,
                    "processing_status": m.processing_status,
                    "created_at": m.created_at.isoformat(),
                }
                for m in meetings
            ],
        }, status=status.HTTP_200_OK)


class InviteCreateSerializer(serializers.Serializer):
    email = serializers.EmailField()
    role = serializers.ChoiceField(choices=['LEADER', 'MEMBER'])


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_invitation(request, project_id):
    project = get_object_or_404(ProjectWorkspace, id=project_id)

    membership = ProjectMembership.objects.filter(project=project, user=request.user).first()
    if not membership or membership.role != 'LEADER':
        return Response({"error": "Only project leaders can send invitations."}, status=status.HTTP_403_FORBIDDEN)

    serializer = InviteCreateSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    email = serializer.validated_data['email']
    role = serializer.validated_data['role']

    if ProjectInvitation.objects.filter(project=project, email=email, status='PENDING').exists():
        return Response({"error": "A pending invitation already exists for this email."}, status=status.HTTP_409_CONFLICT)

    existing_user = User.objects.filter(email=email).first()
    if existing_user:
        existing_membership = ProjectMembership.objects.filter(project=project, user=existing_user).first()
        if existing_membership:
            return Response({"error": "This user is already a member of this workspace."}, status=status.HTTP_409_CONFLICT)

    invite = ProjectInvitation.objects.create(
        project=project,
        email=email,
        invited_by=request.user,
        role=role,
        expires_at=timezone.now() + timedelta(days=7),
    )

    from apps.authentication.tasks import send_invitation_email_task
    send_invitation_email_task.delay(str(invite.id))

    return Response({
        "id": str(invite.id),
        "email": invite.email,
        "role": invite.role,
        "status": invite.status,
        "created_at": invite.created_at.isoformat(),
        "expires_at": invite.expires_at.isoformat(),
    }, status=status.HTTP_201_CREATED)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def list_invitations(request, project_id):
    project = get_object_or_404(ProjectWorkspace, id=project_id)

    membership = ProjectMembership.objects.filter(project=project, user=request.user).first()
    if not membership or membership.role != 'LEADER':
        return Response({"error": "Only project leaders can view invitations."}, status=status.HTTP_403_FORBIDDEN)

    invites = ProjectInvitation.objects.filter(project=project).order_by('-created_at')

    return Response({
        "invitations": [
            {
                "id": str(inv.id),
                "email": inv.email,
                "role": inv.role,
                "status": inv.status,
                "created_at": inv.created_at.isoformat(),
                "expires_at": inv.expires_at.isoformat(),
            }
            for inv in invites
        ]
    }, status=status.HTTP_200_OK)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def revoke_invitation(request, project_id, invite_id):
    project = get_object_or_404(ProjectWorkspace, id=project_id)

    membership = ProjectMembership.objects.filter(project=project, user=request.user).first()
    if not membership or membership.role != 'LEADER':
        return Response({"error": "Only project leaders can revoke invitations."}, status=status.HTTP_403_FORBIDDEN)

    invite = get_object_or_404(ProjectInvitation, id=invite_id, project=project)
    if invite.status != 'PENDING':
        return Response({"error": f"Cannot revoke an invitation with status '{invite.status}'."}, status=status.HTTP_400_BAD_REQUEST)

    invite.status = 'REVOKED'
    invite.save(update_fields=['status'])

    return Response({"status": "REVOKED"}, status=status.HTTP_200_OK)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_members(request, project_id):
    project = get_object_or_404(ProjectWorkspace, id=project_id)

    membership = ProjectMembership.objects.filter(project=project, user=request.user).first()
    if not membership:
        return Response({"error": "Access denied."}, status=status.HTTP_403_FORBIDDEN)

    members = ProjectMembership.objects.filter(project=project).select_related('user')

    return Response({
        "members": [
            {
                "id": str(m.user.id),
                "email": m.user.email,
                "display_name": m.user.display_name or m.user.username,
                "avatar_url": m.user.avatar_url,
                "role": m.role,
            }
            for m in members
        ],
        "user_context_role": membership.role,
    }, status=status.HTTP_200_OK)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def accept_invitation(request):
    token = request.data.get("token", "").strip()

    if not token:
        return Response({"error": "Token is required."}, status=status.HTTP_400_BAD_REQUEST)

    try:
        invite = ProjectInvitation.objects.select_related('project').get(token=token)
    except ProjectInvitation.DoesNotExist:
        return Response({"error": "Invalid invitation token."}, status=status.HTTP_404_NOT_FOUND)

    if invite.status == 'ACCEPTED':
        return Response({"error": "This invitation has already been accepted."}, status=status.HTTP_409_CONFLICT)

    if invite.status == 'REVOKED':
        return Response({"error": "This invitation has been revoked."}, status=status.HTTP_410_GONE)

    if invite.is_expired():
        invite.status = 'EXPIRED'
        invite.save(update_fields=['status'])
        return Response({"error": "This invitation has expired."}, status=status.HTTP_410_GONE)

    user_email = request.user.email
    if user_email.lower() != invite.email.lower():
        return Response({
            "error": "This invitation was sent to a different email address.",
            "invited_email": invite.email,
        }, status=status.HTTP_403_FORBIDDEN)

    existing_membership = ProjectMembership.objects.filter(project=invite.project, user=request.user).first()
    if existing_membership:
        invite.status = 'ACCEPTED'
        invite.save(update_fields=['status'])
        return Response({
            "message": "You are already a member of this workspace.",
            "project_id": str(invite.project.id),
            "project_name": invite.project.name,
            "role": existing_membership.role,
        }, status=status.HTTP_200_OK)

    with transaction.atomic():
        ProjectMembership.objects.create(
            project=invite.project,
            user=request.user,
            role=invite.role,
        )
        invite.status = 'ACCEPTED'
        invite.save(update_fields=['status'])

    return Response({
        "message": "Invitation accepted successfully.",
        "project_id": str(invite.project.id),
        "project_name": invite.project.name,
        "role": invite.role,
    }, status=status.HTTP_200_OK)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def list_notifications(request):
    project_id = request.query_params.get('project_id')
    notifications = Notification.objects.filter(user=request.user)
    if project_id:
        notifications = notifications.filter(project_id=project_id)
    page = int(request.query_params.get('page', 1))
    page_size = int(request.query_params.get('page_size', 50))
    start = (page - 1) * page_size
    end = start + page_size
    notifications = notifications[start:end]
    serializer = NotificationSerializer(notifications, many=True)
    return Response(serializer.data)


@api_view(['GET'])
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def unread_notification_count(request):
    count = Notification.objects.filter(user=request.user, is_read=False).count()
    return Response({"unread_count": count})


@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def mark_notification_read(request, notification_id):
    notification = get_object_or_404(Notification, id=notification_id, user=request.user)
    notification.is_read = True
    notification.save(update_fields=['is_read'])
    return Response({"status": "read"})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def mark_all_notifications_read(request):
    updated = Notification.objects.filter(user=request.user, is_read=False).update(is_read=True)
    return Response({"status": "all_read", "count": updated})


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_notification(request, notification_id):
    notification = get_object_or_404(Notification, id=notification_id, user=request.user)
    notification.delete()
    return Response({"status": "deleted"}, status=status.HTTP_204_NO_CONTENT)


@api_view(['GET', 'PUT'])
@permission_classes([IsAuthenticated])
def notification_preferences(request):
    prefs, created = NotificationPreference.objects.get_or_create(user=request.user)
    if request.method == 'GET':
        serializer = NotificationPreferenceSerializer(prefs)
        return Response(serializer.data)
    serializer = NotificationPreferenceSerializer(prefs, data=request.data, partial=True)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def activity_feed(request):
    project_id = request.query_params.get('project_id')
    notifications = Notification.objects.filter(user=request.user)
    if project_id:
        notifications = notifications.filter(project_id=project_id)
    notifications = notifications[:100]
    serializer = NotificationSerializer(notifications, many=True)
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def global_search(request):
    query = request.query_params.get('q', '').strip()
    search_type = request.query_params.get('type', '')
    project_id = request.query_params.get('project_id')
    status_filter = request.query_params.get('status')
    limit = int(request.query_params.get('limit', 10))

    if not query:
        return Response({"results": []})

    search_query = SearchQuery(query, config='english')
    results = {}

    user_project_ids = list(
        ProjectMembership.objects.filter(user=request.user)
        .values_list('project_id', flat=True)
    )

    def apply_project_scope(qs):
        if project_id:
            return qs.filter(project_id=project_id)
        return qs.filter(project_id__in=user_project_ids)

    if not search_type or search_type == 'projects':
        qs = ProjectWorkspace.objects.all()
        if project_id:
            qs = qs.filter(id=project_id)
        elif user_project_ids:
            qs = qs.filter(id__in=user_project_ids)
        qs = qs.annotate(
            rank=SearchRank('search_vector', search_query)
        ).filter(search_vector=search_query).order_by('-rank')[:limit]
        results['projects'] = [
            {"id": str(p.id), "name": p.name, "rank": round(p.rank, 4)}
            for p in qs
        ]

    if not search_type or search_type == 'meetings':
        qs = Meeting.objects.all()
        qs = apply_project_scope(qs)
        qs = qs.annotate(
            rank=SearchRank('search_vector', search_query)
        ).filter(search_vector=search_query).order_by('-rank')[:limit]
        results['meetings'] = [
            {
                "id": str(m.id), "title": m.title,
                "project_id": str(m.project_id),
                "processing_status": m.processing_status,
                "rank": round(m.rank, 4),
            }
            for m in qs
        ]

    if not search_type or search_type == 'transcripts':
        qs = TranscriptSegment.objects.filter(meeting__project_id__in=user_project_ids)
        if project_id:
            qs = qs.filter(meeting__project_id=project_id)
        if status_filter:
            qs = qs.filter(meeting__processing_status=status_filter)
        qs = qs.annotate(
            rank=SearchRank('search_vector', search_query)
        ).filter(search_vector=search_query).order_by('-rank')[:limit]
        results['transcripts'] = [
            {
                "id": str(t.id), "text": t.text[:200],
                "speaker_label": t.speaker_label,
                "start_time": t.start_time,
                "end_time": t.end_time,
                "meeting_id": str(t.meeting_id),
                "rank": round(t.rank, 4),
            }
            for t in qs
        ]

    if not search_type or search_type == 'tasks':
        qs = ProjectTask.objects.all()
        qs = apply_project_scope(qs)
        if status_filter:
            qs = qs.filter(status=status_filter)
        qs = qs.annotate(
            rank=SearchRank('search_vector', search_query)
        ).filter(search_vector=search_query).order_by('-rank')[:limit]
        results['tasks'] = [
            {
                "id": str(t.id), "title": t.title,
                "description": t.description[:200],
                "status": t.status,
                "kanban_column": t.kanban_column,
                "project_id": str(t.project_id) if t.project_id else None,
                "rank": round(t.rank, 4),
            }
            for t in qs
        ]

    if not search_type or search_type == 'members':
        qs = User.objects.filter(
            project_roles__project_id__in=user_project_ids
        ).distinct()
        if project_id:
            qs = qs.filter(project_roles__project_id=project_id)
        qs = qs.annotate(
            rank=SearchRank('search_vector', search_query)
        ).filter(search_vector=search_query).order_by('-rank')[:limit]
        results['members'] = [
            {
                "id": str(u.id), "username": u.username,
                "email": u.email,
                "display_name": u.display_name,
                "avatar_url": u.avatar_url,
                "rank": round(u.rank, 4),
            }
            for u in qs
        ]

    return Response({"query": query, "results": results})


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def analytics_dashboard(request):
    project_id = request.query_params.get('project_id')
    user_project_ids = list(
        ProjectMembership.objects.filter(user=request.user)
        .values_list('project_id', flat=True)
    )
    target_ids = [project_id] if project_id else user_project_ids

    meetings = Meeting.objects.filter(project_id__in=target_ids)
    tasks = ProjectTask.objects.filter(project_id__in=target_ids)
    members = ProjectMembership.objects.filter(project_id__in=target_ids)
    audits = AuditLog.objects.filter(project_id__in=target_ids)
    segments = TranscriptSegment.objects.filter(meeting__project_id__in=target_ids)

    total_meetings = meetings.count()
    total_tasks = tasks.count()
    completed_tasks = tasks.filter(status='ACTIVE', kanban_column='DONE').count()
    pending_tasks = tasks.filter(kanban_column='TODO').count()
    in_progress_tasks = tasks.filter(kanban_column='IN_PROGRESS').count()
    overdue_tasks = pending_tasks  # approximation
    avg_meeting_duration = segments.aggregate(avg=Avg('end_time'))['avg'] or 0
    duplicate_count = tasks.filter(status='DUPLICATE_HOLD').count()
    member_count = members.distinct().count()
    storage_used = Meeting.objects.filter(
        project_id__in=target_ids
    ).exclude(audio_storage_path__isnull=True).count()

    return Response({
        "total_projects": len(target_ids),
        "total_meetings": total_meetings,
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "pending_tasks": pending_tasks,
        "in_progress_tasks": in_progress_tasks,
        "overdue_tasks": overdue_tasks,
        "avg_meeting_duration_seconds": round(avg_meeting_duration, 2),
        "duplicate_tasks": duplicate_count,
        "member_count": member_count,
        "storage_used_mb": storage_used,
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def analytics_charts(request):
    project_id = request.query_params.get('project_id')
    user_project_ids = list(
        ProjectMembership.objects.filter(user=request.user)
        .values_list('project_id', flat=True)
    )
    target_ids = [project_id] if project_id else user_project_ids

    from django.db.models.functions import TruncDate
    from django.db.models import Count

    tasks_by_day = (
        ProjectTask.objects.filter(project_id__in=target_ids)
        .annotate(date=TruncDate('created_at'))
        .values('date')
        .annotate(count=Count('id'))
        .order_by('date')[:30]
    )

    meetings_by_day = (
        Meeting.objects.filter(project_id__in=target_ids)
        .annotate(date=TruncDate('created_at'))
        .values('date')
        .annotate(count=Count('id'))
        .order_by('date')[:30]
    )

    tasks_by_status = (
        ProjectTask.objects.filter(project_id__in=target_ids)
        .values('status')
        .annotate(count=Count('id'))
    )

    tasks_by_column = (
        ProjectTask.objects.filter(project_id__in=target_ids)
        .values('kanban_column')
        .annotate(count=Count('id'))
    )

    return Response({
        "tasks_completed_over_time": [
            {"date": str(e['date']), "count": e['count']} for e in tasks_by_day
        ],
        "meeting_frequency": [
            {"date": str(e['date']), "count": e['count']} for e in meetings_by_day
        ],
        "tasks_by_status": [
            {"status": e['status'], "count": e['count']} for e in tasks_by_status
        ],
        "tasks_by_column": [
            {"column": e['kanban_column'], "count": e['count']} for e in tasks_by_column
        ],
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def analytics_audit_logs(request):
    project_id = request.query_params.get('project_id')
    action = request.query_params.get('action')
    entity = request.query_params.get('entity')
    limit = int(request.query_params.get('limit', 50))

    user_project_ids = list(
        ProjectMembership.objects.filter(user=request.user)
        .values_list('project_id', flat=True)
    )

    qs = AuditLog.objects.filter(project_id__in=user_project_ids)
    if project_id:
        qs = qs.filter(project_id=project_id)
    if action:
        qs = qs.filter(action=action)
    if entity:
        qs = qs.filter(entity_type=entity)

    logs = qs.select_related('user').order_by('-created_at')[:limit]
    return Response([
        {
            "id": str(log.id),
            "user_email": log.user.email if log.user else None,
            "user_display": log.user.display_name if log.user else None,
            "action": log.action,
            "entity_type": log.entity_type,
            "entity_id": log.entity_id,
            "description": log.description,
            "metadata": log.metadata,
            "created_at": log.created_at.isoformat(),
        }
        for log in logs
    ])


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def export_report(request):
    fmt = request.query_params.get('format', 'json').lower()
    report_type = request.query_params.get('type', 'tasks').lower()
    download = request.query_params.get('download', 'false').lower() == 'true'
    project_id = request.query_params.get('project_id')

    user_project_ids = list(
        ProjectMembership.objects.filter(user=request.user)
        .values_list('project_id', flat=True)
    )
    target_ids = [project_id] if project_id else user_project_ids

    import csv, io, json
    from django.http import HttpResponse

    if report_type == 'tasks':
        qs = ProjectTask.objects.filter(project_id__in=target_ids).values(
            'id', 'title', 'status', 'kanban_column', 'created_at'
        )
        data = list(qs)
        filename = "tasks_report"
    elif report_type == 'meetings':
        qs = Meeting.objects.filter(project_id__in=target_ids).values(
            'id', 'title', 'processing_status', 'created_at'
        )
        data = list(qs)
        filename = "meetings_report"
    elif report_type == 'audit':
        qs = AuditLog.objects.filter(project_id__in=target_ids).values(
            'id', 'action', 'entity_type', 'description', 'created_at'
        )
        data = list(qs)
        filename = "audit_report"
    elif report_type == 'members':
        members_data = ProjectMembership.objects.filter(project_id__in=target_ids).select_related('user')
        data = [
            {"email": m.user.email, "role": m.role, "project": m.project.name}
            for m in members_data
        ]
        filename = "members_report"
    else:
        return Response({"error": "Invalid report type"}, status=400)

    log_audit(
        user=request.user,
        action='EXPORT',
        entity_type='Report',
        description=f"Exported {report_type} report as {fmt}",
        project=ProjectWorkspace.objects.filter(id__in=target_ids).first(),
    )

    if not download:
        return Response({"data": data, "format": fmt, "filename": filename, "count": len(data)})

    if fmt == 'csv':
        output = io.StringIO()
        if data:
            writer = csv.DictWriter(output, fieldnames=data[0].keys())
            writer.writeheader()
            writer.writerows(data)
        content = output.getvalue()
        response = HttpResponse(content, content_type='text/csv')
        response['Content-Disposition'] = f'attachment; filename="{filename}.csv"'
        return response
    else:
        response = HttpResponse(json.dumps(data, default=str), content_type='application/json')
        response['Content-Disposition'] = f'attachment; filename="{filename}.json"'
        return response


@api_view(['GET', 'PUT'])
@permission_classes([IsAuthenticated])
def user_profile(request):
    if request.method == 'GET':
        serializer = UserProfileSerializer(request.user)
        return Response(serializer.data)

    serializer = UserProfileSerializer(request.user, data=request.data, partial=True)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'PUT'])
@permission_classes([IsAuthenticated])
def user_preferences(request):
    if request.method == 'GET':
        serializer = UserPreferencesSerializer(request.user)
        return Response(serializer.data)

    serializer = UserPreferencesSerializer(request.user, data=request.data, partial=True)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


def _toggle_archive(model_class, id_field, id_value, user, action):
    instance = get_object_or_404(model_class, **{id_field: id_value})
    from django.utils import timezone
    if action == 'archive':
        instance.archived = True
        instance.archived_at = timezone.now()
    elif action == 'restore':
        instance.archived = False
        instance.archived_at = None
    instance.save(update_fields=['archived', 'archived_at'])
    return instance


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def archive_item(request):
    entity_type = request.data.get('type')
    entity_id = request.data.get('id')
    action = request.data.get('action', 'archive')

    if not entity_type or not entity_id:
        return Response({"error": "type and id required"}, status=400)

    if action not in ('archive', 'restore'):
        return Response({"error": "action must be archive or restore"}, status=400)

    model_map = {
        'project': (ProjectWorkspace, 'id'),
        'meeting': (Meeting, 'id'),
        'task': (ProjectTask, 'id'),
    }

    if entity_type not in model_map:
        return Response({"error": f"Unknown type: {entity_type}"}, status=400)

    model_class, id_field = model_map[entity_type]
    instance = _toggle_archive(model_class, id_field, entity_id, request.user, action)

    log_audit(
        user=request.user,
        action='UPDATE',
        entity_type=entity_type.capitalize(),
        entity_id=entity_id,
        project=getattr(instance, 'project', None),
        description=f"{action}d {entity_type}: {getattr(instance, 'name', getattr(instance, 'title', str(entity_id)))}",
    )

    return Response({
        "status": action,
        "type": entity_type,
        "id": entity_id,
        "archived": instance.archived,
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def archived_items(request):
    entity_type = request.query_params.get('type')
    user_project_ids = list(
        ProjectMembership.objects.filter(user=request.user)
        .values_list('project_id', flat=True)
    )

    results = {}
    types_to_query = [entity_type] if entity_type else ['project', 'meeting', 'task']

    if 'project' in types_to_query:
        qs = ProjectWorkspace.objects.filter(id__in=user_project_ids, archived=True)
        results['projects'] = [
            {"id": str(p.id), "name": p.name, "archived_at": p.archived_at.isoformat() if p.archived_at else None}
            for p in qs
        ]

    if 'meeting' in types_to_query:
        qs = Meeting.objects.filter(project_id__in=user_project_ids, archived=True)
        results['meetings'] = [
            {"id": str(m.id), "title": m.title, "project_id": str(m.project_id), "archived_at": m.archived_at.isoformat() if m.archived_at else None}
            for m in qs
        ]

    if 'task' in types_to_query:
        qs = ProjectTask.objects.filter(project_id__in=user_project_ids, archived=True)
        results['tasks'] = [
            {"id": str(t.id), "title": t.title, "project_id": str(t.project_id) if t.project_id else None, "archived_at": t.archived_at.isoformat() if t.archived_at else None}
            for t in qs
        ]

    return Response(results)


@api_view(['GET', 'PUT'])
@permission_classes([IsAuthenticated])
def project_settings(request, project_id):
    project = get_object_or_404(ProjectWorkspace, id=project_id)
    membership = ProjectMembership.objects.filter(project=project, user=request.user).first()
    if not membership:
        return Response({"error": "Not a member of this project"}, status=403)

    if request.method == 'GET':
        return Response({
            "id": str(project.id),
            "name": project.name,
            "description": project.description,
            "logo_url": project.logo_url,
            "visibility": project.visibility,
            "settings": project.settings,
        })

    is_leader = membership.role == 'LEADER'
    allowed_fields = ['name', 'description', 'logo_url']
    if is_leader:
        allowed_fields.extend(['visibility', 'settings'])

    updated = False
    for field in allowed_fields:
        if field in request.data:
            setattr(project, field, request.data[field])
            updated = True

    if updated:
        project.save()
    return Response({
        "id": str(project.id),
        "name": project.name,
        "description": project.description,
        "logo_url": project.logo_url,
        "visibility": project.visibility,
        "settings": project.settings,
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def list_projects(request):
    memberships = ProjectMembership.objects.filter(user=request.user).select_related('project')
    if not memberships:
        get_or_create_user_project_workspace(request.user)
        memberships = ProjectMembership.objects.filter(user=request.user).select_related('project')
    return Response([
        {
            "id": str(m.project.id),
            "name": m.project.name,
            "role": m.role,
            "description": m.project.description,
            "logo_url": m.project.logo_url,
        }
        for m in memberships
    ])


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def list_all_tasks(request):
    user_project_ids = list(
        ProjectMembership.objects.filter(user=request.user)
        .values_list('project_id', flat=True)
    )
    qs = ProjectTask.objects.filter(project_id__in=user_project_ids).order_by('-created_at')
    return Response([
        {
            "id": str(t.id),
            "title": t.title,
            "description": t.description,
            "assignees": t.assignees,
            "status": t.status,
            "kanban_column": t.kanban_column,
            "project_id": str(t.project_id) if t.project_id else None,
            "created_at": t.created_at.isoformat() if t.created_at else None,
        }
        for t in qs
    ])


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def list_user_meetings(request):
    workspace_ids = list(
        ProjectMembership.objects.filter(user=request.user)
        .values_list('project_id', flat=True)
    )
    project_id = request.query_params.get('project_id')
    if project_id:
        qs = Meeting.objects.filter(project_id=project_id)
    elif workspace_ids:
        qs = Meeting.objects.filter(project_id__in=workspace_ids)
    else:
        qs = Meeting.objects.none()
    qs = qs.order_by('-created_at')
    return Response([
        {
            "id": str(m.id),
            "title": m.title,
            "project_id": str(m.project_id) if m.project_id else None,
            "processing_status": m.processing_status,
            "created_at": m.created_at.isoformat() if m.created_at else None,
        }
        for m in qs
    ])
