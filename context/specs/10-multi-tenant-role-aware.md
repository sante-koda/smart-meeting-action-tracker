# Functional Specification: Unit 10 — Multi-Tenant Role-Aware Kanban Interface

read `context/AGENTS.md` before starting

## 1. Goal

Construct a multi-tenant agile workspace dashboard that dynamically alters its available interface and feature sets based on Role-Based Access Control (RBAC) classifications. The feature ensures that users designated as a `LEADER` possess unrestricted structural modification privileges, while users classified as a `MEMBER` view a locked, completely read-only execution matrix.

---

## 2. Design

### 2.1 Interface & Aesthetic Token Architecture

The Kanban interface uses the high-contrast editorial layout style established in the platform token parameters:

* **Primary Framework Canvas Background:** `#faf9f5` (Warm Cream Canvas)
* **Surface Layout Partition Containment Elements:** `#ffffff` (Deepest base compartment) with structural outlines set to `1px solid #e3e2df`
* **Primary Typography Hierarchy Block Color:** `#121414` (Deep Matte Ink)
* **Visual Kanban Columns Grid Layout:** Three distinct vertical structural lanes spanning uniform flex columns:
1. **TO DO Lane** — Boundary indicator mapped with clear neutral label flags.
2. **IN PROGRESS Lane** — Highlights active operations using clean spacing structures.
3. **DONE Lane** — Suppressed layout layout rendering showing resolved item records.



### 2.2 Interactive Behavioural Permutations by Identity Context

* **`LEADER` Layout Mode:** Structural action items (e.g., card movement triggers, creation dialog forms, parameter drop-down components) are completely active. Column mutation targets present interactive focus states using sharp outline strokes (`1px solid #121414`).
* **`MEMBER` Layout Mode:** All drag mechanics are globally decoupled from event handlers. Custom forms, input elements, text fields, and stage selector buttons receive explicit HTML `disabled` attributes. Interaction state cursors map directly to `cursor: not-allowed`, and visual card containers display subtle visual opacity transformations to represent locked data parameters.

---

## 3. Implementation

### 3.1 Schema Adjustment / Database Configuration Modification

Introduce structural tracking attributes to map multi-tenant team context access levels and task position parameters inside the PostgreSQL layer.

1. Create the structural database migration file at `backend/apps/authentication/migrations/0008_add_kanban_columns_and_membership_rbac.py`:

```python
from django.db import migrations, models
import django.db.models.deletion
import uuid

class Migration(migrations.Migration):

    dependencies = [
        ('authentication', '0007_add_vector_embeddings_to_project_tasks'),
    ]

    operations = [
        # Establish a Multi-Tenant Project table structure if not yet explicitly instantiated
        migrations.CreateModel(
            name='ProjectWorkspace',
            fields=[
                ('id', models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)),
                ('name', models.CharField(max_length=255)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
            ],
            options={
                'db_table': 'tenant_project_workspace',
            },
        ),
        # Define Project Membership table mappings to track specific user assignment states
        migrations.CreateModel(
            name='ProjectMembership',
            fields=[
                ('id', models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)),
                ('role', models.CharField(choices=[('LEADER', 'Project Leader'), ('MEMBER', 'Project Member')], max_length=16)),
                ('project', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='memberships', to='authentication.projectworkspace')),
                ('user', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='authentication.user')), # References the primary system User model
            ],
            options={
                'db_table': 'tenant_project_membership',
                'unique_together': {('project', 'user')},
            },
        ),
        # Add Kanban structural alignment parameters to ProjectTask mapping layouts
        migrations.AddField(
            model_name='projecttask',
            name='kanban_column',
            field=models.CharField(choices=[('TODO', 'To Do'), ('IN_PROGRESS', 'In Progress'), ('DONE', 'Done')], default='TODO', max_length=16),
        ),
        migrations.AddField(
            model_name='projecttask',
            name='project',
            field=models.ForeignKey(null=True, on_delete=django.db.models.deletion.CASCADE, related_name='tasks', to='authentication.projectworkspace'),
        ),
    ]

```

2. Update model specifications inside `backend/apps/authentication/models.py`:

```python
import uuid
from django.db import models
from django.contrib.auth import get_user_model

User = get_user_model()

class ProjectWorkspace(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'tenant_project_workspace'

class ProjectMembership(models.Model):
    ROLE_CHOICES = [
        ('LEADER', 'Project Leader'),
        ('MEMBER', 'Project Member'),
    ]
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(ProjectWorkspace, on_delete=models.CASCADE, related_name='memberships')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='project_roles')
    role = models.CharField(max_length=16, choices=ROLE_CHOICES)

    class Meta:
        db_table = 'tenant_project_membership'
        unique_together = ('project', 'user')

```

### 3.2 Native Backend Logic Implementation

Construct defensive validation layer permissions to check tenant interaction limits prior to saving execution datasets.

1. Implement the permission enforcement rules within `backend/apps/authentication/permissions.py`:

```python
from rest_framework import permissions
from apps.authentication.models import ProjectMembership

class IsProjectLeaderOrReadOnly(permissions.BasePermission):
    """
    Enforces the 'Read-Only Task Imperative for Project Members'.
    Any mutation targeting structural attributes must be issued by a registered Project LEADER.
    """
    message = "Access Denied: Project members are restricted from modifying task parameters."

    def has_permission(self, request, view):
        # Allow open read processing routes unconditionally for validated context tokens
        if request.method in permissions.SAFE_METHODS:
            return True
        
        # Enforce lookup checks on active path arguments for POST operations
        project_id = request.data.get('project_id') or view.kwargs.get('project_id')
        if not project_id:
            return False
            
        return ProjectMembership.objects.filter(
            project_id=project_id,
            user=request.user,
            role='LEADER'
        ).exists()

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True

        # Intercept and block modification attempts from standard members
        membership_lookup = ProjectMembership.objects.filter(
            project=obj.project,
            user=request.user
        ).first()

        if not membership_lookup:
            return False

        if membership_lookup.role == 'MEMBER':
            # Block incoming modifications targeting core task configurations
            intercepted_mutations = ['title', 'description', 'kanban_column', 'assignees']
            if any(attribute in request.data for attribute in intercepted_mutations):
                return False

        return membership_lookup.role == 'LEADER'

```

### 3.3 REST Endpoint / WebSocket Channel Construction

Expose the multitenant Kanban board state payload parameters and accept updates controlled by RBAC layers.

1. Build endpoint logic definitions inside `backend/apps/authentication/views.py`:

```python
from rest_framework import viewsets, status
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404
from apps.authentication.models import ProjectTask, ProjectWorkspace, ProjectMembership
from apps.authentication.permissions import IsProjectLeaderOrReadOnly
from rest_framework.serializers import ModelSerializer, CharField

class ProjectTaskKanbanSerializer(ModelSerializer):
    column = CharField(source='kanban_column')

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
        
        # Resolve request user execution context configurations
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
        serializer.save(project=project)

```

2. Map routing systems configuration metrics in `backend/apps/authentication/urls.py`:

```python
from django.urls import path
from apps.authentication.views import KanbanBoardWorkspaceViewSet

urlpatterns = [
    path('api/v1/projects/<uuid:project_id>/kanban/', KanbanBoardWorkspaceViewSet.as_view({'get': 'list', 'post': 'create'}), name='project_kanban_core'),
    path('api/v1/projects/<uuid:project_id>/kanban/<uuid:id>/', KanbanBoardWorkspaceViewSet.as_view({'patch': 'partial_update', 'put': 'update'}), name='project_kanban_mutate'),
]

```

### 3.4 Frontend Interface Creation & Immediate Matrix Integration

Nest the interface architecture within the sub-route directory framework.

1. Implement the presentation canvas and state manager at `frontend/src/app/dashboard/page.tsx`:

```tsx
"use client";

import React, { useState, useEffect } from "react";
import { Layers, Lock, Unlock, UserCheck, AlertOctagon, HelpCircle, FileText } from "lucide-react";

interface KanbanTaskItem {
  id: string;
  title: string;
  description: string;
  assignees: string[];
  column: "TODO" | "IN_PROGRESS" | "DONE";
}

export default function KanbanDashboardPage() {
  const mockProjectId = "7ba29bb2-1264-4e9b-9c31-97b77b76402f"; 
  const [currentRole, setCurrentRole] = useState<"LEADER" | "MEMBER">("LEADER");
  const [tasks, setTasks] = useState<KanbanTaskItem[]>([
    { id: "1", title: "Review server firewalls", description: "Audit edge parameter rules.", assignees: ["Asante"], column: "TODO" },
    { id: "2", title: "Implement pgvector pipeline", description: "Set up high dimensional distance thresholds.", assignees: ["Asante"], column: "IN_PROGRESS" },
    { id: "3", title: "Design login interface layout", description: "Refactor existing operational tokens.", assignees: ["UX Team"], column: "DONE" }
  ]);

  const [isMutating, setIsMutating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const triggerColumnTransition = async (taskId: string, targetColumn: "TODO" | "IN_PROGRESS" | "DONE") => {
    if (currentRole === "MEMBER") {
      setErrorMessage("Client-side Lockout Validation Check: Drag and drop action cancelled for Project Members.");
      return;
    }

    setIsMutating(true);
    setErrorMessage(null);

    // Optimistically update frontend application states
    const previousTaskMatrixState = [...tasks];
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, column: targetColumn } : t));

    try {
      const response = await fetch(`http://localhost:8000/api/v1/projects/${mockProjectId}/kanban/${taskId}/`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kanban_column: targetColumn })
      });

      if (!response.ok) {
        if (response.status === 403) {
          throw new Error("403 Forbidden: Project members are restricted from modifying structural task parameters.");
        }
        throw new Error("An error occurred during backend synchronization routines.");
      }
    } catch (err: any) {
      setErrorMessage(err.message);
      setTasks(previousTaskMatrixState); // Revert optimistic update on failure
    } finally {
      setIsMutating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#faf9f5] text-[#121414] font-sans p-8">
      {/* Editorial Dashboard Top Action Panel */}
      <div className="max-w-7xl mx-auto border-b border-[#e3e2df] pb-6 mb-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight uppercase text-neutral-900 flex items-center gap-2">
            <Layers className="w-5 h-5 text-neutral-900" /> Workspace Pipeline Board
          </h1>
          <p className="text-xs font-mono text-neutral-500 mt-1">CONTEXT ENGINE ID // {mockProjectId}</p>
        </div>

        {/* Dynamic Simulator Control Bar Container */}
        <div className="bg-white border border-[#e3e2df] p-3 flex items-center space-x-4 shadow-sm">
          <div className="flex items-center space-x-2 text-xs font-mono text-neutral-600">
            <UserCheck className="w-3.5 h-3.5 text-neutral-900" />
            <span>ACTIVE ROLE MATRIX SIMULATOR:</span>
          </div>
          <div className="flex bg-[#efeeea] p-0.5 rounded-xs border border-neutral-300">
            <button
              onClick={() => { setCurrentRole("LEADER"); setErrorMessage(null); }}
              className={`text-[11px] font-mono uppercase px-3 py-1 flex items-center gap-1.5 transition-all ${currentRole === "LEADER" ? "bg-[#121414] text-[#faf9f5] font-bold" : "text-neutral-600 hover:text-neutral-900"}`}
            >
              <Unlock className="w-3 h-3" /> Leader
            </button>
            <button
              onClick={() => { setCurrentRole("MEMBER"); setErrorMessage(null); }}
              className={`text-[11px] font-mono uppercase px-3 py-1 flex items-center gap-1.5 transition-all ${currentRole === "MEMBER" ? "bg-[#121414] text-[#faf9f5] font-bold" : "text-neutral-600 hover:text-neutral-900"}`}
            >
              <Lock className="w-3 h-3" /> Member
            </button>
          </div>
        </div>
      </div>

      {/* Exception Output Container Mapping */}
      {errorMessage && (
        <div className="max-w-7xl mx-auto bg-neutral-100 border-l-4 border-neutral-900 p-4 mb-6 flex items-start gap-3">
          <AlertOctagon className="w-4 h-4 text-neutral-900 mt-0.5 flex-shrink-0" />
          <div className="text-xs font-mono text-neutral-800 uppercase tracking-tight leading-tight">
            <strong>System Security Exception:</strong> {errorMessage}
          </div>
        </div>
      )}

      {/* Main Structural Agile Kanban Grid Columns Frame */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
        {(["TODO", "IN_PROGRESS", "DONE"] as const).map(colType => (
          <div key={colType} className="bg-white border border-[#e3e2df] p-4 flex flex-col min-h-[500px]">
            {/* Column Identifiers Header Block */}
            <div className="border-b border-[#e3e2df] pb-2 mb-4 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-widest text-neutral-800">
                {colType === "TODO" ? "01 // TO DO" : colType === "IN_PROGRESS" ? "02 // IN PROGRESS" : "03 // RESOLVED DONE"}
              </span>
              <span className="bg-[#efeeea] px-2 py-0.5 border border-[#e3e2df] text-[10px] font-mono font-bold text-neutral-600">
                {tasks.filter(t => t.column === colType).length} ITEMS
              </span>
            </div>

            {/* Lane Card Dynamic Structural Stack Rendering */}
            <div className="flex-1 space-y-3">
              {tasks.filter(t => t.column === colType).map(task => (
                <div
                  key={task.id}
                  className={`bg-[#faf9f5] border border-[#e3e2df] p-4 flex flex-col justify-between transition-all duration-150 relative group ${
                    currentRole === "MEMBER" ? "opacity-75 cursor-not-allowed select-none" : "hover:border-[#121414] cursor-grab active:cursor-grabbing"
                  }`}
                >
                  <div>
                    <h3 className="text-xs font-bold text-[#121414] tracking-tight mb-1 flex items-center justify-between">
                      {task.title}
                      {currentRole === "MEMBER" && <Lock className="w-3 h-3 text-neutral-400" />}
                    </h3>
                    <p className="text-[11px] text-neutral-600 leading-normal font-sans">{task.description}</p>
                  </div>

                  {/* Operational Dropdown Layer Fallback Trigger */}
                  <div className="mt-4 pt-2 border-t border-[#f5f4f0] flex items-center justify-between">
                    <span className="text-[10px] font-mono text-neutral-400 uppercase">Keys: {task.assignees.join(", ")}</span>
                    
                    <select
                      disabled={currentRole === "MEMBER"}
                      value={task.column}
                      onChange={(e) => triggerColumnTransition(task.id, e.target.value as any)}
                      className={`text-[10px] font-mono bg-white border border-neutral-300 px-1 py-0.5 rounded-sm focus:outline-none focus:border-neutral-900 ${
                        currentRole === "MEMBER" ? "cursor-not-allowed text-neutral-400 bg-neutral-100" : "text-neutral-800"
                      }`}
                    >
                      <option value="TODO">Move To Do</option>
                      <option value="IN_PROGRESS">Move In Progress</option>
                      <option value="DONE">Move Done</option>
                    </select>
                  </div>
                </div>
              ))}
              
              {tasks.filter(t => t.column === colType).length === 0 && (
                <div className="border border-dashed border-neutral-200 p-8 text-center text-xs font-mono text-neutral-400 italic">
                  Lane Context Empty
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Interface Operational Footer Warning Notes */}
      <div className="max-w-7xl mx-auto mt-8 border-t border-[#e3e2df] pt-4 text-[11px] font-sans text-neutral-400 flex items-center gap-1.5">
        <HelpCircle className="w-3.5 h-3.5" />
        <span>RBAC validation constraints are actively evaluated on both client execution engines and PostgreSQL persistence scopes.</span>
      </div>
    </div>
  );
}

```

### 3.5 Error Handling & Validation Fail-Safes

* **Client-Side Lockout Guards:** When the user session role evaluates to `MEMBER`, all interactive form mutations are immediately blocked at the DOM level. Drag event listeners return early without triggering state recalculations.
* **Server-Side DRF Validation Fail-Safes:** If a malicious or corrupted client application bypasses the frontend runtime check and submits a direct `PATCH` or `PUT` request to update core task attributes (`title`, `description`, `kanban_column`), the backend's `IsProjectLeaderOrReadOnly` permission checks the database records and rejects the request with an immutable `403 Forbidden` status.
* **Optimistic Update Rollbacks:** The state architecture captures and preserves data checkpoints before submitting network mutations. If the server communication cycle fails, the application restores the original state array and prints a diagnostic trace notification.

### 3.6 Manual Verification Check Execution

Execute this programmatic verification routine to confirm role enforcement constraints across the multi-tenant board structure.

1. **Populate Test Database Records:** Open the application management console terminal:
```bash
python manage.py shell

```


2. **Execute Multi-Tenant RBAC Test Cases:** Paste and run this test block inside the Python interpreter framework to verify model behavior:
```python
from django.contrib.auth import get_user_model
from apps.authentication.models import ProjectWorkspace, ProjectMembership, ProjectTask
from rest_framework.test import APIRequestFactory, force_authenticate
from apps.authentication.views import KanbanBoardWorkspaceViewSet

User = get_user_model()
factory = APIRequestFactory()

# Step 1: Instantiate multi tenant test data frameworks
test_workspace = ProjectWorkspace.objects.create(name="Malawi Network Engineering Hub")
leader_user = User.objects.create_user(username="leader_asante", password="secure_pass_leader")
member_user = User.objects.create_user(username="member_partner", password="secure_pass_member")

# Assign proper multi tenant membership designations
ProjectMembership.objects.create(project=test_workspace, user=leader_user, role='LEADER')
ProjectMembership.objects.create(project=test_workspace, user=member_user, role='MEMBER')

# Create the baseline task entity target
target_task = ProjectTask.objects.create(
    project=test_workspace,
    title="Audit Campus Routers",
    description="Verify ACL rules on edge boundaries.",
    kanban_column="TODO",
    status="ACTIVE"
)

# Step 2: Test Case A — Verify MEMBER Role Mutation Blockage (Expect 403 Forbidden)
patch_payload = {"kanban_column": "IN_PROGRESS"}
request_member = factory.patch(f'/api/v1/projects/{test_workspace.id}/kanban/{target_task.id}/', patch_payload, format='json')
force_authenticate(request_member, user=member_user)

view_inst_member = KanbanBoardWorkspaceViewSet.as_view({'patch': 'partial_update'})
response_member = view_inst_member(request_member, project_id=str(test_workspace.id), id=str(target_task.id))

print(f"Member Mutation Status Response Code: {response_member.status_code}")
assert response_member.status_code == 403, "Verification Failure: System permitted standard member to mutate task parameters!"

# Step 3: Test Case B — Verify LEADER Role Mutation Allowance (Expect 200 OK)
request_leader = factory.patch(f'/api/v1/projects/{test_workspace.id}/kanban/{target_task.id}/', patch_payload, format='json')
force_authenticate(request_leader, user=leader_user)

view_inst_leader = KanbanBoardWorkspaceViewSet.as_view({'patch': 'partial_update'})
response_leader = view_inst_leader(request_leader, project_id=str(test_workspace.id), id=str(target_task.id))

print(f"Leader Mutation Status Response Code: {response_leader.status_code}")
assert response_leader.status_code == 200, "Verification Failure: System blocked valid workspace leader from updating task positioning rules!"

print("\n--- ALL KANBAN ROLE PRIVILEGE CHECK MATRIX TESTS VERIFIED: PASSED ---")

```



---

## 4. Dependencies

### 4.1 Required Core Packages

Append these module declarations to the project manifest index dependencies:

* `lucide-react` (Frontend UI) — Version `^0.378.0` for access security icons (`Lock`, `Unlock`, `UserCheck`, `Layers`).
* `djangorestframework` (Backend API) — Version `3.15.1` for DRF request handling extensions.

---

## 5. Verification Checklist

### RBAC Permission Layer Asserts

* [ ] Changing the active session identity context from `LEADER` to `MEMBER` dynamically toggles input elements on the board to an HTML `disabled` state.
* [ ] Attempting a `PUT` or `PATCH` request on a member session returns a strict `403 Forbidden` status with an explicit, explanatory message string.
* [ ] Multi-tenant workspace endpoints separate board visual representations cleanly by `project_id`, preventing data isolation leakage between clients.
* [ ] Cursors convert cleanly to `not-allowed` styles whenever non-authorized team accounts target cards for mouse pointer interactions.
* [ ] When backend exceptions are triggered, optimistic state mutations drop safely and rollback to their previous state in the UI tracking context.