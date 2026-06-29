# Functional Specification: Unit 6 — Local Asynchronous Processing Grid (Redis & Celery)

read `context/AGENTS.md` before starting

## 1. Goal

Establish a high-throughput, non-blocking asynchronous task execution environment running natively on the local workstation via a Redis loop-back message broker socket. This grid decouples long-running media parsing, AI operations, and vector similarity compilations from the primary Django HTTP request-response thread loop, recording state updates directly within the database layer.

---

## 2. Design

### 2.1 State-Engine Lifecycle Topology

The asynchronous infrastructure transitions through four precise operational boundaries. Each transaction acts as an atomic lock, preventing concurrent execution collisions across workers:

```
[ HTTP POST Request ] 
          │
          ▼
┌──────────────────┐
│ AWAITING_CONTEXT │ ──► State initialized; payload structurally cached inside PostgreSQL.
└──────────────────┘
          │
          ▼ (Dispatched to Redis Broker Queue on Port 6379)
┌──────────────────┐
│    PROCESSING    │ ──► Celery Worker thread claims job; toggles state database column.
└──────────────────┘
          │
     ┌────┴────────────────────────┐
     ▼ (Execution Success)         ▼ (Unhandled Exception Caught)
┌──────────────────┐         ┌──────────────────┐
│     SUCCESS      │         │     FAILURE      │
│  (Data Ready)    │         │ (Trace Logged)   │
└──────────────────┘         └──────────────────┘

```

### 2.2 Dashboard Status Dashboard Integration

The worker status monitor integrates cleanly into the multi-tenant system panel framework using the established visual design system:

* **Layout Grid Component:** A low-container content container box (`#efeeea`) with a sharp, solid border line (`1px solid #e3e2df`) matching high-contrast text markers (`#121414`).
* **State Badge Controls:**
* `AWAITING_CONTEXT`: Rendered inside a desaturated dark border pill box (`border: 1px solid #121414`, opacity 40%).
* `PROCESSING`: Displays a solid amber canvas element with monochromatic typography highlighting background execution progress.
* `SUCCESS`: Emits a high-contrast deep black badge (`#121414`) enclosing crisp white text.
* `FAILURE`: Formatted using a bright alert canvas wrapper (`#e11d48`) utilizing clear monospace diagnostic indicators.



---

## 3. Implementation

### 3.1 Schema Adjustment / Database Configuration Modification

Create or expand tracking models within the database core layer to monitor asynchronous jobs cleanly without drifting.

1. Write a standard Django migration file (`backend/apps/authentication/migrations/0004_add_processing_states.py`) to mount tracking parameters onto a `Meeting` representation:

```python
from django.db import migrations, models

class Migration(migrations.Migration):

    dependencies = [
        ('authentication', '0003_user_google_id'),
    ]

    operations = [
        migrations.CreateModel(
            name='Meeting',
            fields=[
                ('id', models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)),
                ('title', models.CharField(max_length=255)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('processing_status', models.CharField(
                    max_length=32,
                    choices=[
                        ('AWAITING_CONTEXT', 'AWAITING_CONTEXT'),
                        ('PROCESSING', 'PROCESSING'),
                        ('SUCCESS', 'SUCCESS'),
                        ('FAILURE', 'FAILURE')
                    ],
                    default='AWAITING_CONTEXT',
                    db_index=True
                )),
                ('error_log', models.TextField(blank=True, null=True)),
            ],
        ),
    ]

```

2. Register the Redis structural location array inside the configuration definitions layer at `backend/config/settings.py`:

```python
import os

# Celery Infrastructure Settings
CELERY_BROKER_URL = os.getenv('CELERY_BROKER_URL', 'redis://127.0.0.1:6379/0')
CELERY_RESULT_BACKEND = os.getenv('CELERY_RESULT_BACKEND', 'redis://127.0.0.1:6379/0')
CELERY_ACCEPT_CONTENT = ['json']
CELERY_TASK_SERIALIZER = 'json'
CELERY_RESULT_SERIALIZER = 'json'
CELERY_TIMEZONE = 'UTC'
CELERY_TASK_TRACK_STARTED = True
CELERY_TASK_TIME_LIMIT = 900 # Hard ceiling execution cut-off boundary limit of 15 minutes

```

### 3.2 Native Backend Logic Implementation

