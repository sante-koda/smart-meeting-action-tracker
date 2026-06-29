# Functional Specification: Unit 11 — Split-Screen Conflict Resolution Portal

read `context/AGENTS.md` before starting

## 1. Goal

Construct an interactive split-screen overlay interface within the primary workspace shell layout that allows project leaders to resolve task duplication warnings caught by semantic similarity indexing. The portal enables users to explicitly merge overlapping conversational contexts into existing database rows or override warnings to create distinct records.

---

## 2. Design

### 2.1 Interface & Aesthetic Layout

The conflict portal operates as an absolute modal layout overlay context nesting directly over the dashboard shell view space. It conforms to the platform's high-contrast editorial system tokens:

* **Overlay Backdrop Scrim Layer:** `rgba(18, 20, 20, 0.45)` giving depth to the active layout stack.
* **Portal Base Container Layer:** `#ffffff` (Deepest base compartment) with a framing stroke outline edge mapped to `1px solid #e3e2df`.
* **Split Configuration Canvas:** A balanced 50/50 horizontal view column layout partition engine (`grid grid-cols-1 md:grid-cols-2`).
* **Median Partition Alignment Line:** The left viewport context is split cleanly from the right column lane via an exact vertical partition stroke line (`border-r border-[#e3e2df]`).

### 2.2 Compartmental Data Display Strategy

* **Left Viewport Panel (Historical Ground Truth):** Houses the active target record already committed to PostgreSQL. Displays metadata labels, the original title string, the description field, and associated meeting context lineages using clean monochrome design configurations.
* **Right Viewport Panel (Incoming Core Target Proposal):** Renders the proposed text properties parsed by the background extraction pipeline. Highlights overlapping semantic attributes to make variation points clear.
* **Control Action Base Dock:** Sits at the bottom edge of the overlay modal view frame. Contains clear buttons for decision handling:
* **"Deduplicate & Merge Context" Button:** Styled with a solid high-contrast fill scheme (`bg-[#121414] text-[#faf9f5]`).
* **"Override & Commit New Row" Button:** Configured with a muted outline styling configuration (`border border-neutral-900 text-neutral-900 hover:bg-neutral-50`).



---

## 3. Implementation

### 3.1 Schema Adjustment / Database Configuration Modification

Create an operational staging tracking entity type inside PostgreSQL to store conflicting pipeline extractions pending review by a leader.

1. Write the database schema migration track at `backend/apps/authentication/migrations/0009_create_task_conflict_records.py`:

```python
from django.db import migrations, models
import django.db.models.deletion
import uuid

class Migration(migrations.Migration):

    dependencies = [
        ('authentication', '0008_add_kanban_columns_and_membership_rbac'),
    ]

    operations = [
        migrations.CreateModel(
            name='TaskDuplicateConflict',
            fields=[
                ('id', models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)),
                ('proposed_title', models.CharField(max_length=255)),
                ('proposed_description', models.TextField()),
                ('calculated_cosine_distance', models.FloatField()),
                ('status', models.CharField(choices=[('PENDING', 'Pending Resolution'), ('MERGED', 'Merged Context'), ('OVERRIDDEN', 'Overridden Custom')], default='PENDING', max_length=16)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('existing_task', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='conflicts', to='authentication.projecttask')),
                ('project', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='workspace_conflicts', to='authentication.projectworkspace')),
            ],
            options={
                'db_table': 'tasks_duplicate_conflict',
            },
        ),
        migrations.AddField(
            model_name='projecttask',
            name='historical_lineage_tags',
            field=models.JSONField(default=list, help_text="Stores historical transcript line hashes and origin parameters linked to this task item."),
        ),
    ]

```

2. Register the updated object structures in `backend/apps/authentication/models.py`:

```python
class TaskDuplicateConflict(models.Model):
    STATUS_CHOICES = [
        ('PENDING', 'Pending Resolution'),
        ('MERGED', 'Merged Context'),
        ('OVERRIDDEN', 'Overridden Custom'),
    ]
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey('ProjectWorkspace', on_delete=models.CASCADE, related_name='workspace_conflicts')
    existing_task = models.ForeignKey('ProjectTask', on_delete=models.CASCADE, related_name='conflicts')
    proposed_title = models.CharField(max_length=255)
    proposed_description = models.TextField()
    calculated_cosine_distance = models.FloatField()
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default='PENDING')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'tasks_duplicate_conflict'

```

