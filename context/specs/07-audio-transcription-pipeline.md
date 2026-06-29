# Functional Specification: Unit 7 — Audio Transcription Pipeline (Whisper Integration)

read `context/AGENTS.md` before starting

## 1. Goal

Integrate the high-performance `faster-whisper` engine into the native Celery background compute worker layer to decode binary MP3 audio streams asynchronously. The pipeline parses local meeting media assets into sequential, timestamp-bounded textual components and commits them with millisecond accuracy to relational database rows.

---

## 2. Design

### 2.1 Audio Data Processing & Token Flow Topology

The transcription subsystem reads finalized local audio binaries from disk, feeds the byte stream through memory-mapped vector structures, and streams generated sentence segments sequentially back to the application engine:

```
[Local Audio File (.mp3)] ──► [Celery Worker Core] ──► [faster-whisper Local Execution Engine]
                                                                  │
                                                                  ▼ (Iterative Segment Yields)
[Frontend Dashboard UI] ◄── (Polled REST Endpoint) ◄── [TranscriptSegment Table Commit]

```

### 2.2 Visual Layout & Text Formatting System

The transcription interface integrates directly into the primary workspace layout container, maintaining the minimal editorial styling framework:

* **Layout Canvas Backdrop:** Follows the Light Mode palette structure (`#faf9f5`).
* **The Transcript Container Card:** Wrapped in a clean container block using a subtle contrast layer (`#f5f4f0`) bounded by a flat border stroke (`1px solid #e3e2df`).
* **Typography Stack:** Text strings are displayed using readable system fonts, while chronological telemetry lines utilize strict monospace alignments (`font-mono` tracking, color matching text boundaries at `#121414`):
* *Timestamp Block:* Bounded within absolute markers, e.g., `[00:04.12 -> 00:08.45]` with an entry opacity of 50%.
* *Speaker Label Badge:* Emitted as uppercase raw identifiers (`SPEAKER_00:`) typeset in a bold text variant preceding the transcribed string element.



---

## 3. Implementation

### 3.1 Schema Adjustment / Database Configuration Modification

Establish a normalized relational layout table to track incoming text fragments chronologically without drifting out of synchronization with the core `Meeting` parent entity.

1. Author the Django schema modification file at `backend/apps/authentication/migrations/0005_create_transcript_segments.py`:

```python
import uuid
from django.db import migrations, models
import django.db.models.deletion

class Migration(migrations.Migration):

    dependencies = [
        ('authentication', '0004_add_processing_states'),
    ]

    operations = [
        migrations.CreateModel(
            name='TranscriptSegment',
            fields=[
                ('id', models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)),
                ('start_time', models.FloatField(db_index=True)),
                ('end_time', models.FloatField()),
                ('speaker_label', models.CharField(default='SPEAKER_UNKNOWN', max_length=64)),
                ('text', models.TextField()),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('meeting', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='transcript_segments',
                    to='authentication.meeting'
                )),
            ],
            options={
                'ordering': ['start_time'],
            },
        ),
    ]

```

2. Register the table blueprint within the application framework file at `backend/apps/authentication/models.py`:

```python
class TranscriptSegment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    meeting = models.ForeignKey('Meeting', on_delete=models.CASCADE, related_name='transcript_segments')
    start_time = models.FloatField(db_index=True) # Elapsed seconds marker for segment opening
    end_time = models.FloatField()                 # Elapsed seconds marker for segment closure
    speaker_label = models.CharField(max_length=64, default="SPEAKER_UNKNOWN")
    text = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['start_time']

```

### 3.2 Native Backend Logic Implementation

Configure a thread-isolated compute module initialized to handle `faster-whisper` inference calls locally using a CPU-optimized execution profile.

1. Implement the task execution logic framework within `backend/apps/authentication/tasks.py`:

```python
import os
import logging
from celery import shared_task
from django.db import transaction
from apps.authentication.models import Meeting, TranscriptSegment
from faster_whisper import WhisperModel

logger = logging.getLogger(__name__)

# Initialize model into system memory during Celery context worker spin-up processes.
# Utilizing the 'tiny.en' model variant locally guarantees minimal latency footprint during local testing checks.
_MODEL_CACHE = None

def get_loaded_whisper_engine():
    global _MODEL_CACHE
    if _MODEL_CACHE is None:
        logger.info("Initializing local faster-whisper model into system context memory space...")
        # Force float32 for clean, predictive precision executions on standard local CPU architectures
        _MODEL_CACHE = WhisperModel("tiny.en", device="cpu", compute_type="float32")
    return _MODEL_CACHE

@shared_task(bind=True)
def run_audio_transcription_pipeline(self, meeting_id_str: str, file_path_on_disk: str):
    """
    Ingests a local audio asset file path, parses text streams using faster-whisper,
    and streams parsed segment instances straight into relational database layers.
    """
    logger.info(f"Beginning Whisper transcription routing pass for absolute path location: {file_path_on_disk}")
    
    if not os.path.exists(file_path_on_disk):
        logger.error(f"Target transcription source binary missing from disk arrays: {file_path_on_disk}")
        with transaction.atomic():
            meeting = Meeting.objects.select_for_update().get(id=meeting_id_str)
            meeting.processing_status = 'FAILURE'
            meeting.error_log = f"Target file absent from local block storage tracking paths: {file_path_on_disk}"
            meeting.save()
        return False

    try:
        # Step 1: Transition parent state column tracking indices
        with transaction.atomic():
            meeting = Meeting.objects.select_for_update().get(id=meeting_id_str)
            meeting.processing_status = 'PROCESSING'
            meeting.save()

        # Step 2: Fetch memory-bound inference model reference
        whisper_engine = get_loaded_whisper_engine()
        
        # Execute streaming extraction loops
        segments_generator, info = whisper_engine.transcribe(file_path_on_disk, beam_size=5)
        
        logger.info(f"Audio file details analyzed: Language={info.language} Duration={info.duration}s")

        # Step 3: Parse token chunks sequentially, writing records immediately to clear pipeline blocks
        for segment in segments_generator:
            with transaction.atomic():
                TranscriptSegment.objects.create(
                    meeting_id=meeting_id_str,
                    start_time=round(segment.start, 2),
                    end_time=round(segment.end, 2),
                    speaker_label="SPEAKER_00", # Fixed placeholder until Unit 8 Diarization structures merge
                    text=segment.text.strip()
                )
            logger.debug(f"Saved chunk: [{segment.start:.2f} -> {segment.end:.2f}]: {segment.text}")

        # Step 4: Toggle operational status mapping metrics upon error-free exit runs
        with transaction.atomic():
            meeting = Meeting.objects.select_for_update().get(id=meeting_id_str)
            meeting.processing_status = 'SUCCESS'
            meeting.save()
            
        return True

    except Exception as exc:
        logger.exception(f"Fatal processing exception emerged during token stream execution loops: {str(exc)}")
        with transaction.atomic():
            meeting = Meeting.objects.select_for_update().get(id=meeting_id_str)
            meeting.processing_status = 'FAILURE'
            meeting.error_log = f"Whisper pipeline processing exception: {str(exc)}"
            meeting.save()
        return False

```

### 3.3 REST Endpoint / WebSocket Channel Construction

Expose an API query channel to fetch transaction lines incrementally as they stream into persistent database tables.

1. Implement query serialization logic patterns inside `backend/apps/authentication/views.py`:

```python
from rest_framework import serializers
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from apps.authentication.models import Meeting, TranscriptSegment

class TranscriptSegmentOutboundSerializer(serializers.ModelSerializer):
    class Meta:
        model = TranscriptSegment
        fields = ['id', 'start_time', 'end_time', 'speaker_label', 'text', 'created_at']

@api_view(['GET'])
@permission_classes([AllowAny])
def fetch_incremental_transcript_stream(request, meeting_id):
    """
    Returns full chronological segment indices recorded for a meeting tracking reference target.
    Can be polled incrementally to stream live text sequences into the frontend layout view dashboard.
    """
    meeting = get_object_or_404(Meeting, id=meeting_id)
    segments_queryset = meeting.transcript_segments.all().order_by('start_time')
    
    return Response({
        "meeting_id": str(meeting.id),
        "title": meeting.title,
        "processing_status": meeting.processing_status,
        "segments": TranscriptSegmentOutboundSerializer(segments_queryset, many=True).data
    }, status=200)

```

2. Register the interface endpoint routing pattern path inside `backend/apps/authentication/urls.py`:

```python
from django.urls import path
from apps.authentication.views import fetch_incremental_transcript_stream

urlpatterns = [
    path('api/v1/transcript/stream/<uuid:meeting_id>/', fetch_incremental_transcript_stream, name='transcript_stream'),
]

```

### 3.4 Frontend Interface Creation & Immediate Matrix Integration

