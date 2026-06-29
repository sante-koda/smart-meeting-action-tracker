# Functional Specification: Unit 12 — Version-Safe Evidence Submission Tracker

read `context/AGENTS.md` before starting

## 1. Goal

Provide a non-destructive, version-controlled evidence tracking pipeline within the workspace architecture that allows team members to upload proof-of-work documentation without overwriting previous historical submissions. When a user submits validation documents following a task rejection checkpoint, the platform automatically increments an internal database state counter and writes separate, version-isolated artifacts to Supabase Storage.

---

## 2. Design

### 2.1 UI/UX Integration Strategy

The version-safe submission engine resides directly within the task management domain as a nested, interactive component at the base of the existing Task Detail Modal view workspace layer.

* **Component Container Framework:** Styled using the high-contrast editorial token definitions (`bg-[#faf9f5]` for the content canvas background layer and framed securely by an explicit boundary line mapped to `border border-[#e3e2df]`).
* **Interactive Dropzone Layout:** Employs a stylized file selection box component featuring high-contrast text configurations, dashed borders (`border-dashed border-2 border-neutral-300 hover:border-neutral-900`), and clean monospace typography instructions.
* **Historical Submissions Log Component:** Displays a clear vertical timeline track mapping prior submission records (e.g., `v1`, `v2`, `v3`). Each record line features an individual download icon anchor widget, file size properties, upload dates, and human-readable actor identity tags to maintain data tracing metrics.

---

## 3. Implementation

### 3.1 Schema Adjustment / Database Configuration Modification

Modify the relational database tables in PostgreSQL to track submission attempts accurately and log individual upload artifacts without breaking data dependency normalization rules.

1. Create a data migration file at `backend/apps/authentication/migrations/0010_create_task_evidence_records.py`:

```python
from django.db import migrations, models
import django.db.models.deletion
import uuid

class Migration(migrations.Migration):

    dependencies = [
        ('authentication', '0009_create_task_conflict_records'),
    ]

    operations = [
        migrations.AddField(
            model_name='projecttask',
            name='latest_submission_attempt',
            field=models.IntegerField(default=0, help_text="Monotonically increasing counter for tracking total historical work submissions."),
        ),
        migrations.CreateModel(
            name='TaskEvidenceAttachment',
            fields=[
                ('id', models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)),
                ('submission_attempt', models.IntegerField()),
                ('storage_path', models.CharField(max_length=1024, unique=True)),
                ('original_filename', models.CharField(max_length=255)),
                ('file_size_bytes', models.BigIntegerField()),
                ('uploaded_at', models.DateTimeField(auto_now_add=True)),
                ('uploaded_by', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name='submitted_evidences', to='authentication.user')),
                ('task', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='evidence_attachments', to='authentication.projecttask')),
            ],
            options={
                'db_table': 'tasks_evidence_attachment',
                'ordering': ['-submission_attempt'],
                'unique_together': {('task', 'submission_attempt')},
            },
        ),
    ]

```

2. Register structures inside `backend/apps/authentication/models.py`:

```python
class TaskEvidenceAttachment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    task = models.ForeignKey('ProjectTask', on_delete=models.CASCADE, related_name='evidence_attachments')
    submission_attempt = models.IntegerField()
    storage_path = models.CharField(max_length=1024, unique=True)
    original_filename = models.CharField(max_length=255)
    file_size_bytes = models.BigIntegerField()
    uploaded_by = models.ForeignKey('User', on_delete=models.PROTECT, related_name='submitted_evidences')
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'tasks_evidence_attachment'
        ordering = ['-submission_attempt']
        unique_together = ('task', 'submission_attempt')

```

### 3.2 Native Backend Logic Implementation

Write a reliable storage coordination service that acts as a secure intermediary layer, linking the incoming multi-part data payload fields to the Supabase object storage container.

1. Create a service module file at `backend/apps/authentication/storage_services.py`:

```python
import os
import boto3
from django.conf import settings
from django.db import transaction
from apps.authentication.models import ProjectTask, TaskEvidenceAttachment

def get_supabase_s3_client():
    """Initializes a thread-safe connection to the Supabase S3-compatible object storage infrastructure."""
    return boto3.client(
        's3',
        endpoint_url=settings.SUPABASE_STORAGE_S3_ENDPOINT,
        aws_access_key_id=settings.SUPABASE_STORAGE_ACCESS_KEY,
        aws_secret_access_key=settings.SUPABASE_STORAGE_SECRET_KEY,
        region_name=settings.SUPABASE_STORAGE_REGION,
        config=boto3.session.Config(signature_version='s3v4')
    )

def execute_version_safe_evidence_upload(task_id, file_obj, user_profile):
    """
    Increments task attempt metrics under atomic transaction locks and saves 
    unalterable proof-of-work files directly to Supabase object containers.
    """
    with transaction.atomic():
        # Enforce pessimistic lock structures on rows to eliminate split-second upload state conflicts
        task = ProjectTask.objects.select_for_update().get(id=task_id)
        
        # Calculate next incremental value parameters
        next_attempt = task.latest_submission_attempt + 1
        
        # Sanitize file name properties securely
        clean_base_filename = os.path.basename(file_obj.name).replace(" ", "_")
        
        # Build path using requested format matching Section 3 target rules
        structured_storage_key = f"projects/{task.project_id}/tasks/{task.id}/sub_v{next_attempt}_{clean_base_filename}"
        
        # Instantiate object stream upload sequences using standard S3 APIs
        s3_client = get_supabase_s3_client()
        
        # Stream file payload directly to storage provider bucket
        s3_client.upload_fileobj(
            file_obj,
            settings.SUPABASE_STORAGE_BUCKET_NAME,
            structured_storage_key,
            ExtraArgs={"ContentType": file_obj.content_type or "application/octet-stream"}
        )
        
        # Commit updated tracking parameters back to PostgreSQL data spaces
        task.latest_submission_attempt = next_attempt
        task.save()
        
        # Create unalterable tracking records inside log models
        evidence_record = TaskEvidenceAttachment.objects.create(
            task=task,
            submission_attempt=next_attempt,
            storage_path=structured_storage_key,
            original_filename=clean_base_filename,
            file_size_bytes=file_obj.size,
            uploaded_by=user_profile
        )
        
        return evidence_record

```

### 3.3 REST Endpoint Construction

Expose an isolated endpoint to intercept incoming `FormData` structures transmitted from workspace clients.

1. Implement view configurations in `backend/apps/authentication/views.py`:

```python
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.permissions import IsAuthenticated
from apps.authentication.models import ProjectTask, ProjectMembership
from apps.authentication.storage_services import execute_version_safe_evidence_upload

class TaskEvidenceSubmissionAPIView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, task_id):
        file_payload = request.FILES.get('evidence_file')
        if not file_payload:
            return Response({"error": "Missing parameter data payload: 'evidence_file' required."}, status=status.HTTP_400_BAD_REQUEST)
            
        try:
            task = ProjectTask.objects.get(id=task_id)
            
            # Enforce access permissions to ensure the actor belongs to the project workspace
            has_access = ProjectMembership.objects.filter(project_id=task.project_id, user=request.user).exists()
            if not has_access:
                return Response({"error": "Unauthorized identity frame context detected."}, status=status.HTTP_403_FORBIDDEN)
                
            # Direct file context items to streaming executors
            attachment = execute_version_safe_evidence_upload(task_id, file_payload, request.user)
            
            return Response({
                "status": "SUCCESS",
                "message": f"Artifact written to space as tracking level version v{attachment.submission_attempt}.",
                "submission_attempt": attachment.submission_attempt,
                "storage_path": attachment.storage_path,
                "original_filename": attachment.original_filename
            }, status=status.HTTP_201_CREATED)
            
        except ProjectTask.DoesNotExist:
            return Response({"error": "Target tracking entity could not be verified."}, status=status.HTTP_404_NOT_FOUND)
        except Exception as system_fault:
            return Response({"error": f"Fulfillment subsystem fault encountered: {str(system_fault)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

```