### 3.2 Native Backend Logic Implementation

Write transaction-safe management services to merge lineages or force new row insertions into the active Kanban spaces.

1. Implement business logic functions within `backend/apps/authentication/services.py`:

```python
from django.db import transaction
from django.core.exceptions import PermissionDenied
from apps.authentication.models import TaskDuplicateConflict, ProjectTask, ProjectMembership

def verify_user_is_project_leader(user, project_id):
    is_leader = ProjectMembership.objects.filter(
        project_id=project_id,
        user=user,
        role='LEADER'
    ).exists()
    if not is_leader:
        raise PermissionDenied("Access Denied: Conflict resolution capabilities are restricted to Project Leaders.")

@transaction.atomic
def execute_merge_context_resolution(conflict_id, user):
    conflict = TaskDuplicateConflict.objects.select_for_update().get(id=conflict_id)
    if conflict.status != 'PENDING':
        raise ValueError("Conflict record has already been processed.")
        
    verify_user_is_project_leader(user, conflict.project_id)
    
    # Extract structural state reference details
    target_task = conflict.existing_task
    
    # Append the incoming text reference details to the existing history log
    new_lineage_entry = {
        "merged_from_proposal_title": conflict.proposed_title,
        "description_context": conflict.proposed_description,
        "resolution_timestamp": str(conflict.created_at)
    }
    
    if not target_task.historical_lineage_tags:
        target_task.historical_lineage_tags = []
        
    target_task.historical_lineage_tags.append(new_lineage_entry)
    target_task.save()
    
    # Mark the conflict container record as resolved
    conflict.status = 'MERGED'
    conflict.save()
    
    return target_task

@transaction.atomic
def execute_override_commit_resolution(conflict_id, user):
    conflict = TaskDuplicateConflict.objects.select_for_update().get(id=conflict_id)
    if conflict.status != 'PENDING':
        raise ValueError("Conflict record has already been processed.")
        
    verify_user_is_project_leader(user, conflict.project_id)
    
    # Force insert an isolated standalone row to bypass validation alerts
    new_task = ProjectTask.objects.create(
        project=conflict.project,
        title=conflict.proposed_title,
        description=conflict.proposed_description,
        kanban_column='TODO',
        status='ACTIVE',
        historical_lineage_tags=[{"origin_context": "Bypassed via Manual Conflict Portal Override Button"}]
    )
    
    # Update the tracking conflict state status field
    conflict.status = 'OVERRIDDEN'
    conflict.save()
    
    return new_task

```

### 3.3 REST Endpoint / WebSocket Channel Construction

Expose protected interaction paths to the client layout matrix interface layer.

1. Implement endpoint routing configurations inside `backend/apps/authentication/views.py`:

```python
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from django.core.exceptions import PermissionDenied
from apps.authentication.services import execute_merge_context_resolution, execute_override_commit_resolution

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

```

2. Register endpoints inside `backend/apps/authentication/urls.py`:

```python
from django.urls import path
from apps.authentication.views import ConflictMergeContextAPIView, ConflictOverrideCommitAPIView

urlpatterns = [
    path('api/v1/tasks/conflict/<uuid:conflict_id>/merge-context/', ConflictMergeContextAPIView.as_view(), name='conflict_merge_context'),
    path('api/v1/tasks/conflict/<uuid:conflict_id>/override-commit/', ConflictOverrideCommitAPIView.as_view(), name='conflict_override_commit'),
]

```

### 3.4 Frontend Interface Creation & Immediate Matrix Integration

Integrate the interface component directly as a conditional overlay layer inside `/src/app/dashboard/page.tsx`.

1. Implement the split-screen portal layer within `frontend/src/app/dashboard/page.tsx`:

```tsx
"use client";

import React, { useState } from "react";
import { AlertTriangle, Copy, GitMerge, FilePlus, ShieldAlert, CheckCircle } from "lucide-react";

interface ConflictConflictOverlayProps {
  conflictId: string;
  existingTask: { id: string; title: string; description: string; currentColumn: string };
  proposedTask: { title: string; description: string; distanceScore: number };
  onResolutionComplete: () => void;
  activeSimulatedRole: "LEADER" | "MEMBER";
}

export function SplitScreenConflictPortal({
  conflictId,
  existingTask,
  proposedTask,
  onResolutionComplete,
  activeSimulatedRole
}: ConflictConflictOverlayProps) {
  const [networkProcessing, setNetworkProcessing] = useState(false);
  const [internalError, setInternalError] = useState<string | null>(null);
  const [successStatus, setSuccessStatus] = useState<string | null>(null);

  const issueResolutionRequest = async (routeType: "merge-context" | "override-commit") => {
    if (activeSimulatedRole === "MEMBER") {
      setInternalError("RBAC Violation Enforced: Standard project members are blocked from managing pipeline conflict items.");
      return;
    }

    setNetworkProcessing(true);
    setInternalError(null);

    try {
      const endpointTarget = `http://localhost:8000/api/v1/tasks/conflict/${conflictId}/${routeType}/`;
      const response = await fetch(endpointTarget, {
        method: "POST",
        headers: { "Content-Type": "application/json" }
      });

      if (!response.ok) {
        if (response.status === 403) {
          throw new Error("403 Forbidden: Identity execution matrix context lacks LEADER clearance elevation levels.");
        }
        throw new Error("Fulfillment engine dropped response metrics during database resolution execution.");
      }

      setSuccessStatus(`Action processed via ${routeType} successfully.`);
      setTimeout(() => {
        onResolutionComplete();
      }, 1200);

    } catch (error: any) {
      setInternalError(error.message);
    } finally {
      setNetworkProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#121414]/45 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-white border border-[#e3e2df] w-full max-w-5xl shadow-xl flex flex-col max-h-[90vh]">
        
        {/* Portal Header Indicator Canvas */}
        <div className="bg-neutral-900 text-white p-4 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="w-4 h-4 text-neutral-300 animate-pulse" />
            <span className="text-xs font-mono font-bold tracking-widest uppercase">
              Pipeline Collision Detection Framework // Unit 11
            </span>
          </div>
          <div className="bg-white/10 px-2 py-0.5 border border-white/20 text-[10px] font-mono text-neutral-300">
            COSINE DISTANCE BOUNDARY ALERT: {proposedTask.distanceScore.toFixed(4)}
          </div>
        </div>

        {/* Dynamic Warning Notification Container */}
        {internalError && (
          <div className="bg-neutral-50 border-b border-neutral-900 px-6 py-3 flex items-center gap-2 text-xs font-mono text-neutral-900 uppercase">
            <ShieldAlert className="w-4 h-4 flex-shrink-0 text-neutral-900" />
            <span>{internalError}</span>
          </div>
        )}

        {successStatus && (
          <div className="bg-[#faf9f5] border-b border-neutral-900 px-6 py-3 flex items-center gap-2 text-xs font-mono text-neutral-900 uppercase">
            <CheckCircle className="w-4 h-4 flex-shrink-0 text-neutral-900" />
            <span>{successStatus}</span>
          </div>
        )}

        {/* Main Balanced 50/50 Split Grid System */}
        <div className="grid grid-cols-1 md:grid-cols-2 flex-1 overflow-y-auto">
          
          {/* Left Panel Context Viewport */}
          <div className="p-6 border-b md:border-b-0 md:border-r border-[#e3e2df] bg-[#faf9f5]">
            <div className="border-b border-neutral-200 pb-2 mb-4 flex items-center justify-between">
              <span className="text-[11px] font-mono font-bold text-neutral-500 uppercase">01 // Historical Committed Task</span>
              <span className="bg-neutral-200 px-1.5 py-0.5 text-[9px] font-mono text-neutral-700 uppercase">LANE: {existingTask.currentColumn}</span>
            </div>
            <h2 className="text-sm font-bold text-[#121414] tracking-tight uppercase mb-2">{existingTask.title}</h2>
            <p className="text-xs text-neutral-600 font-sans leading-relaxed bg-white border border-neutral-200 p-3">
              {existingTask.description}
            </p>
            <div className="mt-4 text-[10px] font-mono text-neutral-400">
              PERSISTENCE IDENTIFIER KEY: UUID::{existingTask.id}
            </div>
          </div>

          {/* Right Panel Context Viewport */}
          <div className="p-6 bg-white">
            <div className="border-b border-neutral-200 pb-2 mb-4 flex items-center justify-between">
              <span className="text-[11px] font-mono font-bold text-neutral-500 uppercase">02 // Pipeline Extraction Proposal</span>
              <span className="bg-neutral-900 text-[#faf9f5] px-1.5 py-0.5 text-[9px] font-mono uppercase">Status: PENDING REVIEW</span>
            </div>
            <h2 className="text-sm font-bold text-neutral-900 tracking-tight uppercase mb-2">{proposedTask.title}</h2>
            <p className="text-xs text-neutral-600 font-sans leading-relaxed bg-[#faf9f5] border border-neutral-200 p-3">
              {proposedTask.description}
            </p>
            <div className="mt-4 p-2 bg-neutral-50 border border-neutral-200 text-[10px] font-mono text-neutral-500 italic">
              Notice: Pipeline matches database row records above the 0.15 semantic cosine threshold parameters. Review actions are required below.
            </div>
          </div>

        </div>

        {/* Action Action Base Control Panel Bar */}
        <div className="border-t border-[#e3e2df] p-4 bg-[#faf9f5] flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-[10px] font-mono text-neutral-500 uppercase tracking-tight">
            ACTIVE SIMULATION ROLE MATRIX LEVEL: <span className="font-bold text-neutral-900">{activeSimulatedRole}</span>
          </div>
          
          <div className="flex items-center space-x-3 w-full sm:w-auto justify-end">
            <button
              disabled={networkProcessing}
              onClick={() => issueResolutionRequest("override-commit")}
              className="text-xs font-mono uppercase px-4 py-2 border border-neutral-900 text-neutral-900 bg-white transition-all hover:bg-neutral-50 disabled:opacity-50 flex items-center gap-1.5"
            >
              <FilePlus className="w-3.5 h-3.5" /> Override & Commit New Row
            </button>
            <button
              disabled={networkProcessing}
              onClick={() => issueResolutionRequest("merge-context")}
              className="text-xs font-mono uppercase px-4 py-2 bg-[#121414] text-[#faf9f5] font-bold transition-all hover:bg-neutral-800 disabled:opacity-50 flex items-center gap-1.5"
            >
              <GitMerge className="w-3.5 h-3.5" /> Deduplicate & Merge Context
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}

