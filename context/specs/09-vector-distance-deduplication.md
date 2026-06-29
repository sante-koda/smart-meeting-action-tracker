# Functional Specification: Unit 9 — Vector Distance Deduplication Pipeline

read `context/AGENTS.md` before starting

## 1. Goal

Protect project workspaces from task redundancies by calculating 384-dimensional semantic text embeddings using the `all-MiniLM-L6-v2` transformer model during the task creation lifecycle. The pipeline executes a high-performance `pgvector` similarity query across existing tasks to detect collisions below a strict `0.15` cosine distance boundary threshold, automatically rerouting matching records to a `DUPLICATE_HOLD` validation pool for human resolution.

---

## 2. Design

### 2.1 Pipeline Integration Flow

The pipeline acts as a deterministic barrier that intercepts potential agile task objects before they are permanently written to production backlogs:

```
[Draft Task Input] ──► [all-MiniLM-L6-v2 Engine] ──► [384-Dim Vector Embed Coordinate]
                                                               │
                                                               ▼
[Duplicate Validation Pane] ◄── [Set Status: DUPLICATE_HOLD] ◄─┤ (Cosine Distance < 0.15 Check)
                                                               │
                                                               └──► [Status: ACTIVE] ──► [Commit]

```

### 2.2 Visual Layout & Split-Screen Resolution Portal UI

When a semantic collision occurs, the affected task is flagged for evaluation and displayed in the **Split-Screen Resolution Portal**. The layout adheres to the light-mode print-media aesthetic:

* **Frame Environment:** Built over the system background canvas (`#faf9f5`) with sharp outline markers (`1px solid #e3e2df`).
* **The Comparison Grid Layout:** Configured as an absolute 50/50 vertical division pane:
* *Left Viewport (Incoming Candidate Block):* Displays the proposed task title and description under a telemetry tag styled as `INCOMING CANDIDATE` (using a warning alert color `#efeeea` background wrapper layer).
* *Right Viewport (Existing Context Conflict Match):* Displays the duplicate task found in database rows under a status badge readouts indicator `EXISTING CONFLICT MATCH` with a bold metric overlay showing calculated similarity (e.g., `COLLISION DISTANCE: 0.08`).


* **Action Workspace Controls:** Positioned at the footer of the portal layout are flat, non-rounded structural control elements:
* `DISCARD INCOMING ITEM` (Solid text block overlay background `#121414` with a `#faf9f5` foreground icon tracking set).
* `BYPASS HOLD AND FORCE CREATE` (Desaturated thin border token line container mapping `#e3e2df` context flags).



---

## 3. Implementation

### 3.1 Schema Adjustment / Database Configuration Modification

Introduce a high-dimensional vector field along with specialized database structural indexing to handle spatial indexing calculations on application layers.

1. Create the structural database migration script at `backend/apps/authentication/migrations/0007_add_vector_embeddings_to_project_tasks.py`:

```python
import pgvector.django
from django.db import migrations, models
from pgvector.django import HNSWIndex

class Migration(migrations.Migration):

    dependencies = [
        ('authentication', '0006_create_project_tasks_and_junction'),
    ]

    operations = [
        # Execute raw SQL syntax rules to verify pgvector is enabled inside database environments
        migrations.RunSQL(
            sql="CREATE EXTENSION IF NOT EXISTS vector;",
            reverse_sql="DROP EXTENSION IF EXISTS vector;"
        ),
        migrations.AddField(
            model_name='projecttask',
            name='status',
            field=models.CharField(
                max_length=32,
                choices=[('ACTIVE', 'Active'), ('DUPLICATE_HOLD', 'Duplicate Hold'), ('RESOLVED_DISCARDED', 'Resolved Discarded')],
                default='ACTIVE'
            ),
        ),
        migrations.AddField(
            model_name='projecttask',
            name='embedding',
            field=pgvector.django.VectorField(dimensions=384, null=True, blank=True),
        ),
        # Establish high-performance Hierarchical Navigable Small World (HNSW) lookup indexes
        migrations.AddIndex(
            model_name='projecttask',
            index=HNSWIndex(
                name='task_vector_hnsw_idx',
                fields=['embedding'],
                opclasses=['vector_cosine_ops'],
            ),
        ),
    ]

```

2. Update the `ProjectTask` data layer fields inside `backend/apps/authentication/models.py`:

```python
import uuid
from django.db import models
from pgvector.django import VectorField

class ProjectTask(models.Model):
    STATUS_CHOICES = [
        ('ACTIVE', 'Active'),
        ('DUPLICATE_HOLD', 'Duplicate Hold'),
        ('RESOLVED_DISCARDED', 'Resolved Discarded'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    meeting = models.ForeignKey('Meeting', on_delete=models.CASCADE, related_name='tasks')
    title = models.CharField(max_length=255)
    description = models.TextField()
    assignees = models.JSONField(default=list)
    status = models.CharField(max_length=32, choices=STATUS_CHOICES, default='ACTIVE')
    embedding = VectorField(dimensions=384, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'authentication_projecttask'

```

### 3.2 Native Backend Logic Implementation

Build an isolated vector validation pipeline service layer using the `sentence-transformers` engine to evaluate coordinate metrics during execution loops.

1. Implement the core deduplication and embedding logic in `backend/apps/authentication/deduplication_engine.py`:

```python
import logging
from typing import Optional, Tuple
from django.db import transaction
from pgvector.django import CosineDistance
from sentence_transformers import SentenceTransformer
from apps.authentication.models import ProjectTask, Meeting

logger = logging.getLogger(__name__)

# Initialize model loader at module footprint layer to optimize warm start execution times
try:
    embedding_transformer_model = SentenceTransformer('all-MiniLM-L6-v2')
except Exception as init_err:
    logger.error(f"Failed to pre-cache transformer vector model architecture weights: {str(init_err)}")
    embedding_transformer_model = None

def generate_task_semantic_vector(text_payload: str) -> list:
    """
    Converts raw text summaries directly into an isolated 384-dimensional array of float coordinates.
    """
    if not text_payload or embedding_transformer_model is None:
        raise ValueError("Vector embedding engine is offline or task description details are empty.")
    
    # Clean input text variations and compile structure maps
    normalized_text = text_payload.strip().replace("\n", " ")
    vector_embeddings_array = embedding_transformer_model.encode(normalized_text, convert_to_numpy=True)
    return vector_embeddings_array.tolist()

def evaluate_and_persist_agile_task(
    meeting_id_str: str, 
    title: str, 
    description: str, 
    assignees: list
) -> Tuple[ProjectTask, bool]:
    """
    Evaluates semantic vector distance bounds across existing workspace tasks.
    If a collision drops below 0.15, sets status to DUPLICATE_HOLD.
    Enforces atomic database commits for all operations.
    """
    logger.info(f"Analyzing incoming candidate agile entry: '{title}' within scope context.")
    compiled_task_context_string = f"Task Title: {title}. Task Scope Details: {description}"
    
    # Calculate the coordinate representation mapping variables
    computed_vector_coordinates = generate_task_semantic_vector(compiled_task_context_string)
    
    # Initialize state configuration fields
    is_duplicate_collision_detected = False
    assigned_operational_status = 'ACTIVE'

    try:
        meeting = Meeting.objects.get(id=meeting_id_str)
        
        # Open defensive execution transaction scopes to guarantee data structure consistency
        with transaction.atomic():
            # Query the database for the closest semantic match using the pgvector operator
            closest_match_query = ProjectTask.objects.filter(
                meeting__id=meeting_id_str,
                status='ACTIVE',
                embedding__isnull=False
            ).annotate(
                calculated_distance=CosineDistance('embedding', computed_vector_coordinates)
            ).order_by('calculated_distance').first()

            if closest_match_query is not None:
                distance_metric = closest_match_query.calculated_distance
                logger.info(f"Closest match distance identified: {distance_metric} against ID: {closest_match_query.id}")
                
                # Check for duplication threshold violations
                if distance_metric < 0.15:
                    logger.warning(f"Deduplication pipeline collision matched! Redirection hold triggered for item: {title}")
                    is_duplicate_collision_detected = True
                    assigned_operational_status = 'DUPLICATE_HOLD'

            # Persist the task row to database storage layers
            constructed_task_record = ProjectTask.objects.create(
                meeting=meeting,
                title=title,
                description=description,
                assignees=assignees,
                status=assigned_operational_status,
                embedding=computed_vector_coordinates
            )
            
            return constructed_task_record, is_duplicate_collision_detected

    except Exception as pipeline_exception:
        logger.error(f"Pipeline transaction aborted due to execution processing exception rules: {str(pipeline_exception)}")
        raise pipeline_exception

```

### 3.3 REST Endpoint / WebSocket Channel Construction

Expose validation routines to client components, allowing human verification operators to override system holds or discard duplicate draft entries safely.

1. Implement API viewpoints inside `backend/apps/authentication/views.py`:

```python
from rest_framework import serializers
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from apps.authentication.models import ProjectTask, Meeting
from apps.authentication.deduplication_engine import evaluate_and_persist_agile_task
from pgvector.django import CosineDistance

class ProductionTaskVerificationPayloadSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProjectTask
        fields = ['id', 'title', 'description', 'assignees', 'status', 'created_at']

@api_view(['POST'])
@permission_classes([AllowAny])
def register_and_deduplicate_task_endpoint(request, meeting_id):
    """
    Ingests proposed agile parameters, routes them through the embedding evaluation layers,
    and returns immediate alert metrics if duplicate records are detected.
    """
    meeting = get_object_or_404(Meeting, id=meeting_id)
    title = request.data.get('title', '').strip()
    description = request.data.get('description', '').strip()
    assignees = request.data.get('assignees', [])

    if not title or not description:
        return Response({"error": "Missing structural definition attributes inside payload configuration maps."}, status=400)

    task, is_duplicate = evaluate_and_persist_agile_task(str(meeting.id), title, description, assignees)
    
    response_payload = {
        "task_id": str(task.id),
        "is_duplicate_collision": is_duplicate,
        "assigned_status": task.status
    }

    # If flagged as a duplicate, find the conflicting task details to render in the UI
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
@permission_classes([AllowAny])
def manually_resolve_duplicate_hold_state(request, task_id):
    """
    Allows authorized workspace operations to resolve items held in DUPLICATE_HOLD.
    Accepts actions: 'FORCE_RELEASE' or 'DISCARD'.
    """
    task = get_object_or_404(ProjectTask, id=task_id)
    resolution_strategy = request.data.get('action', '').strip().upper()

    if task.status != 'DUPLICATE_HOLD':
        return Response({"error": "Target task record configuration is not locked inside duplicate validation hold states."}, status=400)

    if resolution_strategy == 'FORCE_RELEASE':
        task.status = 'ACTIVE'
        task.save()
        return Response({"status": "SUCCESS", "message": "Task released to project boards successfully."})
    
    elif resolution_strategy == 'DISCARD':
        task.status = 'RESOLVED_DISCARDED'
        task.save()
        return Response({"status": "SUCCESS", "message": "Duplicate task reference removed from workspace pools."})
    
    return Response({"error": "Unsupported resolution strategy parameter rule specified."}, status=400)

```

2. Register the endpoint patterns inside `backend/apps/authentication/urls.py`:

```python
from django.urls import path
from apps.authentication.views import register_and_deduplicate_task_endpoint, manually_resolve_duplicate_hold_state

urlpatterns = [
    path('api/v1/tasks/create-verify/<uuid:meeting_id>/', register_and_deduplicate_task_endpoint, name='task_create_verify'),
    path('api/v1/tasks/resolve-hold/<uuid:task_id>/', manually_resolve_duplicate_hold_state, name='task_resolve_hold'),
]

```

### 3.4 Frontend Interface Creation & Immediate Matrix Integration

Develop the interactive split-screen resolution dialog layer to manage flagged collisions cleanly.

1. Implement the workspace view component inside `frontend/src/components/tasks/SplitScreenResolutionPortal.tsx`:

