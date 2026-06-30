import uuid
from unittest.mock import patch, MagicMock
from django.test import TestCase, override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient
from apps.authentication.models import Project, User, Meeting, ProjectTask


class TaskCreateDedupEndpointTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.project = Project.objects.create(name="Test Project")
        self.user = User.objects.create_user(
            username="testuser",
            password="testpass123",
            project=self.project,
            role="LEADER"
        )
        self.meeting = Meeting.objects.create(
            title="Test Meeting",
            project=self.project,
            processing_status="SUCCESS"
        )
        self.client.force_authenticate(user=self.user)
        self.url = reverse("task_create_verify", args=[self.meeting.id])

    def test_requires_authentication(self):
        self.client.force_authenticate(user=None)
        response = self.client.post(self.url, {"title": "Test", "description": "Desc"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_denies_cross_project_access(self):
        other_project = Project.objects.create(name="Other Project")
        other_meeting = Meeting.objects.create(title="Other", project=other_project)
        url = reverse("task_create_verify", args=[other_meeting.id])
        response = self.client.post(url, {"title": "Test", "description": "Desc"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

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

        response = self.client.post(self.url, {
            "title": "Test Task",
            "description": "A test task description",
            "assignees": ["Alice"]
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
            "assignees": ["Bob"]
        }, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(response.data["is_duplicate_collision"])
        self.assertEqual(response.data["assigned_status"], "DUPLICATE_HOLD")


class TaskResolveHoldEndpointTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.project = Project.objects.create(name="Test Project")
        self.user = User.objects.create_user(
            username="testuser",
            password="testpass123",
            project=self.project,
            role="LEADER"
        )
        self.meeting = Meeting.objects.create(
            title="Test Meeting",
            project=self.project
        )
        self.task = ProjectTask.objects.create(
            meeting=self.meeting,
            title="Held Task",
            description="Held description",
            status="DUPLICATE_HOLD",
            assignees=["Alice"]
        )
        self.client.force_authenticate(user=self.user)
        self.url = reverse("task_resolve_hold", args=[self.task.id])

    def test_requires_authentication(self):
        self.client.force_authenticate(user=None)
        response = self.client.post(self.url, {"action": "FORCE_RELEASE"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_denies_cross_project_access(self):
        other_project = Project.objects.create(name="Other")
        other_user = User.objects.create_user(
            username="otheruser",
            password="testpass123",
            project=other_project,
            role="LEADER"
        )
        self.client.force_authenticate(user=other_user)
        response = self.client.post(self.url, {"action": "FORCE_RELEASE"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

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