```

2. Add the dynamic rendering state tracking inside the main container element shell code template inside `frontend/src/app/dashboard/page.tsx` directly:

```tsx
// Inside your primary KanbanDashboardPage export framework element context loop, embed this tracker snippet:
const [activeConflict, setActiveConflict] = useState<{
  id: string;
  existingTask: { id: string; title: string; description: string; currentColumn: string };
  proposedTask: { title: string; description: string; distanceScore: number };
} | null>({
  id: "b45a8aa1-9981-4cf4-bc42-df212bba7111",
  existingTask: {
    id: "2",
    title: "Implement pgvector pipeline",
    description: "Set up high dimensional distance thresholds.",
    currentColumn: "IN_PROGRESS"
  },
  proposedTask: {
    title: "Deploy pgvector vector storage arrays",
    description: "Initialize high dimensional data array tracking parameters into active table models.",
    distanceScore: 0.0834
  }
});

// Within the JSX framework block, append the conditional layer loop context:
{activeConflict && (
  <SplitScreenConflictPortal
    conflictId={activeConflict.id}
    existingTask={activeConflict.existingTask}
    proposedTask={activeConflict.proposedTask}
    activeSimulatedRole={currentRole} // Hooked up to the Leader/Member toggle widget structure
    onResolutionComplete={() => setActiveConflict(null)}
  />
)}

