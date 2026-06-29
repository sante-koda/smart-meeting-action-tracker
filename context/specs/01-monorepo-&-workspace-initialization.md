# Functional Specification: Unit 1 — Monorepo Workspace Initialization

read `context/AGENTS.md` before starting

## 1. Goal

Establish the unified local monorepo directory architecture for the Smart Meeting Action Tracker (SMAT) project running natively on the host workstation, configuring isolated runtime environment variables and verifying that both the Next.js frontend (port 3000) and Django backend (port 8000) initialize concurrently with zero environment errors.

---

## 2. Design

The repository utilizes a clean multi-directory split structure to cleanly isolate client, server, and worker execution environments without containerization layers. All configuration points refer directly to native local system loopbacks (`localhost`).

### 2.1 Monorepo Structural Directory Map

```text
smat-workspace-core/
├── frontend/                     # Next.js Application Root Boundary
│   ├── package.json
│   ├── tsconfig.json
│   ├── next.config.mjs
│   ├── .env.local                # Local Frontend Environment Variables
│   └── src/
│       └── app/                  # App Router Workspace
│           ├── layout.tsx
│           └── page.tsx          # Initial Workspace Hook Frame
├── backend/                      # Django REST Framework Root Boundary
│   ├── manage.py
│   ├── .env                      # Local Backend Environment Variables
│   └── config/                   # System Core Configuration Folder
│       ├── __init__.py
│       ├── settings.py           # Relational & Broker Environment Bindings
│       ├── urls.py               # Global Gateway Route Maps
│       └── celery.py             # Task Queue Initialization Engine
└── workers/                      # Shared Background Asynchronous Task Definition Block
    └── tasks.py                  # Standalone Worker Script Mapping Target

```

### 2.2 Path Alias Layout Design

* **Frontend Alignment:** Native Typescript imports map directly via a custom prefix shortcut rule defined inside `tsconfig.json`. This redirects any sequence referencing `@/*` down to the active root code layer located within `/frontend/src/*`.
* **Backend Alignment:** Direct Python search optimization targets lookups inside `/backend`, ensuring local application context subfolders inside `apps/` remain descriptive and easily discoverable without fragile deep-relative path strings (`../../`).

---

## 3. Implementation

### 3.1 Schema Adjustment / Database Configuration Modification

Because this unit focuses strictly on initialization, no operational production database tables are migrated yet. Instead, the local service configurations are configured to communicate cleanly with your native PC background processes.

1. Create a local environment setup template sheet inside `/backend/.env` containing the direct network paths:
```env
DEBUG=True
SECRET_KEY=dev-smat-crypto-token-2026-local
DATABASE_URL=postgres://postgres:postgres@localhost:5432/smat_db
REDIS_URL=redis://localhost:6379/0

```


2. Modify `backend/config/settings.py` to parse these variables using a local python-dotenv or django-environ parsing routine. Route the default database dictionary structure to read directly from the `DATABASE_URL` string:
```python
import environ
import os

env = environ.Env(DEBUG=(bool, False))
environ.Env.read_env(os.path.join(os.path.dirname(os.path.dirname(__file__)), '.env'))

DEBUG = env('DEBUG')
SECRET_KEY = env('SECRET_KEY')

DATABASES = {
    'default': env.db('DATABASE_URL')
}

```



### 3.2 Native Backend Logic Implementation

Initialize the asynchronous task architecture natively using standard local application calls.

1. Generate the foundational configuration structure inside `/backend` by executing `django-admin startproject config .`.
2. Construct the localized task-broker entry layout by writing `backend/config/celery.py`:
```python
import os
from celery import Celery

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
app = Celery('smat_workers')

# Read configurations directly from Django settings using standard namespaces
app.config_from_object('django.conf:settings', namespace='CELERY')
app.autodiscover_tasks()

```


3. Append celery instance linking declarations straight inside `backend/config/__init__.py` to force background workers to register hooks cleanly whenever the backend framework is spun up:
```python
from .celery import app as celery_app
__all__ = ('celery_app',)

```


4. Define the broker binding parameters explicitly in `backend/config/settings.py`:
```python
CELERY_BROKER_URL = env('REDIS_URL')
CELERY_RESULT_BACKEND = env('REDIS_URL')

```



### 3.3 REST Endpoint / WebSocket Channel Construction

Create a simple validation check endpoint to verify that the local web framework can boot up cleanly on port 8000 and process incoming network connections.

1. Open `backend/config/urls.py` and write a compact, declarative health confirmation view function:
```python
from django.contrib import admin
from django.urls import path
from django.http import JsonResponse

def local_health_check(request):
    return JsonResponse({
        "status": "online",
        "service": "smat-backend-core",
        "environment": "native-workstation"
    })

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/health/', local_health_check),
]

```



### 3.4 Frontend Interface Creation & Immediate Matrix Integration

Bootstrap the workspace user interface and tie its internal system flags to your local environment configurations.

