# Functional Specification: Unit 3 — Relational Database Schema Execution

read `context/AGENTS.md` before starting

## 1. Goal

Build and configure the relational storage layer natively within a local PostgreSQL database instance using non-destructive, sequential Django migrations. This setup enforces Third Normal Form (3NF) multi-tenant boundaries across data entities while registering the `pgvector` extension to secure data traceability loops end-to-end.

---

## 2. Design

The transactional data structure isolates data tracking vectors across workspaces using an integrated tenancy key (`project_id`). The entities maintain normalization constraints to map analytical outputs back to raw conversation logs without structural drift or string redundancy.

### 2.1 Database Normalized Schema Blueprint (3NF)

```
  ┌───────────────────────┐
  │        Project        │
  └───────────┬───────────┘
              │ 1
              ├────────────────────────────────────────┐
              │ M                                      │ M
  ┌───────────▼───────────┐                  ┌─────────▼─────────────┐
  │         User          │                  │        Meeting        │
  └───────────┬───────────┘                  └─────────┬─────────────┘
              │ 1                                      │ 1
              │                                        │
              │ M                                      │ M
  ┌───────────▼───────────┐                  ┌─────────▼─────────────┐
  │      ProjectTask      │                  │   TranscriptSegment   │
  └───────────┬───────────┘                  └─────────┬─────────────┘
              │ M                                      │ M
              │      ┌──────────────────────────┐      │
              └─────►│    tasks_projecttask_    │◄─────┘
                     │     context_segments     │
                     └──────────────────────────┘

```

### 2.2 Relational Entity Fields Structure

* **`Project` (Workspace Boundary Hub):** The primary data tenant wall.
* **`User` (Identity Context Domain):** Custom security record layer extending standard abstract attributes. Tracks project membership context along with organizational clearance mappings (`LEADER` vs `MEMBER`).
* **`Meeting` (Ingestion Lifecycle Anchor):** Maps structural recording operations, duration states, and execution tracking metrics.
* **`TranscriptSegment` (Chronological Text Node):** Contains separate timestamped dialogue text blocks linked directly to designated speaker profiles.
* **`ProjectTask` (Actionable Output Tracker):** Manages agile iteration metrics, file delivery sequence variables (`submission_attempt`), and high-dimensional semantic task arrays (384-dimensional spaces matching the embedding model dimensions).
* **`tasks_projecttask_context_segments` (Many-to-Many Junction Table):** A normalized linkage matrix table bridging any number of unique, non-continuous `TranscriptSegment` primary keys back to a specific `ProjectTask` without duplicating text data strings.

---

## 3. Implementation

### 3.1 Schema Adjustment / Database Configuration Modification

Enable deep spatial lookups within the local PostgreSQL instance using an explicit database operations path. Do not squash existing structural change layers; append new sequential migrations to the tracking tree.

1. Configure backend database infrastructure drivers within `backend/config/settings.py`:

```python
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': 'smat_db',
        'USER': 'postgres',
        'PASSWORD': 'local_secure_dev_password',
        'HOST': '127.0.0.1',
        'PORT': '5432',
    }
}

```

2. Register the extension vector mapping operation within a new sequential migration script path (`backend/apps/tasks/migrations/0002_enable_pgvector.py`):

```python
from django.db import migrations
from pgvector.django import VectorExtension

class Migration(migrations.Migration):
    dependencies = [
        ('tasks', '0001_initial'), # Direct linking path to parent file node
    ]

    operations = [
        VectorExtension(), # Enforces: CREATE EXTENSION IF NOT EXISTS pgvector;
    ]

```

### 3.2 Native Backend Logic Implementation

Write individual Django database models to declare core relational constraints, field data boundaries, and indexing layers.

1. **Authentication Workspace Definition Layer (`backend/apps/authentication/models.py`):**

```python
import uuid
from django.db import models
from django.contrib.auth.models import AbstractUser

class Project(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)

class User(AbstractUser):
    ROLE_CHOICES = [
        ('LEADER', 'Project Leader'),
        ('MEMBER', 'Project Member'),
    ]
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, null=True, blank=True, related_name='users')
    role = models.CharField(max_length=15, choices=ROLE_CHOICES, default='MEMBER')

```

2. **Meetings & Voice Aggregations Space (`backend/apps/meetings/models.py`):**

```python
import uuid
from django.db import models
from apps.authentication.models import Project

class Meeting(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='meetings')
    title = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)

class TranscriptSegment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    meeting = models.ForeignKey(Meeting, on_delete=models.CASCADE, related_name='segments')
    speaker_label = models.CharField(max_length=100)
    text = models.TextField()
    start_time = models.FloatField()
    end_time = models.FloatField()

```