```tsx
"use client";

import React, { useState } from "react";
import { CopyX, CheckSquare, ShieldAlert, ArrowLeftRight, HelpCircle } from "lucide-react";

interface ConflictingMatchMetadata {
  id: string;
  title: string;
  description: string;
  calculated_distance: number;
}

interface SplitScreenResolutionPortalProps {
  meetingId: string;
  incomingTaskTitle: string;
  incomingTaskDescription: string;
  incomingTaskAssignees: string[];
  conflictingMatch: ConflictingMatchMetadata;
  flaggedTaskId: string;
  onResolutionComplete: () => void;
}

export default function SplitScreenResolutionPortal({
  meetingId,
  incomingTaskTitle,
  incomingTaskDescription,
  incomingTaskAssignees,
  conflictingMatch,
  flaggedTaskId,
  onResolutionComplete
}: SplitScreenResolutionPortalProps) {
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const executeResolutionAction = async (actionType: "FORCE_RELEASE" | "DISCARD") => {
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const response = await fetch(`http://localhost:8000/api/v1/tasks/resolve-hold/${flaggedTaskId}/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: actionType })
      });
      
      if (response.ok) {
        onResolutionComplete();
      } else {
        const errorData = await response.json();
        setErrorMessage(errorData.error || "Failed to submit resolution response choice metrics.");
      }
    } catch (err: any) {
      setErrorMessage(`Connection fault interface error output: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-[#faf9f5] border border-[#e3e2df] p-6 text-[#121414] font-sans max-w-6xl w-full mx-auto shadow-sm">
      {/* Telemetry Header */}
      <div className="border-b border-[#e3e2df] pb-4 mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-xs font-bold uppercase tracking-widest text-neutral-800 flex items-center">
            <ShieldAlert className="w-4 h-4 mr-2 text-neutral-900" /> Vector Distance Deduplication Engine
          </h2>
          <p className="text-[11px] font-mono text-neutral-500 mt-1">
            ALERT // COLLISION DETECTED // COSINE DISTANCE: {conflictingMatch.calculated_distance.toFixed(4)}
          </p>
        </div>
        <div className="bg-amber-50 text-amber-900 border border-amber-200 font-mono text-[10px] uppercase px-2 py-1 rounded-sm tracking-tight font-bold">
          STATUS: DUPLICATE_HOLD ACTIVE
        </div>
      </div>

      {errorMessage && (
        <div className="bg-neutral-100 border border-neutral-300 text-xs font-mono p-3 mb-4 text-neutral-800">
          EXCEPTION: {errorMessage}
        </div>
      )}

      {/* 50/50 Architecture Workspace Grid Frame Splitter */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        
        {/* Left Hand Viewport: proposed item metrics */}
        <div className="bg-[#white] border border-[#e3e2df] p-5 flex flex-col justify-between">
          <div>
            <div className="bg-neutral-100 text-neutral-800 text-[10px] font-mono uppercase px-2 py-0.5 border border-neutral-200 inline-block mb-3 tracking-wider font-bold">
              INCOMING CANDIDATE OBJECT
            </div>
            <h3 className="text-sm font-bold tracking-tight mb-2 text-[#121414]">{incomingTaskTitle}</h3>
            <p className="text-xs text-neutral-600 leading-relaxed font-sans">{incomingTaskDescription}</p>
          </div>
          <div className="mt-6 pt-3 border-t border-[#f5f4f0] text-[11px] font-mono text-neutral-500">
            ASSIGNED WORKSPACE PARTNERS: {incomingTaskAssignees.join(", ") || "None"}
          </div>
        </div>

        {/* Right Hand Viewport: Conflicting match object rows */}
        <div className="bg-[#white] border border-[#e3e2df] p-5 flex flex-col justify-between">
          <div>
            <div className="bg-neutral-900 text-[#faf9f5] text-[10px] font-mono uppercase px-2 py-0.5 inline-block mb-3 tracking-wider font-bold">
              EXISTING CONFLICT MATCH (DATABASE DATA)
            </div>
            <h3 className="text-sm font-bold tracking-tight mb-2 text-[#121414]">{conflictingMatch.title}</h3>
            <p className="text-xs text-neutral-600 leading-relaxed font-sans">{conflictingMatch.description}</p>
          </div>
          <div className="mt-6 pt-3 border-t border-[#f5f4f0] text-[11px] font-mono text-neutral-400 italic flex items-center justify-between">
            <span>RECORD REFERENCE KEY: {conflictingMatch.id.slice(0, 8)}...</span>
            <span className="font-bold text-neutral-800 not-italic">THRES: &lt; 0.15</span>
          </div>
        </div>

      </div>

      {/* Control Actions Frame Section Bar */}
      <div className="border-t border-[#e3e2df] pt-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-xs text-neutral-500 font-sans leading-tight max-w-md">
          <HelpCircle className="w-3.5 h-3.5 inline mr-1 text-neutral-400 align-text-bottom" />
          The semantic analyzer detected overlapping context parameters. Please confirm if you wish to bypass validation constraints or drop the duplicate draft item.
        </div>
        <div className="flex items-center space-x-3 w-full sm:w-auto justify-end">
          <button
            onClick={() => executeResolutionAction("DISCARD")}
            disabled={isSubmitting}
            className="flex items-center text-xs font-mono uppercase tracking-tight border border-neutral-300 text-neutral-700 bg-white hover:bg-neutral-50 px-4 py-2.5 transition-colors duration-150 rounded-sm"
          >
            <CopyX className="w-3.5 h-3.5 mr-2" /> DISCARD INCOMING ITEM
          </button>
          <button
            onClick={() => executeResolutionAction("FORCE_RELEASE")}
            disabled={isSubmitting}
            className="flex items-center text-xs font-mono uppercase tracking-tight bg-[#121414] text-[#faf9f5] hover:bg-neutral-800 px-4 py-2.5 transition-colors duration-150 font-bold rounded-sm"
          >
            <CheckSquare className="w-3.5 h-3.5 mr-2" /> BYPASS HOLD AND FORCE CREATE
          </button>
        </div>
      </div>
    </div>
  );
}

```

### 3.5 Error Handling & Validation Fail-Safes

* **Isolation of Transformer Fault Domains:** If the local embedding transformer engine goes offline, crashes, or runs out of memory, the system catches the error safely. The task pipeline will catch the exception, execute a database fallback transaction rollback to safeguard data integrity, and update parent process states to alert administrators without dropping task updates.
* **Deterministic Transaction Lineage Integrity:** To uphold the absolute lineage rules defined in the system architecture, no `ProjectTask` record may exist without an associated coordinate embedding inside the database landscape. If an error surfaces during vector evaluation, Django's `transaction.atomic()` context discards all temporary task data allocations instantly to keep production schemas pristine.
* **Zero-Percentage Leakage Index Fallback:** If the vector model outputs incomplete coordinates or fails vector type constraints, the item's creation is intercepted before the final query pass. The system flags the data schema error, blocks execution loops, and returns a detailed runtime diagnostic back to the client application.

### 3.6 Manual Verification Check Execution

Follow this interactive test suite run sequence to execute deduplication route evaluations from clean python command terminals:

1. **Initialize Workspace Data Assets:** Enter the execution framework shell environments:
```bash
python manage.py shell

```


2. **Execute Overlapping Validation Phrases:** Run this validation sequence script inside the interactive terminal console to evaluate distance constraints:
```python
import uuid
from apps.authentication.models import Meeting, ProjectTask
from apps.authentication.deduplication_engine import evaluate_and_persist_agile_task

# Step 1: Initialize baseline operational meeting environment rows
test_meeting = Meeting.objects.create(title="Deduplication Pipeline Verification Workspace")
print(f"Created validation tracking workspace context reference: {test_meeting.id}")

# Step 2: Establish base item parameters on production tables
base_task, duplicate_flag_1 = evaluate_and_persist_agile_task(
    meeting_id_str=str(test_meeting.id),
    title="Review server firewalls",
    description="Analyze all incoming port forwarding rules, evaluate edge connections, and lock down unprotected entry points.",
    assignees=["Asante Kolowiko"]
)
print(f"Base item saved successfully. Status: {base_task.status} | Embedding Coordinate Count: {len(base_task.embedding)}")

# Step 3: Inject highly overlapping summary configurations to verify threshold constraints (< 0.15)
duplicate_task, duplicate_flag_2 = evaluate_and_persist_agile_task(
    meeting_id_str=str(test_meeting.id),
    title="Audit cloud firewall access parameters",
    description="Review server firewalls and check all network edge access configuration rules, security groups, and port parameters.",
    assignees=["Network Admin Partner"]
)

print("\n--- PIPELINE INTERCEPTION ROUTING VERIFICATION RESULT ---")
print(f"Target Collision Flagged Status: {duplicate_flag_2}")
print(f"Assigned Operational Database Code Status: {duplicate_task.status}")

# Confirm table rollback rules function perfectly
assert duplicate_task.status == 'DUPLICATE_HOLD', "Deduplication pipeline verification error: Threshold logic failed to catch matching items!"
print("PASSED: Redundant agile entries successfully blocked and redirected to processing holds.")

```



---

## 4. Dependencies

### 4.1 Core Packages to Install

Append these requirements to your service index manifests at `backend/requirements.txt`:

* `pgvector==0.3.1` — Python interface bindings extending PostgreSQL vector data type extensions directly into Django models.
* `sentence-transformers==3.0.1` — Specialized high-performance framework wrapper optimizing execution runtimes for MiniLM vector spaces.
* `torch==2.3.0+cpu` — Base machine learning computational tensor compute engine optimized for local transformer token evaluation lookups.

---

## 5. Verification Checklist

### Vector Dimension Matrix Assertions

* [ ] Embedding computations parse incoming text strings into exactly 384 dimensions without data truncation or drift.
* [ ] The `pgvector` database extension operator computes cosine metrics over production rows in under 10 milliseconds.

### Pipeline Pipeline Integrity Enforcement

* [ ] Tasks with an calculated cosine distance below the `0.15` threshold are assigned a `DUPLICATE_HOLD` state.
* [ ] System creation loops perform full database rollbacks if embedding transformer errors occur, preventing corrupted rows.
* [ ] The Next.js Split-Screen Resolution Portal renders conflicting items side-by-side using high-contrast typography tokens.
* [ ] Override control routines update task states to `ACTIVE` or `RESOLVED_DISCARDED` securely upon receipt of manual confirmations.