Develop an absolute typographic monitoring dashboard sub-component inside the workspace structure to continuously stream database text changes.

1. Create the stream monitoring sheet matrix element inside `frontend/src/components/audio/TranscriptStreamView.tsx`:

```tsx
"use client";

import React, { useState, useEffect } from "react";
import { MessageSquare, Clock, Terminal, ShieldAlert } from "lucide-react";

interface TextSegment {
  id: string;
  start_time: number;
  end_time: number;
  speaker_label: string;
  text: string;
}

interface StreamPanelProperties {
  meetingId: string;
  isActiveContext: boolean;
}

export default function TranscriptStreamView({ meetingId, isActiveContext }: StreamPanelProperties) {
  const [segments, setSegments] = useState<TextSegment[]>([]);
  const [pipelineState, setPipelineState] = useState<string>("AWAITING_CONTEXT");
  const [networkError, setNetworkError] = useState<string | null>(null);

  useEffect(() => {
    if (!meetingId || !isActiveContext) return;

    const pullTextSegmentUpdates = async () => {
      try {
        const networkResponse = await fetch(`http://localhost:8000/api/v1/transcript/stream/${meetingId}/`);
        if (!networkResponse.ok) throw new Error("Backend synchronization loop dropped connectivity.");
        
        const runtimePayload = await networkResponse.json();
        setPipelineState(runtimePayload.processing_status);
        setSegments(runtimePayload.segments);
        setNetworkError(null);
      } catch (err: any) {
        setNetworkError(`Streaming connectivity fault: ${err.message}`);
      }
    };

    // Execute instant baseline mapping query
    pullTextSegmentUpdates();

    // Establish persistent status polling loops running consecutively every 1500ms
    const trackingTimerHandle = setInterval(() => {
      pullTextSegmentUpdates();
    }, 1500);

    return () => clearInterval(trackingTimerHandle);
  }, [meetingId, isActiveContext]);

  const transformTimeFormatting = (secondsValue: number) => {
    const mins = Math.floor(secondsValue / 60).toString().padStart(2, "0");
    const secs = Math.floor(secondsValue % 60).toString().padStart(2, "0");
    const ms = Math.floor((secondsValue % 1) * 100).toString().padStart(2, "0");
    return `${mins}:${secs}.${ms}`;
  };

  return (
    <div className="bg-[#faf9f5] border border-[#e3e2df] p-6 text-[#121414] font-sans w-full max-w-3xl mt-4">
      <div className="flex items-center justify-between border-b border-[#e3e2df] pb-3 mb-4">
        <div>
          <h4 className="text-xs font-bold uppercase tracking-widest text-neutral-500 flex items-center">
            <MessageSquare className="w-3.5 h-3.5 mr-1.5 text-[#121414]" /> Live Transcription Parsing Panel
          </h4>
          <p className="text-[10px] font-mono opacity-50 mt-0.5">TARGET RUNTIME ID: {meetingId}</p>
        </div>
        <div className="text-right">
          <span className="text-[10px] font-mono uppercase bg-[#efeeea] border border-[#e3e2df] px-2.5 py-1 font-bold">
            Pipeline: {pipelineState}
          </span>
        </div>
      </div>

      {networkError && (
        <div className="mb-4 bg-rose-50 border border-rose-200 p-3 text-xs font-mono text-rose-700 flex items-center space-x-2">
          <ShieldAlert className="w-4 h-4 flex-shrink-0" />
          <span>{networkError}</span>
        </div>
      )}

      {/* Transcription Component Frame Area */}
      <div className="bg-white border border-[#e3e2df] p-4 min-h-64 max-h-96 overflow-y-auto space-y-4">
        {segments.length === 0 ? (
          <div className="flex flex-col items-center justify-center min-h-56 text-neutral-400 italic text-xs font-mono space-y-2">
            <Terminal className="w-5 h-5 opacity-40 animate-pulse text-[#121414]" />
            <p>Awaiting operational pipeline entry execution blocks...</p>
          </div>
        ) : (
          segments.map((segment) => (
            <div key={segment.id} className="group border-b border-[#f5f4f0] pb-3 last:border-0 flex flex-col space-y-1">
              <div className="flex items-center justify-between text-[10px] font-mono text-neutral-400">
                <span className="font-bold text-neutral-700 tracking-wide uppercase">
                  {segment.speaker_label}
                </span>
                <span className="flex items-center tracking-tighter bg-[#f5f4f0] px-1.5 py-0.5 text-neutral-500 rounded-sm">
                  <Clock className="w-2.5 h-2.5 mr-1" />
                  {transformTimeFormatting(segment.start_time)} → {transformTimeFormatting(segment.end_time)}
                </span>
              </div>
              <p className="text-sm font-sans leading-relaxed text-[#121414] pl-2 border-l-2 border-[#e3e2df] group-hover:border-[#121414] transition-colors duration-150">
                {segment.text}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

```

### 3.5 Error Handling & Validation Fail-Safes

* **Missing File Traps:** If an audio file path passed to a worker job instance is unreadable, the background workflow safely aborts execution paths rather than throwing unhandled process faults. It writes an explanatory trace error statement (`Target file absent from local block storage tracking paths`) directly into the database row record.
* **Transient Audio Processing Interruptions:** Uncaught computational failures surface descriptive debugging stacks directly to target log handlers, updating state flags cleanly to `FAILURE` to prevent frontend layout modules from becoming locked in persistent polling routines.
* **Float Realignment Normalization:** All mathematical boundary tracking variables passed back from `faster-whisper` segments pass through explicit rounding filters (`round(val, 2)`) to eliminate float precision anomalies in relational indexes.

### 3.6 Manual Verification Check Execution

Follow this structured testing methodology to verify the pipeline natively on your local development system:

1. **Statically Position a Sample Verification Asset File:** Place a known, uncorrupted mono or stereo audio file (`.mp3` or `.wav` format, lasting 15–30 seconds) inside a temporary local system folder path:
```bash
mkdir -p /tmp/smat_test/
# Place your verification asset exactly at: /tmp/smat_test/sample_meeting.mp3

```


2. **Launch the Native Core Databases and Asynchronous Compute Stack:** Ensure your native local Redis instance is active and handling background request processing loops:
```bash
redis-server

```


3. **Execute the Dedicated Asynchronous Processing App Node:** Open a distinct shell path and initiate the background compute environment worker manually:
```bash
celery -A config worker --loglevel=info

```


*Verify the initialization traces successfully register the pipeline engine routing path: `apps.authentication.tasks.run_audio_transcription_pipeline`.*
4. **Manually Force Code Pipeline Ingestion via a Local Shell:** Launch a native Django management configuration shell instance to trigger task execution manually:
```bash
python manage.py shell

```


Execute these execution test instructions sequentially inside the interactive console terminal:
```python
from apps.authentication.models import Meeting
from apps.authentication.tasks import run_audio_transcription_pipeline

# Instantiate tracking structures
test_meeting = Meeting.objects.create(title="Whisper Ingestion Test Execution Loop")

# Trigger the worker task directly via absolute disk parameters
run_audio_transcription_pipeline.delay(str(test_meeting.id), "/tmp/smat_test/sample_meeting.mp3")

```


5. **Inspect Relational Output Segment Commit Integrity:** Verify the output print logging parameters verify correct transcription extraction passes. Run a query check directly against the table instances:
```python
from apps.authentication.models import TranscriptSegment
segments = TranscriptSegment.objects.filter(meeting_id=test_meeting.id)
print(f"Total structured segment entities captured: {segments.count()}")
for seg in segments[:3]:
    print(f"[{seg.start_time} -> {seg.end_time}] ({seg.speaker_label}): {seg.text}")

```



---

## 4. Dependencies

### 4.1 Required Local Python Libraries

Append these explicit dependencies to your local backend package manifest file at `backend/requirements.txt`:

* `faster-whisper==1.0.3` — Highly optimized local execution port of OpenAI's Whisper model utilizing CTranslate2 frameworks.

---

## 5. Verification Checklist

### Local Token Engine Lifecycle Integration

* [ ] Initializing the `get_loaded_whisper_engine()` cache wrapper correctly downloads and boots the structural model properties cleanly onto your CPU execution context.
* [ ] The engine executes inference natively entirely on localhost without spawning network configuration abstraction connections or relying on remote vendor container configurations.

### Data Model and Output Integrity Validation

* [ ] Processing local audio streams saves parsed items straight into the `TranscriptSegment` structure table schema layout.
* [ ] Generated segments maintain functional floating-point index precision constraints across `start_time` and `end_time` rows.
* [ ] Unhandled processing faults switch operational status configurations cleanly to `FAILURE` in the database, writing clear traceback error messages directly to tracking logging files.
* [ ] The dashboard stream view widget successfully polls active endpoint configurations, formatting transcription intervals using clear high-contrast typographic design guidelines.