3. **Tasks Delivery & Spatial Coordinate Architecture (`backend/apps/tasks/models.py`):**

```python
import uuid
from django.db import models
from pgvector.django import VectorField
from apps.authentication.models import Project, User
from apps.meetings.models import TranscriptSegment

class ProjectTask(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='tasks')
    assignee = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='assigned_tasks')
    title = models.CharField(max_length=255)
    description = models.TextField()
    submission_attempt = models.IntegerField(default=0)
    
    # 384-Dimensional array footprint matching local embedding dimensions
    embedding = VectorField(dimensions=384, null=True, blank=True)
    
    # Explicit 3NF Junction Mapping Configuration
    context_segments = models.ManyToManyField(
        TranscriptSegment,
        db_table='tasks_projecttask_context_segments',
        related_name='associated_tasks'
    )

```

### 3.3 REST Endpoint / WebSocket Channel Construction

Build an internal runtime API endpoint to perform schema verification checks and validate model states before compiling production layouts.

1. Construct `backend/apps/tasks/views.py`:

```python
from django.db import connection
from django.http import JsonResponse
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny

@api_view(['GET'])
@permission_classes([AllowAny])
def database_table_inventory(request):
    """
    Exposes raw system catalog tables to verify 3NF mounting parameters dynamically.
    """
    with connection.cursor() as cursor:
        # Pull active application relation records from system catalogs
        cursor.execute("""
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND (table_name LIKE 'tasks_%' OR table_name LIKE 'meetings_%' OR table_name LIKE 'authentication_%');
        """)
        installed_tables = [row[0] for row in cursor.fetchall()]
        
        # Verify active pgvector installation state
        cursor.execute("SELECT extname FROM pg_extension WHERE extname = 'pgvector';")
        has_vector_ext = cursor.fetchone() is not None

    return JsonResponse({
        "status": "operational",
        "pgvector_registered": has_vector_ext,
        "database_tables": installed_tables
    }, status=200)

```

2. Map routing parameters within `backend/config/urls.py`:

```python
from django.urls import path
from apps.tasks.views import database_table_inventory

urlpatterns = [
    path('api/v1/system/db-status/', database_table_inventory, name='system-db-status'),
]

```

### 3.4 Frontend Interface Creation & Immediate Matrix Integration

Develop an administrative workspace view matching the application design tokens to review database configuration metrics directly on the dashboard.

1. Build dashboard interface panel at `/frontend/src/app/admin/database/page.tsx`:

```tsx
"use client";

import React, { useEffect, useState } from "react";
import { Inter } from "next/font/google";
import { Database, ShieldCheck, ServerCrash, Layers } from "lucide-react";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

interface DbStatusPayload {
  pgvector_registered: boolean;
  database_tables: string[];
}

export default function DatabaseVerificationPanel() {
  const [data, setData] = useState<DbStatusPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    fetch("http://localhost:8000/api/v1/system/db-status/")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP System Error Code: ${res.status}`);
        return res.json();
      })
      .then((payload) => {
        setData(payload);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  return (
    <div className={`${inter.variable} font-sans min-h-screen bg-[#faf9f5] text-[#121414] p-8`}>
      <div className="max-w-4xl mx-auto border border-[#e3e2df] bg-white p-8 rounded-none">
        
        {/* Metric Card Core Header Section */}
        <div className="flex items-center justify-between border-b border-[#e3e2df] pb-6 mb-8">
          <div className="flex items-center space-x-3">
            <Database className="w-6 h-6 text-[#3b82f6]" />
            <h1 className="text-xl font-bold tracking-tight uppercase">System Relational Workspace Monitor</h1>
          </div>
          <span className="text-xs font-mono tracking-widest opacity-60">UNIT_3_VERIFICATION</span>
        </div>

        {loading && (
          <p className="text-xs font-mono tracking-wider animate-pulse text-[#3b82f6]">Querying PostgreSQL System Catalics...</p>
        )}

        {error && (
          <div className="flex items-center space-x-3 p-4 bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            <ServerCrash className="w-5 h-5 flex-shrink-0" />
            <span className="font-mono">Inoperable State Connection Error: {error}</span>
          </div>
        )}

        {data && (
          <div className="space-y-6">
            {/* Spatial Grid Indicator Subsystem Row */}
            <div className="flex items-center justify-between border-b border-dashed border-[#e3e2df] py-3">
              <div className="flex flex-col">
                <span className="text-sm font-semibold tracking-tight">PostgreSQL Spatial Driver Layer</span>
                <span className="text-xs opacity-60">High-dimensional semantic vector execution context</span>
              </div>
              <div className="flex items-center space-x-2">
                <ShieldCheck className={`w-5 h-5 ${data.pgvector_registered ? 'text-emerald-500' : 'text-rose-500'}`} />
                <span className="text-xs font-bold uppercase tracking-wider">
                  {data.pgvector_registered ? "pgvector Active" : "Missing Extension Link"}
                </span>
              </div>
            </div>

            {/* Table Matrix Compilation Mapping Display Blocks */}
            <div>
              <div className="flex items-center space-x-2 mb-3">
                <Layers className="w-4 h-4 text-neutral-500" />
                <h2 className="text-xs font-bold uppercase tracking-widest opacity-70">
                  Target Table Schemas (3NF Layout)
                </h2>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono text-xs">
                {data.database_tables.map((table) => (
                  <div 
                    key={table} 
                    className="p-3 border border-[#e3e2df] bg-[#faf9f5] flex items-center justify-between"
                  >
                    <span className="font-bold text-neutral-800">{table}</span>
                    <span className="text-[10px] uppercase text-emerald-600 font-sans tracking-wider bg-emerald-50 px-2 py-0.5">
                      Mounted
                    </span>
                  </div>
                ))}
              </div>
            </div>
            
          </div>
        )}
      </div>
    </div>
  );
}

```

### 3.5 Error Handling & Validation Fail-Safes

* **Deterministic Lineage Transactions:** Wrap the background asynchronous AI extraction loops inside strict database transactions using Django’s `transaction.atomic()` manager block. If an unexpected error occurs during vector generation or many-to-many relationship mapping, the database rolls back completely. This ensures that no orphan task records can exist without an embedded vector embedding and at least one associated context reference.
* **Integrity Constraints Protection:** Map direct validation database error loops to throw a structured custom error payload response whenever foreign key violations occur due to trace drift across projects or missing matching primary key linkages.

### 3.6 Manual Verification Check Execution

Validate the setup by performing structural inventory checks directly inside the local runtime environment.

1. **Compile Backend Relational Schema Graph:** Run standard sequential compilation steps to update target database workspaces.
```bash
cd backend
python manage.py makemigrations authentication meetings tasks
python manage.py migrate

```


2. **Access the Native PostgreSQL Terminal Workspace Instance:** Connect to the local database to verify structural normalization tables.
```bash
psql -h 127.0.0.1 -U postgres -d smat_db

```


3. **Execute Table Catalog Inspections:** Run the relation description command inside the interactive terminal instance:
```sql
\dt

```


*Confirm that the generated schema details include the exact structural link match string:* `public.tasks_projecttask_context_segments`.
4. **Inspect Extension Registries:** Verify that high-dimensional index parameters are registered correctly:
```sql
SELECT extname FROM pg_extension WHERE extname = 'pgvector';

```



---

## 4. Dependencies

### 4.1 Backend Module Registries

Incorporate these explicit version definitions into `backend/requirements.txt`:

* `django==5.0.6` — Core API system application layer.
* `djangorestframework==3.15.1` — Serialization and API view layer.
* `psycopg2-binary==2.9.9` — C-optimized engine adapter for PostgreSQL connections.
* `pgvector==0.2.5` — Seamless Python driver mapping high-dimensional vector types inside the Django execution model.

### 4.2 Frontend Core Utilities

Confirm that the primary system node assembly sheet contains these baseline modules inside `/frontend/package.json`:

* `lucide-react@0.378.0` — Standard vector component icon package.
* `next@14.2.3` — UI development system structure.

---

## 5. Verification Checklist

### Relational Schema Design & 3NF Compliance

* [ ] Executing `\dt` inside the native `psql` shell confirms that all target tables (`authentication_project`, `authentication_user`, `meetings_meeting`, `meetings_transcriptsegment`, and `tasks_projecttask`) are mounted on the database instance.
* [ ] The many-to-many junction table `tasks_projecttask_context_segments` is visible under standard relational listings.
* [ ] Confirm that dialogue strings reside completely inside `meetings_transcriptsegment` blocks without data replication in the `tasks_projecttask` table rows.
* [ ] Attempting to delete a parent `Project` row triggers an active cascade deletion loop, clearing all downstream child records cleanly to prevent data leak loops.

### Spatial Drivers Integration

* [ ] The `pgvector` application extension returns a valid status line during verification checks via SQL queries.
* [ ] Running a test model query against the database verifies that the `embedding` attribute on `ProjectTask` accepts an array of 384 dimensions.
* [ ] Forcing an extraction processing exception triggers an atomic database rollback sequence, preventing incomplete task rows from being written to the workspace.
* [ ] The dashboard tool visualizes database readiness metrics at the route path `http://localhost:3000/admin/database/`.