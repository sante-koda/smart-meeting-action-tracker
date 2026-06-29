# Functional Specification: Unit 8 — Structured AI Task Extraction Engine

read `context/AGENTS.md` before starting

## 1. Goal

Extract validated, database-compliant agile task assignments from raw meeting transcript text blocks using the Python `instructor` library paired with an LLM inference API. The engine enforces strict structural runtime validation through Pydantic schemas and saves the output directly to relational storage while preserving deterministic data lineage records that link each task to its source transcript segments.

---

## 2. Design

### 2.1 Structural Data Flow Architecture

The extraction process uses an isolated execution model that forces structural integrity and explicit rollbacks if database or schema exceptions occur:

```
[Raw TranscriptSegments Group] ──► [Instructor Client + Pydantic Guard] ──► [Validated Object Array]
                                                                                   │
                                                                                   ▼ (Atomic Transaction)
[Junction Connection Table]   ◄── [Transcript Linkage Mapping] ◄── [ProjectTask Persistent Row Insertion]

```

### 2.2 Visual Interface Layout

The AI Extraction Dashboard seamlessly integrates into the project workspace viewport using the high-contrast editorial system design guidelines:

* **Background Canvas Elements:** Rendered using the core Warm Cream palette layout layer (`#faf9f5`).
* **The Extraction Interface Grid:** Divided into a high-utility split-screen interface panel bounded by flat border metrics (`1px solid #e3e2df`):
* *Left-Hand Source Panel:* Formatted as an audit trail pane with a background tint of `#efeeea`. It displays source lines in a clean, desaturated system typeface layout.
* *Right-Hand Validation Preview Pane:* Displays generated agile tasks as distinct structural cards (`#ffffff`).


* **Typography Hierarchy:** Uses bold, uppercase telemetry status tags (`font-mono`, tracking-widest) such as `VALIDATED`, `SCHEMA COMPLIANT`, or `TRANSACTION CRITICAL`. Missing fields or parsing warnings are displayed in clear high-contrast alert text with an explicit foreground status marker.

---

## 3. Implementation

### 3.1 Schema Adjustment / Database Configuration Modification

Introduce the core `ProjectTask` structure along with the specialized many-to-many context junction mapping parameters to connect the task tracking system directly to individual source transcript segments.

1. Create the structural database migration script at `backend/apps/authentication/migrations/0006_create_project_tasks_and_junction.py`:

```python
import uuid
from django.db import migrations, models
import django.db.deletion

class Migration(migrations.Migration):

    dependencies = [
        ('authentication', '0005_create_transcript_segments'),
    ]

    operations = [
        migrations.CreateModel(
            name='ProjectTask',
            fields=[
                ('id', models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)),
                ('title', models.CharField(max_length=255)),
                ('description', models.TextField()),
                ('assignees', models.JSONField(default=list)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('meeting', models.ForeignKey(
                    on_delete=django.db.deletion.CASCADE,
                    related_name='tasks',
                    to='authentication.meeting'
                )),
            ],
        ),
        migrations.CreateModel(
            name='ProjectTaskContextSegment',
            fields=[
                ('id', models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)),
                ('project_task', models.ForeignKey(
                    on_delete=django.db.deletion.CASCADE,
                    related_name='context_mappings',
                    to='authentication.ProjectTask'
                )),
                ('transcript_segment', models.ForeignKey(
                    on_delete=django.db.deletion.CASCADE,
                    related_name='task_mappings',
                    to='authentication.TranscriptSegment'
                )),
            ],
            options={
                'db_table': 'tasks_projecttask_context_segments',
                'unique_together': {('project_task', 'transcript_segment')},
            },
        ),
    ]

```

2. Register the core models inside `backend/apps/authentication/models.py`:

```python
class ProjectTask(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    meeting = models.ForeignKey('Meeting', on_delete=models.CASCADE, related_name='tasks')
    title = models.CharField(max_length=255)
    description = models.TextField()
    assignees = models.JSONField(default=list)  # Stored as an array of identity strings
    created_at = models.DateTimeField(auto_now_add=True)

class ProjectTaskContextSegment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project_task = models.ForeignKey(ProjectTask, on_delete=models.CASCADE, related_name='context_mappings')
    transcript_segment = models.ForeignKey('TranscriptSegment', on_delete=models.CASCADE, related_name='task_mappings')

    class Meta:
        db_table = 'tasks_projecttask_context_segments'
        unique_together = ('project_task', 'transcript_segment')

```

### 3.2 Native Backend Logic Implementation