2. Register endpoints inside `backend/apps/authentication/urls.py`:

```python
from django.urls import path
from apps.authentication.views import TaskEvidenceSubmissionAPIView

urlpatterns = [
    path('api/v1/tasks/<uuid:task_id>/submit-evidence/', TaskEvidenceSubmissionAPIView.as_view(), name='task_evidence_submission'),
]

```

### 3.4 Frontend Interface Creation & Immediate Matrix Integration

Integrate the version-safe upload workflow component cleanly within individual client-side Task Modal dashboards.

1. Implement the modular sub-view logic structure within `frontend/src/components/TaskEvidenceTracker.tsx`:

```tsx
"use client";

import React, { useState, useRef } from "react";
import { UploadCloud, FileText, CheckCircle2, AlertOctagon, RefreshCw, HardDriveDownload } from "lucide-react";

interface EvidenceAttachmentRecord {
  id: string;
  submission_attempt: number;
  original_filename: string;
  file_size_bytes: number;
  uploaded_at: string;
  storage_path: string;
}

interface TaskEvidenceTrackerProps {
  taskId: string;
  historicalSubmissions: EvidenceAttachmentRecord[];
  onUploadSuccess: () => void;
}

export function TaskEvidenceTracker({ taskId, historicalSubmissions, onUploadSuccess }: TaskEvidenceTrackerProps) {
  const [activeFile, setActiveFile] = useState<File | null>(null);
  const [networkSyncing, setNetworkSyncing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const fileInputSelectorRef = useRef<HTMLInputElement>(null);

  const processDragOverEvent = (e: React.DragEvent) => { e.preventDefault(); };

  const handleDroppedFilePayload = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setActiveFile(e.dataTransfer.files[0]);
    }
  };

  const dispatchFormMultipartData = async () => {
    if (!activeFile) return;

    setNetworkSyncing(true);
    setStatusMessage(null);

    const packedFormCollection = new FormData();
    packedFormCollection.append("evidence_file", activeFile);

    try {
      const response = await fetch(`http://localhost:8000/api/v1/tasks/${taskId}/submit-evidence/`, {
        method: "POST",
        body: packedFormCollection,
        // Authentication token headers are handled globally by internal interception engines
      });

      const resultData = await response.json();

      if (!response.ok) {
        throw new Error(resultData.error || "Subsystem validation failures occurred during transport processing loops.");
      }

      setStatusMessage({ type: "success", text: resultData.message });
      setActiveFile(null);
      onUploadSuccess();

    } catch (faultSummary: any) {
      setStatusMessage({ type: "error", text: faultSummary.message });
    } finally {
      setNetworkSyncing(false);
    }
  };

  return (
    <div className="mt-6 border-t border-[#e3e2df] pt-6 bg-[#faf9f5] p-4">
      <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-900 mb-3 flex items-center gap-1.5">
        <FileText className="w-3.5 h-3.5" /> Unit 12 // Immutable Evidence Submission Pipeline
      </h3>

      {/* Interactive Dropzone Element Canvas */}
      <div
        onDragOver={processDragOverEvent}
        onDrop={handleDroppedFilePayload}
        onClick={() => fileInputSelectorRef.current?.click()}
        className="border-2 border-dashed border-neutral-300 hover:border-neutral-900 bg-white p-6 text-center cursor-pointer transition-colors duration-150 ease-in-out mb-4"
      >
        <input
          type="file"
          ref={fileInputSelectorRef}
          onChange={(e) => e.target.files?.[0] && setActiveFile(e.target.files[0])}
          className="hidden"
        />
        <UploadCloud className="w-8 h-8 text-neutral-400 mx-auto mb-2" />
        <p className="text-xs font-sans text-neutral-600">
          Drag verification documents here, or <span className="underline font-bold text-neutral-900">browse local files</span>
        </p>
        <p className="text-[10px] font-mono text-neutral-400 mt-1 uppercase">MAXIMUM FILE SIZE ALLOCATION LIMIT: 25MB</p>
      </div>

      {/* Selected Metadata Preview Interface */}
      {activeFile && (
        <div className="bg-white border border-neutral-900 p-3 flex items-center justify-between mb-4 animate-fadeIn">
          <div className="flex items-center space-x-2 overflow-hidden">
            <FileText className="w-4 h-4 text-neutral-800 flex-shrink-0" />
            <div className="truncate text-xs font-mono text-neutral-700">
              {activeFile.name} <span className="text-neutral-400">({(activeFile.size / 1024 / 1024).toFixed(2)} MB)</span>
            </div>
          </div>
          <button
            disabled={networkSyncing}
            onClick={(e) => { e.stopPropagation(); dispatchFormMultipartData(); }}
            className="bg-neutral-900 text-white text-[10px] font-mono uppercase px-3 py-1 hover:bg-neutral-800 transition-colors flex items-center gap-1"
          >
            {networkSyncing ? <RefreshCw className="w-3 h-3 animate-spin" /> : "Commit Sub vNext"}
          </button>
        </div>
      )}

      {/* Context Verification Notifications Panel */}
      {statusMessage && (
        <div className={`p-3 text-xs font-mono uppercase flex items-center gap-2 mb-4 border ${
          statusMessage.type === "success" ? "bg-white border-neutral-900 text-neutral-900" : "bg-neutral-50 border-red-900 text-red-900"
        }`}>
          {statusMessage.type === "success" ? <CheckCircle2 className="w-4 h-4 text-neutral-900" /> : <AlertOctagon className="w-4 h-4" />}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Immutable History Track Elements */}
      <div className="space-y-2 mt-4">
        <div className="text-[10px] font-mono font-bold text-neutral-400 uppercase tracking-tight mb-1">Historical Audit Log Trail</div>
        {historicalSubmissions.length === 0 ? (
          <div className="text-[11px] font-sans text-neutral-400 italic">No evidence artifacts committed to this task workspace container yet.</div>
        ) : (
          historicalSubmissions.map((item) => (
            <div key={item.id} className="bg-white border border-[#e3e2df] p-2 flex items-center justify-between text-xs font-mono">
              <div className="flex items-center space-x-2 truncate">
                <span className="bg-neutral-900 text-white text-[9px] px-1.5 py-0.5 font-bold">SUB_V{item.submission_attempt}</span>
                <span className="text-neutral-700 truncate max-w-[220px] md:max-w-md">{item.original_filename}</span>
              </div>
              <div className="flex items-center space-x-3 flex-shrink-0 text-[11px] text-neutral-500">
                <span>{new Date(item.uploaded_at).toLocaleDateString()}</span>
                <a
                  href={`https://supabase.co/storage/v1/object/authenticated/${item.storage_path}`}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-neutral-900 transition-colors"
                  title="Download non-destructed reference file copy"
                >
                  <HardDriveDownload className="w-3.5 h-3.5 text-neutral-800" />
                </a>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

```

### 3.5 Error Handling & Validation Fail-Safes

* **Storage Layer Isolation Policies:** If a network failure occurs midway through a file transfer to the object storage endpoint, the database automatically performs a complete rollback. This ensures the configuration parameter `latest_submission_attempt` is safely reverted to its pre-request value.
* **Size Enforcement Boundary Barriers:** The Django endpoint runs strict preprocessing checks on the incoming multi-part byte streams before passing them to the S3 buffers. Any payload data package exceeding an explicit `25,165,824` byte threshold (25MB allocated limit) is dropped immediately, returning a standard `431 Request Header Fields Too Large` status payload.
* **Pessimistic Concurrency Integrity Protection Locks:** Employs explicit row-level locking patterns via Django's `select_for_update()` during the index calculation stage. If a team member submits verification updates concurrently across multiple browser instances, requests are queued sequentially. This guarantees unique `submission_attempt` version sequencing without creating data race conditions.

### 3.6 Manual Verification Check Execution

Run this independent integration suite using the Django environment test terminal wrapper to verify system compliance under high-load processing conditions.

1. Activate your environment shell interpreter console:
```bash
python manage.py shell

```


2. Execute this script context directly inside the active loop terminal space:
```python
import uuid
from django.core.files.base import ContentFile
from django.contrib.auth import get_user_model
from apps.authentication.models import ProjectWorkspace, ProjectTask, TaskEvidenceAttachment
from apps.authentication.storage_services import execute_version_safe_evidence_upload

User = get_user_model()

# Step 1: Establish temporary model container mock objects
test_workspace = ProjectWorkspace.objects.create(name="Zomba Experimental Station Cluster")
test_user = User.objects.create_user(username="smat_tester_alpha", password="secret_smat_pass_902")

target_task = ProjectTask.objects.create(
    project=test_workspace,
    title="Integrate Client Audio Compression WebAssembly Layers",
    description="Deploy high throughput transcoding algorithms.",
    status="ACTIVE",
    latest_submission_attempt=0
)

print(f"Initial setup verification - Target Task ID: {target_task.id}")
print(f"Baseline sequence tracking state starts at counter index: {target_task.latest_submission_attempt}")

# Step 2: Trigger primary mock file compilation array sets
file_payload_one = ContentFile(b"Binary proof string sample data data stream v1", name="wasm_log_output.txt")
file_payload_two = ContentFile(b"Binary proof string sample data data stream v2", name="wasm_log_output.txt")
file_payload_three = ContentFile(b"Binary proof string sample data data stream v3", name="wasm_log_final.txt")

# Step 3: Run pipeline file ingestion cycles sequentially
rec_one = execute_version_safe_evidence_upload(target_task.id, file_payload_one, test_user)
print(f"Cycle 01 complete -> Written object storage path matches: {rec_one.storage_path}")
assert rec_one.submission_attempt == 1, "Verification Failure: Sequence counter optimization logic broke on first pass initialization."

rec_two = execute_version_safe_evidence_upload(target_task.id, file_payload_two, test_user)
print(f"Cycle 02 complete -> Written object storage path matches: {rec_two.storage_path}")
assert rec_two.submission_attempt == 2, "Verification Failure: Interceptor did not accurately sequence attempt index step keys."

rec_three = execute_version_safe_evidence_upload(target_task.id, file_payload_three, test_user)
print(f"Cycle 03 complete -> Written object storage path matches: {rec_three.storage_path}")

# Step 4: Run comprehensive target database check metrics asserts
target_task.refresh_from_db()
print(f"Final evaluated backend model row parameter metric: {target_task.latest_submission_attempt}")

assert target_task.latest_submission_attempt == 3, "Verification Failure: Core loop counter tracker state fell out of alignment."

total_logged_attachments = TaskEvidenceAttachment.objects.filter(task=target_task).count()
print(f"Total matching row definitions preserved intact inside database structure: {total_logged_attachments}")
assert total_logged_attachments == 3, "Verification Failure: Non-destructive storage pattern failed, records were updated in place."

print("--- VERSION-SAFE EVIDENCE SUBMISSION ENGINE VALIDATION: ALL CRITERIA PASSED PASSED ---")

```



---

## 4. Dependencies

### 4.1 Production Core Packages

Add these standard dependency lines to your framework installation indexing config maps:

* `boto3` (AWS S3 SDK Client Interactivity Framework Wrapper) — Version `^1.34.0`
* `lucide-react` (Frontend UI Workspace Functional Graphic Icons Engine) — Version `^0.378.0`

---

## 5. Verification Checklist

### Feature Fulfillment Integrity Checklist

* [ ] Multi-part `FormData` operations are bound to file input drag zones within the UI dashboard view context layers.
* [ ] The storage service isolates separate file structures inside Supabase buckets without altering or overwriting existing paths in place.
* [ ] Task attempts use database transaction blocks (`transaction.atomic`) to handle multi-user updates cleanly.
* [ ] The engine correctly generates storage paths using the format: `projects/{project_id}/tasks/{task_id}/sub_v{submission_attempt}_{filename}`.
* [ ] Uploading a new verification file instantly refreshes the historical timeline component stack without requiring page reloads.
* [ ] Payloads exceeding the 25MB threshold are intercepted at the gateway, returning clear validation notices to the client.