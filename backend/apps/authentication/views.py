import uuid
import logging
from django.db import transaction
from django.shortcuts import get_object_or_404, redirect
from rest_framework import serializers, viewsets, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

logger = logging.getLogger(__name__)
from apps.authentication.models import User, Project, ProjectTask, ProjectTaskContextSegment, TaskEvidenceAttachment
from apps.authentication.oauth_services import validate_google_id_token
from apps.authentication.auth_utils import set_refresh_cookie
from apps.meetings.models import Meeting
from apps.authentication.models import TranscriptSegment
from apps.authentication.tasks import execute_async_meeting_processing_pipeline
from apps.authentication.permissions import IsProjectLeaderOrReadOnly
from apps.authentication.models import ProjectWorkspace, ProjectMembership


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
        return Response({"detail": "Missing required fields: username, email, password, token."}, status=400)

    if User.objects.filter(username=username).exists():
        return Response({"detail": "Username already taken."}, status=400)
    if User.objects.filter(email=email).exists():
        return Response({"detail": "An account with this email already exists."}, status=400)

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
        project=request.user.project,
        processing_status='AWAITING_CONTEXT'
    )
    
    execute_async_meeting_processing_pipeline.delay(str(meeting.id))
    
    return Response({
        "meeting_id": str(meeting.id),
        "title": meeting.title,
        "processing_status": meeting.processing_status
    }, status=202)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def transcript_stream(request, meeting_id):
    meeting = get_object_or_404(Meeting, id=meeting_id)
    if meeting.project != request.user.project:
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
    if meeting.project != request.user.project:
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
    if meeting.project != request.user.project:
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
    if meeting.project != request.user.project:
        return Response({"detail": "Access denied."}, status=403)
    tasks_queryset = meeting.tasks.all().prefetch_related('context_mappings')
    serialized_data = ExtractedProjectTaskOutboundSerializer(tasks_queryset, many=True).data
    return Response({"meeting_id": str(meeting.id), "tasks": serialized_data}, status=200)


from django.conf import settings
from rest_framework.views import APIView
from rest_framework.parsers import MultiPartParser, FormParser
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
    if meeting.project != request.user.project:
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
    if task.meeting.project != request.user.project:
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