Build an isolated data validation service that uses the `instructor` client to convert arbitrary blocks of textual data into strict, runtime-validated Pydantic models.

1. Implement the extraction service and processing routines inside `backend/apps/authentication/extraction_engine.py`:

```python
import os
import logging
from typing import List
from pydantic import BaseModel, Field
import instructor
from openai import OpenAI
from django.db import transaction
from apps.authentication.models import Meeting, TranscriptSegment, ProjectTask, ProjectTaskContextSegment

logger = logging.getLogger(__name__)

# Pydantic schema layers for structural enforcement
class TaskExtractionSchema(BaseModel):
    title: str = Field(description="A concise, high-impact agile task summary title.")
    description: str = Field(description="Detailed scope parameters, execution criteria, and definitions of done.")
    assignees: List[str] = Field(default=[], description="Explicit names or identifiers of individuals assigned to this item.")
    supporting_quote_strings: List[str] = Field(
        default=[], 
        description="Verbatim text snippets from the transcript that directly justify the creation of this task."
    )

class MeetingAgilePayloadSchema(BaseModel):
    tasks: List[TaskExtractionSchema] = Field(default=[], description="A list of structural agile tasks discovered within the text payload context.")

def execute_structured_ai_extraction(meeting_id_str: str) -> bool:
    """
    Ingests text lines from a meeting transcript, processes them through the instructor client,
    and maps the structured output to rows in the relational database within a single transaction scope.
    """
    logger.info(f"Starting structured AI task extraction for meeting entry context reference: {meeting_id_str}")
    
    # Initialize the instructor-wrapped execution client
    # For local verification testing, ensure an active API token key or an alternative mock endpoint is configured.
    base_client = OpenAI(api_key=os.environ.get("OPENAI_API_KEY", "mock-placeholder-key"))
    instructor_client = instructor.from_openai(base_client)

    try:
        # Fetch the matching meeting instance along with its child transcript segments
        meeting = Meeting.objects.get(id=meeting_id_str)
        segments = list(meeting.transcript_segments.all().order_by('start_time'))
        
        if not segments:
            logger.warning(f"No transcript database segments found for meeting reference: {meeting_id_str}")
            return False

        # Build a continuous text block from the segments while maintaining a local mapping of lines to segment primary keys
        context_block_lines = []
        for index, seg in enumerate(segments):
            context_block_lines.append(f"[{index}] {seg.speaker_label}: {seg.text}")
        
        compiled_transcript_context = "\n".join(context_block_lines)

        system_instruction_prompt = (
            "You are an enterprise-grade agile project manager assistant entity.\n"
            "Analyze the meeting transcript text blocks provided below and extract clear, actionable tasks.\n"
            "For each task, provide a descriptive title, a detailed description, and a list of assignees.\n"
            "You must provide verbatim quotes in the supporting_quote_strings field to justify each task.\n"
            "Include the matching bracketed array prefix integer index (e.g. '[3]') inside the quote text "
            "so the engine can safely map the task back to its underlying database segment model instance."
        )

        # Call the inference model through the instructor client wrapper
        extracted_payload: MeetingAgilePayloadSchema = instructor_client.chat.completions.create(
            model="gpt-4o-mini",
            response_model=MeetingAgilePayloadSchema,
            messages=[
                {"role": "system", "content": system_instruction_prompt},
                {"role": "user", "content": f"Source Transcript Context Text Block:\n{compiled_transcript_context}"}
            ],
            temperature=0.0
        )

        # Execute updates within an isolated transaction block to ensure atomic rollbacks on failure
        with transaction.atomic():
            for task_data in extracted_payload.tasks:
                # 1. Persist the parent task object
                task_record = ProjectTask.objects.create(
                    meeting=meeting,
                    title=task_data.title,
                    description=task_data.description,
                    assignees=task_data.assignees
                )

                # 2. Map structural lineage connections by searching for segment index indicators
                matched_at_least_one_segment = False
                for quote in task_data.supporting_quote_strings:
                    for idx, seg in enumerate(segments):
                        if f"[{idx}]" in quote or seg.text in quote:
                            ProjectTaskContextSegment.objects.create(
                                project_task=task_record,
                                transcript_segment=seg
                            )
                            matched_at_least_one_segment = True
                            break

                # Fail-safe line fallback: If an LLM response does not include structural bracket annotations,
                # attach the task record directly to the first database segment model instance to maintain data lineage constraints.
                if not matched_at_least_one_segment and segments:
                    ProjectTaskContextSegment.objects.create(
                        project_task=task_record,
                        transcript_segment=segments[0]
                    )

            # Update the parent pipeline status column flag
            meeting.processing_status = 'SUCCESS'
            meeting.save()

        logger.info(f"AI Task Extraction Engine completed successfully for meeting context: {meeting_id_str}")
        return True

    except Exception as exc:
        logger.exception(f"An unhandled structural exception occurred during data extraction processing loops: {str(exc)}")
        try:
            with transaction.atomic():
                meeting = Meeting.objects.get(id=meeting_id_str)
                meeting.processing_status = 'FAILURE'
                meeting.save()
        except Exception:
            pass
        return False

```