```

### 3.5 Error Handling & Validation Fail-Safes

* **Double-Resolution Prevention Blocks:** The database handles updates using transactional data row updates via select-for-update mechanics. If two project managers open the same collision dashboard view simultaneously, the first request committed updates the status tracking flags from `PENDING` to a closed state. The slower second update attempts instantly abort and return a clean error payload response to prevent structural duplication.
* **Database Contiguity Locks:** The core parameters are isolated using database transaction context mappings. If the service pipeline breaks down when modifying row tables or formatting metadata tracking tags, everything unrolls back to its original state using deep transaction protections (`transaction.atomic()`).
* **Client UI Lockouts:** Standard users with `MEMBER` credentials are barred from executing requests. Buttons show structural warning parameters on execution errors, and drag-and-drop operations fail gracefully.

### 3.6 Manual Verification Check Execution

Run this verification file suite within the local test console shell layout to assert platform behavioral performance limits.

1. Launch execution environments using management paths:
```bash
python manage.py shell

```


2. Paste this code block into the terminal console layer to check service handling boundaries:
```python
from django.contrib.auth import get_user_model
from apps.authentication.models import ProjectWorkspace, ProjectMembership, ProjectTask, TaskDuplicateConflict
from apps.authentication.services import execute_merge_context_resolution, execute_override_commit_resolution
from django.core.exceptions import PermissionDenied

User = get_user_model()

# Step 1: Initialize testing variables and workspace entities
workspace = ProjectWorkspace.objects.create(name="Blantyre Development Center Office")
leader = User.objects.create_user(username="lead_asante_dev", password="pass_leader_998")
member = User.objects.create_user(username="member_smat_user", password="pass_member_998")

ProjectMembership.objects.create(project=workspace, user=leader, role='LEADER')
ProjectMembership.objects.create(project=workspace, user=member, role='MEMBER')

base_task = ProjectTask.objects.create(
    project=workspace, title="Setup Next.js Pipeline", description="Initialize layout files.", status="ACTIVE"
)

conflict_item = TaskDuplicateConflict.objects.create(
    project=workspace,
    existing_task=base_task,
    proposed_title="Setup Next.js Dashboard View UI",
    proposed_description="Build out dashboard shell frameworks.",
    calculated_cosine_distance=0.091,
    status="PENDING"
)

# Step 2: Validate that standard users cannot perform modifications (Expect PermissionDenied)
try:
    execute_merge_context_resolution(conflict_item.id, user=member)
    print("VERIFICATION FAILURE: Standard member was allowed to resolve conflict items.")
    assert False
except PermissionDenied:
    print("Pass: Conflict resolution rejected structural mutations from unauthorized member accounts.")

# Step 3: Verify that workspace leaders can merge contexts (Expect 200/Success update paths)
resolved_task = execute_merge_context_resolution(conflict_item.id, user=leader)
conflict_item.refresh_from_db()

print(f"Post Merge Collision Entry Status: {conflict_item.status}")
assert conflict_item.status == 'MERGED', "Verification Failure: Conflict model record flag states did not switch to MERGED status."
assert len(resolved_task.historical_lineage_tags) > 0, "Verification Failure: Lineage tags array elements are missing data payload updates."

print("--- CONFLICT RESOLUTION MATRIX UNIT CHECK COMPLETE: SUCCESS PASSED ---")

```



---

## 4. Dependencies

### 4.1 Production Framework Requirements

Append these package tags to your build tracking index configurations:

* `lucide-react` (Frontend Canvas Engine Icons) — Version `^0.378.0` for access layout parameters (`GitMerge`, `FilePlus`, `ShieldAlert`, `AlertTriangle`).
* `djangorestframework` (Backend REST Interfaces) — Version `3.15.1`.

---

## 5. Verification Checklist

### System Conflict Architecture Compliance Checklist

* [ ] Visual grid components maintain a 50/50 balance using clear layout partitioning rules (`grid grid-cols-2`).
* [ ] Moving or resolving conflicts instantly updates item parameters inside the dashboard layout view framework.
* [ ] Standard user accounts with `MEMBER` properties see a tracking error warning notice component and are blocked from execution rules.
* [ ] Concurrency collisions drop cleanly at the network level if duplicate requests hit the database sequentially.
* [ ] Reverting transaction blocks works when connections drop mid-execution, protecting data lineage tracking configurations.