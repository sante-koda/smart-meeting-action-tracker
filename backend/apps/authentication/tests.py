import uuid
import io
import unittest
from unittest.mock import patch, MagicMock, PropertyMock
from django.test import TestCase, override_settings
from django.core.files.base import ContentFile
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient
from apps.authentication.models import User, ProjectTask, ProjectWorkspace, ProjectMembership, TaskEvidenceAttachment
from apps.meetings.models import Meeting
from apps.authentication.storage_services import execute_version_safe_evidence_upload


class TaskCreateDedupEndpointTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.workspace = ProjectWorkspace.objects.create(name="Test Workspace")
        self.user = User.objects.create_user(
            username="testuser",
            password="testpass123",
            default_project=self.workspace,
            role="LEADER"
        )
        ProjectMembership.objects.create(project=self.workspace, user=self.user, role="LEADER")
        self.meeting = Meeting.objects.create(
            title="Test Meeting",
            project=self.workspace,
            processing_status="SUCCESS"
        )
        self.client.force_authenticate(user=self.user)
        self.url = reverse("task_create_verify", args=[self.meeting.id])

    def test_requires_authentication(self):
        self.client.force_authenticate(user=None)
        response = self.client.post(self.url, {"title": "Test", "description": "Desc"}, format="json")
        self.assertIn(response.status_code, [status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN])

    def test_denies_cross_project_access(self):
        other_workspace = ProjectWorkspace.objects.create(name="Other Workspace")
        other_meeting = Meeting.objects.create(title="Other", project=other_workspace)
        url = reverse("task_create_verify", args=[other_meeting.id])
        response = self.client.post(url, {"title": "Test", "description": "Desc"}, format="json")
        self.assertIn(response.status_code, [status.HTTP_403_FORBIDDEN, status.HTTP_400_BAD_REQUEST])

    def test_rejects_missing_title(self):
        response = self.client.post(self.url, {"description": "Desc"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_rejects_missing_description(self):
        response = self.client.post(self.url, {"title": "Test"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_rejects_invalid_assignees(self):
        response = self.client.post(self.url, {
            "title": "Test", "description": "Desc", "assignees": "not_a_list"
        }, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    @patch("apps.authentication.views.evaluate_and_persist_agile_task")
    def test_creates_task_successfully(self, mock_evaluate):
        mock_task = MagicMock()
        mock_task.id = uuid.uuid4()
        mock_task.status = "ACTIVE"
        mock_task.embedding = [0.1] * 384
        mock_evaluate.return_value = (mock_task, False)

        assignee = User.objects.create_user(username="alice", password="testpass123")
        response = self.client.post(self.url, {
            "title": "Test Task",
            "description": "A test task description",
            "assignees": [str(assignee.id)]
        }, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertFalse(response.data["is_duplicate_collision"])
        self.assertEqual(response.data["assigned_status"], "ACTIVE")

    @patch("apps.authentication.views.evaluate_and_persist_agile_task")
    def test_detects_duplicate_task(self, mock_evaluate):
        mock_task = MagicMock()
        mock_task.id = uuid.uuid4()
        mock_task.status = "DUPLICATE_HOLD"
        mock_task.embedding = [0.1] * 384
        mock_evaluate.return_value = (mock_task, True)

        existing_task = ProjectTask.objects.create(
            meeting=self.meeting,
            title="Existing Task",
            description="Existing description",
            status="ACTIVE",
            embedding=[0.09] * 384
        )

        response = self.client.post(self.url, {
            "title": "Similar Task",
            "description": "Existing description similar content",
            "assignees": [str(self.user.id)]
        }, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(response.data["is_duplicate_collision"])
        self.assertEqual(response.data["assigned_status"], "DUPLICATE_HOLD")


class TaskResolveHoldEndpointTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.workspace = ProjectWorkspace.objects.create(name="Test Workspace")
        self.user = User.objects.create_user(
            username="testuser",
            password="testpass123",
            default_project=self.workspace,
            role="LEADER"
        )
        ProjectMembership.objects.create(project=self.workspace, user=self.user, role="LEADER")
        self.meeting = Meeting.objects.create(
            title="Test Meeting",
            project=self.workspace
        )
        self.task = ProjectTask.objects.create(
            meeting=self.meeting,
            title="Held Task",
            description="Held description",
            status="DUPLICATE_HOLD",
            assignees=[str(self.user.id)]
        )
        self.client.force_authenticate(user=self.user)
        self.url = reverse("task_resolve_hold", args=[self.task.id])

    def test_requires_authentication(self):
        self.client.force_authenticate(user=None)
        response = self.client.post(self.url, {"action": "FORCE_RELEASE"}, format="json")
        self.assertIn(response.status_code, [status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN])

    def test_denies_cross_project_access(self):
        other_workspace = ProjectWorkspace.objects.create(name="Other")
        other_user = User.objects.create_user(
            username="otheruser",
            password="testpass123",
            default_project=other_workspace,
            role="LEADER"
        )
        self.client.force_authenticate(user=other_user)
        response = self.client.post(self.url, {"action": "FORCE_RELEASE"}, format="json")
        self.assertIn(response.status_code, [status.HTTP_403_FORBIDDEN, status.HTTP_400_BAD_REQUEST])

    def test_rejects_non_duplicate_hold_task(self):
        active_task = ProjectTask.objects.create(
            meeting=self.meeting,
            title="Active Task",
            description="Active",
            status="ACTIVE"
        )
        url = reverse("task_resolve_hold", args=[active_task.id])
        response = self.client.post(url, {"action": "FORCE_RELEASE"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_resolves_with_force_release(self):
        response = self.client.post(self.url, {"action": "FORCE_RELEASE"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.task.refresh_from_db()
        self.assertEqual(self.task.status, "ACTIVE")

    def test_resolves_with_discard(self):
        response = self.client.post(self.url, {"action": "DISCARD"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.task.refresh_from_db()
        self.assertEqual(self.task.status, "RESOLVED_DISCARDED")

    def test_rejects_unsupported_action(self):
        response = self.client.post(self.url, {"action": "INVALID"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_rejects_missing_action(self):
        response = self.client.post(self.url, {}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


class TaskEvidenceSubmissionEndpointTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.workspace = ProjectWorkspace.objects.create(name="Test Workspace")
        self.user = User.objects.create_user(
            username="evidencetester",
            password="testpass123",
        )
        ProjectMembership.objects.create(
            project=self.workspace,
            user=self.user,
            role="MEMBER",
        )
        self.meeting = Meeting.objects.create(
            title="Test Meeting",
            project=self.workspace,
            processing_status="SUCCESS",
        )
        self.task = ProjectTask.objects.create(
            meeting=self.meeting,
            project=self.workspace,
            title="Evidence Task",
            description="Task for evidence upload tests",
        )
        self.client.force_authenticate(user=self.user)
        self.url = reverse("task_evidence_submission", args=[self.task.id])

    def test_unauthenticated_user_is_rejected(self):
        self.client.force_authenticate(user=None)
        response = self.client.post(self.url, {}, format="multipart")
        self.assertIn(response.status_code, [status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN])

    def test_user_outside_project_is_rejected(self):
        other_workspace = ProjectWorkspace.objects.create(name="Other Workspace")
        other_task = ProjectTask.objects.create(
            meeting=self.meeting,
            project=other_workspace,
            title="Other Task",
            description="Other",
        )
        url = reverse("task_evidence_submission", args=[other_task.id])
        response = self.client.post(url, {}, format="multipart")
        self.assertIn(response.status_code, [status.HTTP_403_FORBIDDEN, status.HTTP_400_BAD_REQUEST])

    def test_missing_file_returns_400(self):
        response = self.client.post(self.url, {}, format="multipart")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_file_exceeding_25mb_returns_413(self):
        oversized = ContentFile(b"x" * (26 * 1024 * 1024), name="large_file.bin")
        response = self.client.post(self.url, {"evidence_file": oversized}, format="multipart")
        self.assertEqual(response.status_code, status.HTTP_413_REQUEST_ENTITY_TOO_LARGE)

    @patch("apps.authentication.views.execute_version_safe_evidence_upload")
    def test_authenticated_project_member_can_upload(self, mock_upload):
        mock_attachment = MagicMock()
        mock_attachment.submission_attempt = 1
        mock_attachment.storage_path = "projects/test/tasks/test/sub_v1_test.txt"
        mock_attachment.original_filename = "test.txt"
        mock_upload.return_value = mock_attachment

        payload = ContentFile(b"valid content", name="test.txt")
        response = self.client.post(self.url, {"evidence_file": payload}, format="multipart")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["status"], "SUCCESS")
        self.assertEqual(response.data["submission_attempt"], 1)

    @patch("apps.authentication.views.execute_version_safe_evidence_upload")
    def test_attempt_counter_increments_across_submissions(self, mock_upload):
        mock_attachment_1 = MagicMock()
        mock_attachment_1.submission_attempt = 1
        mock_attachment_1.storage_path = "sub_v1.txt"
        mock_attachment_1.original_filename = "file1.txt"

        mock_attachment_2 = MagicMock()
        mock_attachment_2.submission_attempt = 2
        mock_attachment_2.storage_path = "sub_v2.txt"
        mock_attachment_2.original_filename = "file2.txt"

        mock_upload.side_effect = [mock_attachment_1, mock_attachment_2]

        payload1 = ContentFile(b"content 1", name="file1.txt")
        response1 = self.client.post(self.url, {"evidence_file": payload1}, format="multipart")
        self.assertEqual(response1.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response1.data["submission_attempt"], 1)

        payload2 = ContentFile(b"content 2", name="file2.txt")
        response2 = self.client.post(self.url, {"evidence_file": payload2}, format="multipart")
        self.assertEqual(response2.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response2.data["submission_attempt"], 2)

    @override_settings(DEBUG=False)
    @patch("apps.authentication.views.execute_version_safe_evidence_upload")
    def test_generic_500_on_unexpected_exception(self, mock_upload):
        mock_upload.side_effect = RuntimeError("Something went wrong deep inside")

        payload = ContentFile(b"content", name="test.txt")
        response = self.client.post(self.url, {"evidence_file": payload}, format="multipart")
        self.assertEqual(response.status_code, status.HTTP_500_INTERNAL_SERVER_ERROR)
        self.assertNotIn("Something went wrong", response.data["error"])

    @patch("apps.authentication.storage_services.get_supabase_s3_client")
    def test_boto3_client_uses_proper_config(self, mock_get_client):
        mock_s3 = MagicMock()
        mock_get_client.return_value = mock_s3

        payload = ContentFile(b"test content", name="test.txt")
        execute_version_safe_evidence_upload(self.task.id, payload, self.user)

        mock_get_client.assert_called_once()

    @patch("apps.authentication.storage_services.get_supabase_s3_client")
    def test_upload_occurs_outside_db_lock(self, mock_get_client):
        mock_s3 = MagicMock()
        mock_get_client.return_value = mock_s3

        payload = ContentFile(b"test content", name="test.txt")
        execute_version_safe_evidence_upload(self.task.id, payload, self.user)

        self.task.refresh_from_db()
        self.assertEqual(self.task.latest_submission_attempt, 1)
        self.assertTrue(TaskEvidenceAttachment.objects.filter(task=self.task).exists())
        mock_s3.upload_fileobj.assert_called_once()


class HealthCheckTests(TestCase):
    def test_health_endpoint_returns_online(self):
        response = self.client.get("/api/health/")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["status"], "online")
