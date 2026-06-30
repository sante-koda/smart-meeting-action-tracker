from rest_framework import permissions
from apps.authentication.models import ProjectMembership

class IsProjectLeaderOrReadOnly(permissions.BasePermission):
    """
    Enforces the 'Read-Only Task Imperative for Project Members'.
    Any mutation targeting structural attributes must be issued by a registered Project LEADER.
    """
    message = "Access Denied: Project members are restricted from modifying task parameters."

    def has_permission(self, request, view):
        project_id = view.kwargs.get('project_id')
        if not project_id:
            return False

        has_membership = ProjectMembership.objects.filter(
            project_id=project_id,
            user=request.user
        ).exists()

        if request.method in permissions.SAFE_METHODS:
            return has_membership

        return has_membership and ProjectMembership.objects.filter(
            project_id=project_id,
            user=request.user,
            role='LEADER'
        ).exists()

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True

        membership_lookup = ProjectMembership.objects.filter(
            project=obj.project,
            user=request.user
        ).first()

        if not membership_lookup:
            return False

        if membership_lookup.role == 'MEMBER':
            intercepted_mutations = ['title', 'description', 'due_date', 'story_points', 'kanban_column', 'assignees']
            if any(attribute in request.data for attribute in intercepted_mutations):
                return False

        return membership_lookup.role == 'LEADER'