1. Within the root directory, drop down into the folder view and initialize the Next.js shell layout:
```bash
npx create-next-app@14 frontend --typescript --tailwind --app --src-dir --import-alias "@/*"

```


2. Create the frontend configuration runtime environment sheet inside `/frontend/.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:8000

```


3. Update the primary layout root route view located at `frontend/src/app/page.tsx`. This functions as a temporary workspace check to verify execution paths before the rich landing experience is deployed in Unit 2:
```tsx
import React from 'react';

export default function HomeInitPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#faf9f5] p-24 text-[#081525]">
      <div className="rounded-xl border border-[#1D2A3A]/15 bg-white p-8 text-center shadow-sm">
        <h1 className="font-sans text-2xl font-bold tracking-tight">SMAT Workspace Initialized</h1>
        <p className="mt-2 text-sm text-[#44474c]">Frontend application interface running natively on Port 3000.</p>
      </div>
    </main>
  );
}

```



### 3.5 Error Handling & Validation Fail-Safes

Integrate explicit startup checks within both execution layers to immediately surface environment or configuration errors.

* **Backend Fail-Safe:** Place a conditional validation constraint inside `backend/config/settings.py` checking for the existence of required environment strings. If a key is missing or misconfigured, catch the error early and raise a clean `ImproperlyConfigured` exception containing specific setup text, replacing multi-line stack traces:
```python
from django.core.exceptions import ImproperlyConfigured

for required_var in ['DATABASE_URL', 'REDIS_URL', 'SECRET_KEY']:
    if not os.environ.get(required_var) and not env.str(required_var, default=''):
        raise ImproperlyConfigured(
            f"CRITICAL CONFIGURATION ERROR: The required environment variable '{required_var}' "
            f"is missing from the local configuration sheet. Ensure native services are configured on localhost."
        )

```


* **Frontend Fail-Safe:** Ensure that running configuration builds cannot progress if path definitions break. Confirm that the global routing structure inside `next.config.mjs` handles cross-origin protection constraints smoothly across the local loopbacks without throwing errors.

### 3.6 Manual Verification Check Execution

Confirm local workstation orchestration operations manually across separate terminal windows.

1. **Local Database Verification:** Open your terminal and confirm your native PostgreSQL database is running locally:
```bash
psql -h localhost -U postgres -d smat_db -c "SELECT version();"

```


2. **Backend Engine Boot Check:** Open a dedicated terminal tab, execute dependency installation, and initialize the system on port 8000:
```bash
cd backend
python -m venv venv
source venv/bin/activate # Use venv\Scripts\activate on Windows
pip install django djangorestframework django-environ celery redis psycopg2-binary
python manage.py runserver 127.0.0.1:8000

```


*Verify that hitting `http://localhost:8000/api/health/` in your browser returns the exact corporate runtime confirmation JSON string.*
3. **Frontend Interface Boot Check:** Open a separate terminal tab, mount package contexts, and run the development server on port 3000:
```bash
cd frontend
npm install
npm run dev

```


*Verify that hitting `http://localhost:3000` renders the clean, centered "SMAT Workspace Initialized" setup card successfully.*

---

## 4. Dependencies

### 4.1 Backend Environment Packages

Add these packages to `backend/requirements.txt`:

* `django>=4.2,<5.0` — Primary transactional web core.
* `djangorestframework>=3.14.0` — Native endpoint mapping tools.
* `django-environ>=0.11.2` — Environment loading utility.
* `celery>=5.3.6` — Background distributed queue management process.
* `redis>=5.0.1` — Driver wrapper connecting Django to the local memory broker.
* `psycopg2-binary>=2.9.9` — Direct relational bridge linking Python tasks straight to the native PostgreSQL database cluster.

### 4.2 Frontend Environment Packages

Add these packages to `frontend/package.json`:

* `next@14.2.3` — Primary full-stack client workspace framework.
* `react@18.3.1` / `react-dom@18.3.1` — User interface layout engines.
* `typescript@5.4.5` — Structural type verification support.
* `tailwindcss@3.4.3` — Design system design utility framework.

---

## 5. Verification Checklist

### System Initialization Checks

* [ ] Running `python manage.py check` executes cleanly within the local server directory, displaying zero technical runtime compilation warnings.
* [ ] Navigating a web worker node directly to `http://localhost:8000/api/health/` produces a clean `200 OK` status header with the message `"status": "online"`.
* [ ] Intentionally renaming the local `.env` configuration file triggers the custom `ImproperlyConfigured` exception block, halting execution safely before a crash occurs.
* [ ] Inspecting the runtime dependencies inside `frontend/tsconfig.json` confirms that the path mapping keys match the precise layout parameters: `"@/*": ["./src/*"]`.
* [ ] Running `npm run build` within the `/frontend` working subfolder completes successfully, outputting clean, optimized client bundles without generating type validation exceptions.
* [ ] Running both servers concurrently allows a user to access the initialization view on port 3000 and fetch tracking data from port 8000 simultaneously without cross-origin sharing blockages.