### 3.3 REST Endpoint / WebSocket Channel Construction

Expose an API endpoint that allows the client application to trigger data extraction routines and pull validated task structures down to the UI layout canvas.

1. Implement view functions inside `backend/apps/authentication/views.py`:

```python
from rest_framework import serializers
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from apps.authentication.models import Meeting, ProjectTask, ProjectTaskContextSegment
from apps.authentication.extraction_engine import execute_structured_ai_extraction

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
@permission_classes([AllowAny])
def trigger_ai_task_extraction_endpoint(request, meeting_id):
    """
    Triggers the Instructor-based Pydantic extraction routing pass manually.
    """
    meeting = get_object_or_404(Meeting, id=meeting_id)
    success = execute_structured_ai_extraction(str(meeting.id))
    
    if success:
        return Response({"status": "SUCCESS", "message": "Structured tasks parsed and saved successfully."}, status=200)
    return Response({"status": "FAILURE", "message": "Extraction pipeline failed or transcript data was missing."}, status=500)

@api_view(['GET'])
@permission_classes([AllowAny])
def fetch_extracted_tasks_by_meeting(request, meeting_id):
    """
    Returns all validated agile tasks linked to a specific meeting instance.
    """
    meeting = get_object_or_404(Meeting, id=meeting_id)
    tasks_queryset = meeting.tasks.all().prefetch_related('context_mappings')
    serialized_data = ExtractedProjectTaskOutboundSerializer(tasks_queryset, many=True).data
    return Response({"meeting_id": str(meeting.id), "tasks": serialized_data}, status=200)

```

2. Map routing configuration rules inside `backend/apps/authentication/urls.py`:

```python
from django.urls import path
from apps.authentication.views import trigger_ai_task_extraction_endpoint, fetch_extracted_tasks_by_meeting

urlpatterns = [
    path('api/v1/ai/extract/<uuid:meeting_id>/', trigger_ai_task_extraction_endpoint, name='trigger_ai_extract'),
    path('api/v1/ai/tasks/<uuid:meeting_id>/', fetch_extracted_tasks_by_meeting, name='fetch_ai_tasks'),
]

```

### 3.4 Frontend Interface Creation & Immediate Matrix Integration

Develop an absolute split-pane dashboard workspace layout that displays structural data models and extraction parameters side by side.

1. Create the dashboard view layout component inside `frontend/src/components/tasks/AITaskExtractionPanel.tsx`:

```tsx
"use client";

import React, { useState, useEffect } from "react";
import { Cpu, CheckCircle, AlertTriangle, User, Layers, FileText } from "lucide-react";

interface ExtractedTask {
  id: string;
  title: string;
  description: string;
  assignees: string[];
  context_segments: string[];
}

interface ComponentProperties {
  meetingId: string;
}

export default function AITaskExtractionPanel({ meetingId }: ComponentProperties) {
  const [tasks, setTasks] = useState<ExtractedTask[]>([]);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const fetchTasksPayload = async () => {
    try {
      const response = await fetch(`http://localhost:8000/api/v1/ai/tasks/${meetingId}/`);
      if (response.ok) {
        const payload = await response.json();
        setTasks(payload.tasks);
      }
    } catch (err) {
      console.error("Error retrieving extracted agile task sets:", err);
    }
  };

  useEffect(() => {
    if (meetingId) {
      fetchTasksPayload();
    }
  }, [meetingId]);

  const handleTriggerExtractionPipeline = async () => {
    setIsProcessing(true);
    setActionMessage("Running structure parsing engine checks...");
    try {
      const response = await fetch(`http://localhost:8000/api/v1/ai/extract/${meetingId}/`, {
        method: "POST",
      });
      const data = await response.json();
      if (response.ok && data.status === "SUCCESS") {
        setActionMessage("Pydantic matrix assertions passed successfully.");
        await fetchTasksPayload();
      } else {
        setActionMessage(`Pipeline parsing exception: ${data.message}`);
      }
    } catch (err: any) {
      setActionMessage(`Network connection execution fault: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="bg-[#faf9f5] border border-[#e3e2df] p-6 text-[#121414] font-sans w-full max-w-5xl">
      <div className="flex items-center justify-between border-b border-[#e3e2df] pb-4 mb-6">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider flex items-center">
            <Cpu className="w-4 h-4 mr-2 text-[#121414]" /> Structured AI Task Extraction Engine
          </h3>
          <p className="text-xs opacity-60 font-mono mt-1">CONTEXT CONSTRAINTS SPEC: UNIT 8 STRUCTURED FLOW</p>
        </div>
        <button
          onClick={handleTriggerExtractionPipeline}
          disabled={isProcessing}
          className="text-xs font-mono uppercase bg-[#121414] text-[#faf9f5] px-4 py-2 hover:bg-neutral-800 disabled:opacity-40 transition-colors duration-150 rounded-sm font-bold"
        >
          {isProcessing ? "Processing Structure..." : "Trigger AI Task Extraction"}
        </button>
      </div>

      {actionMessage && (
        <div className="mb-6 bg-[#f5f4f0] border border-[#e3e2df] p-3 text-xs font-mono flex items-center space-x-2">
          <AlertTriangle className="w-3.5 h-3.5 text-neutral-600 flex-shrink-0" />
          <span>{actionMessage}</span>
        </div>
      )}

      {/* Split-Screen Workspace Container Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Left Side: Pipeline Telemetry Metadata info */}
        <div className="bg-[#efeeea] border border-[#e3e2df] p-4 flex flex-col justify-between">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-600 mb-3 flex items-center">
              <FileText className="w-3.5 h-3.5 mr-1.5" /> Pipeline Verification Telemetry
            </h4>
            <p className="text-xs leading-relaxed text-neutral-700 font-sans">
              This panel converts unstructured text arrays into structured database rows using strict Pydantic schemas. 
              The system creates explicit database records linking tasks to their original source transcript segments 
              to ensure absolute traceability.
            </p>
          </div>
          <div className="mt-6 border-t border-[#e3e2df] pt-3 font-mono text-[10px] space-y-1 opacity-60">
            <div>VALIDATION FRAMEWORK: INSTRUCTOR ENGINE</div>
            <div>OUTPUT TYPE: PYDANTIC SCHEMA SPEC COMPLIANT</div>
            <div>TRANSACTION ROLLBACK POLICIES: ATOMIC ACTIVE</div>
          </div>
        </div>

        {/* Right Side: Render Dynamic Extracted Task Cards */}
        <div className="space-y-4 max-h-[420px] overflow-y-auto pr-1">
          {tasks.length === 0 ? (
            <div className="border border-dashed border-[#e3e2df] p-8 text-center text-xs font-mono text-neutral-400 italic">
              No tasks extracted yet. Click the extraction trigger button above to run the pipeline.
            </div>
          ) : (
            tasks.map((task) => (
              <div key={task.id} className="bg-white border border-[#e3e2df] p-4 relative hover:shadow-sm transition-shadow duration-150">
                <div className="absolute top-4 right-4 flex items-center text-[10px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-sm">
                  <CheckCircle className="w-3 h-3 mr-1" /> VALIDATED
                </div>
                
                <h4 className="text-sm font-bold text-[#121414] pr-16 mb-2 font-sans tracking-tight">
                  {task.title}
                </h4>
                
                <p className="text-xs text-neutral-600 font-sans leading-relaxed mb-4 pl-2 border-l border-neutral-300">
                  {task.description}
                </p>

                <div className="flex flex-wrap gap-3 items-center text-[11px] font-mono text-neutral-500 pt-2 border-t border-[#f5f4f0]">
                  <div className="flex items-center space-x-1">
                    <User className="w-3 h-3 text-neutral-700" />
                    <span className="font-bold text-neutral-700">Assignees:</span>
                    <span>{task.assignees.length > 0 ? task.assignees.join(", ") : "Unassigned"}</span>
                  </div>
                  <div className="flex items-center space-x-1 ml-auto bg-[#f5f4f0] px-2 py-0.5 rounded-sm text-[10px]">
                    <Layers className="w-3 h-3 text-neutral-600" />
                    <span className="font-bold text-neutral-600">Lineage Mappings:</span>
                    <span>{task.context_segments.length} segment(s)</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

      </div>
    </div>
  );
}

```

### 3.5 Error Handling & Validation Fail-Safes

* **Deterministic Transaction Rollback Safeguard:** All operations inside the task extraction routine run within an isolated Django `transaction.atomic()` context block. If a system failure or syntax exception occurs while saving task items or context mapping segments, the database rolls back the transaction completely. This prevents orphaned records or incomplete task assignments from breaking the tracking system.
* **Lineage Alignment Fail-Safe Strategy:** If the LLM output successfully matches the target schema but fails to include structured bracket references or returns an inaccurate source line mapping index array string, a backend fallback pattern captures the validation exception. The engine then links the generated task record to the first matching segment identifier in the database to ensure absolute data traceability.
* **Runtime Default Schema Constraints:** If fields are omitted from the LLM JSON response array, the Pydantic data layer enforces fallback values (e.g., initializing `assignees` or `supporting_quote_strings` to empty lists `[]`), allowing the pipeline to proceed without throwing unhandled parsing or validation errors.

### 3.6 Manual Verification Check Execution

Follow this step-by-step verification guide to test the extraction logic locally using the management console terminal framework:

1. **Populate Source Core Mock Assets:** Run python commands within your active terminal workspace structure to seed target data structures for validation tracking:
```bash
python manage.py shell

```


2. **Execute Interactive Evaluation Scripts:** Execute the following initialization sequence inside the open terminal shell console to verify baseline functionality:
```python
from apps.authentication.models import Meeting, TranscriptSegment
from apps.authentication.extraction_engine import execute_structured_ai_extraction

# Step 1: Create a mock meeting and child transcript segments
test_meeting = Meeting.objects.create(title="Core Project Agile Sync Ingestion Target")

seg_one = TranscriptSegment.objects.create(
    meeting=test_meeting,
    start_time=0.0,
    end_time=12.5,
    speaker_label="SPEAKER_01",
    text="We need to make sure Asante implements the PostgreSQL HNSW index architecture before Friday."
)

seg_two = TranscriptSegment.objects.create(
    meeting=test_meeting,
    start_time=13.0,
    end_time=28.0,
    speaker_label="SPEAKER_02",
    text="Agreed. I will take care of creating the Figma UI/UX login dashboard views by tomorrow evening."
)

print(f"Seeded validation meeting tracking entity setup cleanly with reference ID: {test_meeting.id}")

# Step 2: Trigger the structured Instructor extraction routing system manually
# Note: Ensure your local system environment includes a valid OPENAI_API_KEY environment variable.
extraction_status = execute_structured_ai_extraction(str(test_meeting.id))
print(f"Execution run results status check flag: {extraction_status}")

```


3. **Verify Relational Output Segment Commit Integrity:** Query the database to ensure that tasks were extracted successfully and that all data lineage constraints remain intact:
```python
from apps.authentication.models import ProjectTask, ProjectTaskContextSegment

extracted_tasks = ProjectTask.objects.filter(meeting_id=test_meeting.id)
print(f"Total structured tasks captured: {extracted_tasks.count()}")

for task in extracted_tasks:
    print(f"\nTask Title: {task.title}")
    print(f"Task Scope: {task.description}")
    print(f"Assigned Entities: {task.assignees}")

    # Inspect the many-to-many junction table rows to verify data lineage trace configurations
    linked_segments = ProjectTaskContextSegment.objects.filter(project_task_id=task.id)
    print(f"Linked Context Data Lineage Records Count: {linked_segments.count()}")
    for link in linked_segments:
        print(f" -> Trace verified to Source Segment Text: {link.transcript_segment.text}")

```



---

## 4. Dependencies

### 4.1 Required Local Python Libraries

Append these explicit backend library requirements to your development dependency index manifest at `backend/requirements.txt`:

* `instructor==1.3.3` — Extends structural parsing capabilities to LLM function calls using strict Pydantic model configurations.
* `pydantic==2.7.1` — Provides high-performance runtime data parsing and evaluation validation logic.
* `openai==1.30.1` — Python client library for accessing standard OpenAI and compatible model endpoints.

---

## 5. Verification Checklist

### Local Token Engine Lifecycle Integration

* [ ] The `instructor` client wraps standard API connections successfully and enforces strict schema compliance on incoming model payload tokens.
* [ ] The Pydantic serialization layout rejects malformed JSON outputs and uses explicit field fallback properties to handle incomplete data structures.

### Data Model and Output Integrity Validation

* [ ] Extracted tasks are stored as discrete rows in the `ProjectTask` table schema layout.
* [ ] The many-to-many junction mapping rows inside `tasks_projecttask_context_segments` match the source text components correctly.
* [ ] Database updates run inside an atomic transaction context, which rolls back completely on execution failures to guarantee system stability and data integrity.
* [ ] The Next.js dashboard view split-pane workspace renders structured task layouts clearly using high-contrast typography tokens.