Initialize Celery within the system's Django core application structure, and configure a mock task to safely verify atomic execution properties.

1. Instantiate the Celery app instance within `backend/config/celery.py`:

```python
import os
from celery import Celery

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

app = Celery('smat_async_grid')
app.config_from_object('django.conf:settings', namespace='CELERY')

# Automatically scan all registered ecosystem apps for tasks.py entry configurations
app.autodiscover_tasks()

```

2. Expose the environment application pointer wrapper inside `backend/config/__init__.py`:

```python
from .celery import app as celery_app

__all__ = ('celery_app',)

```

3. Construct the target pipeline transaction processing module at `backend/apps/authentication/tasks.py`:

```python
import time
import logging
from celery import shared_task
from django.db import transaction
from apps.authentication.models import Meeting

logger = logging.getLogger(__name__)

@shared_task(bind=True, max_retries=3)
def execute_async_meeting_processing_pipeline(self, meeting_id_str: str):
    """
    Simulates a long-running background job loop, safely cycling through state changes
    atomically inside transaction blocks.
    """
    logger.info(f"Asynchronous task worker claimed execution block for meeting: {meeting_id_str}")
    
    # Transition 1: Mount active processing state flag
    with transaction.atomic():
        try:
            meeting = Meeting.objects.select_for_update().get(id=meeting_id_str)
            meeting.processing_status = 'PROCESSING'
            meeting.error_log = None
            meeting.save()
        except Meeting.DoesNotExist:
            logger.error(f"Target object definition row completely missing for lookup: {meeting_id_str}")
            return False

    try:
        # Simulate background processing overhead (e.g., audio extraction / verification loops)
        time.sleep(5) 
        
        # Transition 2A: Commit successful run flag parameters
        with transaction.atomic():
            meeting = Meeting.objects.select_for_update().get(id=meeting_id_str)
            meeting.processing_status = 'SUCCESS'
            meeting.save()
        return True

    except Exception as exc:
        logger.error(f"Uncaught pipeline disruption surfaced on worker grid: {str(exc)}")
        
        # Transition 2B: Fallback down onto strict failure tracking state paths
        with transaction.atomic():
            meeting = Meeting.objects.select_for_update().get(id=meeting_id_str)
            meeting.processing_status = 'FAILURE'
            meeting.error_log = f"Exception raised: {str(exc)}"
            meeting.save()
            
        # Ensure task metadata engine receives the failure signal explicitly
        raise self.retry(exc=exc, countdown=10)

```

### 3.3 REST Endpoint / WebSocket Channel Construction

Expose REST routes to trigger operations and query transaction states on demand.

1. Build endpoint dispatch logic matrices within `backend/apps/authentication/views.py`:

```python
from django.shortcuts import get_object_or_get_404
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from apps.authentication.models import Meeting
from apps.authentication.tasks import execute_async_meeting_processing_pipeline

@api_view(['POST'])
@permission_classes([AllowAny])
def initiate_meeting_analysis_job(request):
    """
    Instantiates an analysis tracking row, shifts state to AWAITING_CONTEXT,
    and forwards the processing load directly to the Redis background worker pool.
    """
    title = request.data.get("title", "Automated Operational Audit Sync")
    
    # Instantiate object row tracking structures inside primary database tables
    meeting = Meeting.objects.create(
        title=title,
        processing_status='AWAITING_CONTEXT'
    )
    
    # Non-blocking dispatch directly into active Redis queue layers
    execute_async_meeting_processing_pipeline.delay(str(meeting.id))
    
    return Response({
        "meeting_id": str(meeting.id),
        "title": meeting.title,
        "processing_status": meeting.processing_status
    }, status=202)

@api_view(['GET'])
@permission_classes([AllowAny])
def query_meeting_analysis_status(request, meeting_id):
    """
    Exposes an explicit long-polling status resolution checkpoint interface.
    """
    meeting = get_object_or_get_404(Meeting, id=meeting_id)
    return Response({
        "meeting_id": str(meeting.id),
        "title": meeting.title,
        "processing_status": meeting.processing_status,
        "error_log": meeting.error_log
    }, status=200)

```

2. Register the routing paths inside `backend/apps/authentication/urls.py`:

```python
from django.urls import path
from apps.authentication.views import initiate_meeting_analysis_job, query_meeting_analysis_status

urlpatterns = [
    path('api/v1/grid/dispatch/', initiate_meeting_analysis_job, name='grid_dispatch'),
    path('api/v1/grid/status/<uuid:meeting_id>/', query_meeting_analysis_status, name='grid_status'),
]

```

### 3.4 Frontend Interface Creation & Immediate Matrix Integration

Develop an explicit dashboard management card widget to monitor worker state loops in real time.

1. Create the system grid panel structure inside `frontend/src/components/grid/ProcessingMonitor.tsx`:

```tsx
"use client";

import React, { useState, useEffect } from "react";
import { Server, Activity, CheckCircle2, XCircle, Play, Layers } from "lucide-react";

interface GridJobState {
  meeting_id: string;
  title: string;
  processing_status: "AWAITING_CONTEXT" | "PROCESSING" | "SUCCESS" | "FAILURE";
  error_log: string | null;
}

export default function ProcessingMonitor() {
  const [activeJobs, setActiveJobs] = useState<GridJobState[]>([]);
  const [syncLabelName, setSyncLabelName] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Poll status coordinates for active backgrounds at set intervals
  useEffect(() => {
    const monitoringInterval = setInterval(() => {
      const pendingJobs = activeJobs.filter(job => 
        job.processing_status === "AWAITING_CONTEXT" || job.processing_status === "PROCESSING"
      );

      pendingJobs.forEach(async (job) => {
        try {
          const response = await fetch(`http://localhost:8000/api/v1/grid/status/${job.meeting_id}/`);
          if (response.ok) {
            const freshData: GridJobState = await response.json();
            setActiveJobs((prev) => 
              prev.map((p) => p.meeting_id === freshData.meeting_id ? freshData : p)
            );
          }
        } catch (err) {
          console.error("Failed to query status resolution metrics:", err);
        }
      });
    }, 2000);

    return () => clearInterval(monitoringInterval);
  }, [activeJobs]);

  const dispatchTestPayloadToBroker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!syncLabelName.trim()) return;

    setIsSubmitting(true);
    try {
      const response = await fetch("http://localhost:8000/api/v1/grid/dispatch/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: syncLabelName })
      });

      if (response.ok) {
        const structuralRecord: GridJobState = await response.json();
        setActiveJobs((prev) => [structuralRecord, ...prev]);
        setSyncLabelName("");
      }
    } catch (err) {
      console.error("Broker pipeline dispatch rejected:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadgeStyles = (status: string) => {
    switch (status) {
      case "AWAITING_CONTEXT":
        return "border border-[#121414] border-opacity-40 text-neutral-500 bg-transparent";
      case "PROCESSING":
        return "bg-amber-500 text-black font-bold animate-pulse";
      case "SUCCESS":
        return "bg-[#121414] text-white font-bold";
      case "FAILURE":
        return "bg-[#e11d48] text-white font-mono";
      default:
        return "bg-neutral-200 text-neutral-800";
    }
  };

  return (
    <div className="bg-[#faf9f5] border border-[#e3e2df] p-6 text-[#121414] font-sans max-w-2xl">
      <div className="flex items-center justify-between border-b border-[#e3e2df] pb-4 mb-4">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-500 flex items-center space-x-1">
            <Layers className="w-3 h-3 mr-1" /> Unit 6 Asynchronous Grid Engine
          </h3>
          <p className="text-sm font-mono mt-0.5">Broker: redis://127.0.0.1:6379/0</p>
        </div>
      </div>

      {/* Pipeline Trigger Interface Form Component */}
      <form onSubmit={dispatchTestPayloadToBroker} className="flex space-x-2 mb-6">
        <input 
          type="text"
          required
          value={syncLabelName}
          onChange={(e) => setSyncLabelName(e.target.value)}
          placeholder="E.g., Production Architecture Review Session"
          className="flex-1 bg-white border border-[#e3e2df] p-2.5 font-mono text-xs focus:outline-none focus:border-[#121414]"
          disabled={isSubmitting}
        />
        <button
          type="submit"
          disabled={isSubmitting}
          className="bg-[#121414] hover:bg-neutral-800 disabled:opacity-40 text-white font-mono text-xs uppercase tracking-widest px-4 py-2.5 flex items-center space-x-2 transition-all duration-150"
        >
          <Play className="w-3 h-3" />
          <span>Queue Task</span>
        </button>
      </form>

      {/* Grid Execution Stack Output Block Container */}
      <div className="space-y-3">
        <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Active Grid Execution Context Logs</h4>
        {activeJobs.length === 0 ? (
          <p className="text-xs font-mono text-neutral-400 italic p-4 border border-dashed border-[#e3e2df] bg-[#efeeea] text-center">
            No running pipeline elements registered inside the transaction context stack.
          </p>
        ) : (
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {activeJobs.map((job) => (
              <div key={job.meeting_id} className="bg-white border border-[#e3e2df] p-4 flex flex-col space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-bold text-neutral-800">{job.title}</p>
                    <p className="text-[10px] font-mono opacity-40 mt-0.5">ID: {job.meeting_id}</p>
                  </div>
                  <span className={`text-[9px] font-mono tracking-wider uppercase px-2 py-0.5 ${getStatusBadgeStyles(job.processing_status)}`}>
                    {job.processing_status}
                  </span>
                </div>
                {job.error_log && (
                  <div className="p-2 bg-rose-50 border border-rose-100 font-mono text-[10px] text-rose-700 whitespace-pre-wrap">
                    {job.error_log}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

```

### 3.5 Error Handling & Validation Fail-Safes

* **Connection Failure Isolation:** If the native local Redis daemon terminates unexpected execution processes, the Django HTTP api entry layer safely captures the socket error wrapper (`redis.exceptions.ConnectionError`) within 500ms, immediately reporting `503 Service Unavailable` parameters instead of blocking incoming application requests.
* **Database Deadlock Mitigation Engine:** Long-running queries utilize `select_for_update()` wrappers. This prevents atomic sequence race-conditions when multiple active worker threads attempt to write to the same `Meeting` tracking row concurrently.

### 3.6 Manual Verification Check Execution

Follow these exact verification steps to confirm end-to-end functionality:

1. **Initialize the Native Local Redis Message Broker Node:** Launch an independent terminal execution block to spin up the message transport socket:
```bash
redis-server

```


*Confirm the output prints: `Running in standalone mode` and `Ready to accept connections on port 6379`.*
2. **Run the Standalone Celery Processing Worker Instance:** Launch a distinct native shell wrapper to clear background tasks on the engine queue:
```bash
celery -A config worker --loglevel=info

```


*Verify the initialization printout contains the task block path:*
```text
- ** Tasks:
      apps.authentication.tasks.execute_async_meeting_processing_pipeline
[info] celery@localhost ready.

```


3. **Dispatch a Verification Task Payload Frame:** Send a target mock transaction mapping command using terminal request lines:
```bash
curl -X POST http://localhost:8000/api/v1/grid/dispatch/ \
  -H "Content-Type: application/json" \
  -d '{"title": "Verification Pipeline Frame Run"}'

```


4. **Monitor Processing Logs Interactively:** Verify the worker shell prints standard confirmation traces within 5 seconds:
```text
[info] Task apps.authentication.tasks.execute_async_meeting_processing_pipeline[...] received
[info] Asynchronous task worker claimed execution block...
[info] Task apps.authentication.tasks.execute_async_meeting_processing_pipeline[...] succeeded in 5.01s

```



---

## 4. Dependencies

### 4.1 Core System Packages

Include these exact configuration rules inside `backend/requirements.txt`:

* `celery==5.4.0` — Distributed task execution queue framework wrapper.
* `redis==5.0.4` — High-performance native loopback protocol driver client.

---

## 5. Verification Checklist

### Asynchronous System Infrastructure Integration

* [ ] Running `redis-cli ping` on the terminal returns a valid `PONG` verification signal string.
* [ ] Launching the local worker pool (`celery -A config worker`) initializes the worker processes cleanly without picking up dependency routing errors.

### State Engine Transaction Flow

* [ ] Triggering a task request instantly generates a `Meeting` tracking row in PostgreSQL with an initial state of `AWAITING_CONTEXT`.
* [ ] The background worker thread safely claims the processing block from Redis, transitioning the state column to `PROCESSING`.
* [ ] Simulating processing execution flows cycles through the engine steps without running into multi-threaded database lock collisions.
* [ ] Finished tasks transition their status column to `SUCCESS` in the database, while failures write explicit stack descriptions straight to `error_log` fields.
* [ ] The dashboard status widget panel pools verification endpoints regularly, rendering state updates seamlessly using the correct semantic visual color tokens.