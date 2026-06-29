# Smart Meeting Action Tracker (SMAT) — Updated Build Plan

## Purpose

This document defines the complete implementation roadmap for the Smart Meeting Action Tracker (SMAT).

The build plan is engineered to minimize engineering risk, isolate data processing layers, and enforce incremental progress. Every development step requires the generation of a verifiable, implementable deliverable that hooks directly into the host system framework immediately rather than remaining isolated.

All execution elements operate natively on the host workstation environment; **no virtualized containers or Docker configurations are utilized**.

---

## Build Philosophy & Core Principles

* **Direct Workstation Execution:** All storage layers (PostgreSQL, Redis), queue workers (Celery), and network interfaces run natively on the operating system environment.
* **Continuous Integration Surface:** Whenever a component is built, it must be mounted immediately into the global routing map or shell context wrapper rather than left disconnected.
* **Accountability-First AI:** Artificial intelligence systems serve exclusively as structured extraction components guided by database boundaries, deterministic data lineage, and explicit manual human-in-the-loop review.

---

## Recommended Development Workflow

For each unit, follow this sequence:

1. Schema Adjustment / Database Configuration Modification
2. Native Backend Logic Implementation
3. REST Endpoint / WebSocket Channel Construction
4. Frontend Interface Creation & Immediate Matrix Integration
5. Error Handling & Validation Fail-Safes
6. Manual Verification Check Execution

---

## Comprehensive Unit Breakdown

### Unit 1 — Monorepo Workspace Initialization

* **Objective:** Establish the local monorepo directory architecture, configure isolated runtime configurations, and verify local development runtime states.
* **Implementation:**
* Configure structural top-level folders: `/frontend` (Next.js 14+ App Router), `/backend` (Django REST Framework), and `/workers` (Celery Tasks).
* Configure local environment variable sheets (`.env.local` and `.env`) targeting native connection strings on localhost.


* **Immediate System Integration:** Mount standard path alias configurations (`@/*`) across both environments to simplify internal cross-boundary module routing.
* **Implementable Deliverable:** Initial repository check-in where launching `npm run dev` (port 3000) and `python manage.py runserver` (port 8000) concurrently yields zero environmental errors.

---

### Unit 2 — High-Performance Executive Landing Page

* **Objective:** Create the application landing screen based on a premium tech aesthetic, incorporating industry-standard typography and clean design tokens.
* **Design & Aesthetic Architecture:**
* **Typography Scale:** Hard-coded to **Inter** across all UI weights.
* **Color Theme Canvas:** Deep matte ink black surface (`#121414` / `#0A0A0A`) for Dark mode, clean warm cream canvas (`#faf9f5`) for Light mode.
* **Accent Color Token:** Vibrant tech-driven light blue (`#3b82f6` / `#60a5fa`) utilized for main focal points, replacing all orange variations.
* **Structural Edges:** Sharp, editorial `0px` geometric layout lines for Light mode; responsive soft rounded corners (`radius-lg` to `radius-xl`) for Dark mode.


* **Copy & Content Matrix:** Render the structural hero headers, the signature tagline (*"High-Performance Executive Insight"*), and three verbatim mock Kanban strategy cards (*Global Logistics Architecture*, *M&A Audit: Project Vector*, and *Cyber Resilience*).
* **Immediate System Integration:** Mount this layout as the primary entry point file inside `/src/app/page.tsx` to handle incoming traffic immediately.
* **Implementable Deliverable:** A visually complete, responsive landing page displaying the verbatim copy deck and Inter font styling.

---

### Unit 3 — Relational Database Schema Execution

* **Objective:** Build the transactional relational storage layer natively within a local PostgreSQL database instance.
* **Implementation:**
* Define schema tables mapping multi-tenant attributes for `Project`, `User`, `Meeting`, `TranscriptSegment`, and `ProjectTask`.
* Enforce Third Normal Form (3NF) boundaries. Establish an explicit many-to-many junction model (`tasks_projecttask_context_segments`) to link tasks cleanly back to exact voice transcript entries without duplicating strings.
* Integrate the `pgvector` extension natively into the local PostgreSQL cluster database.


* **Immediate System Integration:** Execute Django migration tracking commands. **Do not use destructive squash methods**; append new sequential change tracking files to maintain forward migration graph safety.
* **Implementable Deliverable:** Verification that running `\dt` within the local PostgreSQL terminal displays all normalized tables ready for relational writes.

---

### Unit 4 — JWT Authentication & Secure Invite Pipeline

* **Objective:** Build a secure session framework utilizing JSON Web Tokens and specialized user invitation hooks.
* **Implementation:**
* Implement backend DRF logic to issue access tokens alongside HttpOnly refresh cookies.
* Construct an invitation routing engine that generates randomized UUIDv4 tracking parameters tied to specific invitee email strings.
* Build the frontend registration template inside `/src/app/login`. If a valid UUIDv4 parameter arrives, automatically pre-fill and freeze the email input form to eliminate token highjacking.


* **Immediate System Integration:** Wrap the top-level layout tree inside a global React `AuthProvider` context shell to handle state updates down the component tree.
* **Implementable Deliverable:** A working backend registration portal that accepts an invitation token, creates a verified user profile, and saves a secure JWT access payload into browser cookies.

---

### Unit 5 — Client-Side Audio Capturing & WebAssembly Transcoding

* **Objective:** Capture live workshop audio directly within the browser view and transcode streams efficiently on the client side.
* **Implementation:**
* Initialize native HTML5 MediaDevices APIs to stream input signals from the workstation microphone.
* Implement a client-side Web Worker node using `FFmpeg.wasm` to transcode high-bitrate raw audio down into lightweight, optimized mono MP3 files (64kbps) inside the client browser.


* **Immediate System Integration:** Embed this media processing pipeline straight into the dashboard workspace control block component.
* **Implementable Deliverable:** A real-time browser recording button component that outputs compressed, small binary audio blobs to local storage arrays.

---

### Unit 6 — Local Asynchronous Processing Grid (Redis & Celery)

* **Objective:** Set up an asynchronous task environment operating natively on the local machine without container abstraction layers.
* **Implementation:**
* Install and run a Redis server instance natively on localhost (port 6379) to serve as the application's message transport broker.
* Configure Celery task tracking loops inside the Django backend environment to connect straight to the local Redis socket interface.


* **Immediate System Integration:** Wire explicit processing state hooks (`AWAITING_CONTEXT`, `PROCESSING`, `SUCCESS`, `FAILURE`) directly to database transaction tables to capture engine transitions cleanly.
* **Implementable Deliverable:** Running a standalone local terminal process instance (`celery -A config worker --loglevel=info`) completes a test task loop successfully without routing dropouts.

---

### Unit 7 — Audio Transcription Pipeline (Whisper Integration)

* **Objective:** Transcribe binary meeting audio assets asynchronously into timestamp-mapped textual components.
* **Implementation:**
* Integrate the `faster-whisper` Python package natively inside the local Celery compute app environment.
* Write extraction scripts to process finalized meeting audio fragments, parse speaker-separated arrays, and write individual text outputs sequentially into rows within the `TranscriptSegment` table.


* **Immediate System Integration:** Wire real-time status notifications using an open backend loop to push incoming text sequences back into the frontend dashboard display frame.
* **Implementable Deliverable:** A background task routine that accepts an MP3 input file on disk and outputs timestamped text rows with precise start/end parameters to the database.

---

### Unit 8 — Structured AI Task Extraction Engine

* **Objective:** Extract structured agile task assignments from long raw text arrays using strict schema compliance steps.
* **Implementation:**
* Implement an extraction service utilizing the Python `instructor` package to parse raw transcript sets via a localized LLM/OpenAI endpoint call.
* Enforce strict structural mapping using explicit Pydantic models to guarantee incoming task structures always include a target title, detailed description text, and assignees.


* **Immediate System Integration:** Automatically create a many-to-many junction relationship mapping the new `ProjectTask` rows directly to their original supporting rows in the `TranscriptSegment` table.
* **Implementable Deliverable:** A validation script that transforms unstructured text blocks into verifiable, database-compliant JSON task models without data drift.

---

### Unit 9 — Vector Distance Deduplication Pipeline

* **Objective:** Protect project workspaces from task redundancies by executing high-dimensional semantic similarity lookups.
* **Implementation:**
* Integrate the `all-MiniLM-L6-v2` transformer model into the backend service to map text arrays into 384-dimensional floating-point coordinate sets.
* Implement a database lookup routine using `pgvector` to evaluate cosine distance metrics across existing tasks. If a collision drops below the `0.15` distance boundary threshold, suspend typical task creation operations and mark the item state as `DUPLICATE_HOLD`.


* **Immediate System Integration:** Tie this verification step directly into the task creation pipeline. This forces items flag-triggered for deduplication straight into a specialized layout validation pane for user review.
* **Implementable Deliverable:** A backend testing route that catches overlapping item summaries (e.g., "Review server firewalls" vs. "Audit cloud firewall access parameters") and redirects them to processing holds.

---

### Unit 10 — Multi-Tenant Role-Aware Kanban Interface

* **Objective:** Construct a core workspace dashboard that dynamically alters its feature set based on the authenticated user's access level (RBAC).
* **Implementation:**
* Build an agile Kanban board layout built natively with standard styling tokens and icons from the `lucide-react` library.
* Imbue the component layout with explicit permission logic:
* **`LEADER` Access:** Enable full click-and-drag mutations, editing cards, and layout re-ordering parameters via `PATCH`/`PUT` endpoints.
* **`MEMBER` Access:** Render a read-only board structure. Enforce HTML `disabled` attributes across all form inputs and block card dragging interactions.




* **Immediate System Integration:** Nest this agile dashboard board directly inside the layout sub-route (`/src/app/dashboard/page.tsx`).
* **Implementable Deliverable:** Changing an authenticated session role from Leader to Member dynamically modifies the board interface from an editable workspace to a locked, read-only layout.

---

### Unit 11 — Split-Screen Conflict Resolution Portal

* **Objective:** Provide project leaders with an interactive interface to manually resolve flagged task duplicates.
* **Implementation:**
* Construct a balanced 50/50 vertical view split component (`grid grid-cols-2`) partitioned by a clear vertical border line (`border-r border-color-border`).
* Render existing task data models on the left side, and place the incoming duplicate task proposals on the right side.
* Connect the action triggers to dedicated API endpoints: "Deduplicate & Merge Context" routes to `/merge-context/`, and "Override & Commit New Row" routes to `/override-commit/`.


* **Immediate System Integration:** Wire this component as a conditional overlay within the primary workspace shell layout, rendering automatically whenever duplicate items are caught.
* **Implementable Deliverable:** Clicking the "Merge Context" button fires an isolated `POST` network request that combines historical lineage tags and clears the active duplication flag from the workspace view.

---

### Unit 12 — Version-Safe Evidence Submission Tracker

* **Objective:** Allow team members to upload proof-of-work validation files without overwriting existing historical submissions.
* **Implementation:**
* Build a multi-part file upload form using `FormData` collections linked to the Supabase Storage API connection paths.
* Implement an incremental file naming tracking method within the backend architecture. If a project member re-submits documentation after a task is rejected, automatically increment the `submission_attempt` database integer and save the file matching the strict naming format:
`projects/{project_id}/tasks/{task_id}/sub_v{submission_attempt}_{filename}`


* **Immediate System Integration:** Integrate this pipeline into the detail modal view of individual task components.
* **Implementable Deliverable:** Submitting a third file validation attachment records a new file entry marked as `sub_v3` in the storage directory, leaving `sub_v1` and `sub_v2` intact.

---

### Unit 13 — Full System Integration & End-to-End Workflow Wiring

* **Objective:** Remove the temporary "smat initialized" startup message completely, establish secure edge middleware routing guards, and link all system layers together into an automated, multi-tenant pipeline.
* **Implementation:**
* Refactor the root page `/src/app/page.tsx` into a routing interceptor that reads authentication tokens from cookies and redirects unauthenticated traffic to `/login` and active accounts to `/dashboard`.
* Establish a Next.js server-side `middleware.ts` gateway layer to protect internal paths from unauthorized browser access requests.
* Connect the pre-built components into a unified responsive dashboard matrix, grouping the live audio streaming widgets, the Kanban systems, and the evidence upload tools based on user roles.
* Connect the transcript streaming terminal to the active backend Django channels (`ws://`) to feed real-time incoming processing lines directly into local state variables.


* **Implementable Deliverable:** A fully integrated application environment on localhost where an authenticated user can register, run a live workshop audio recording session, watch transcription text stream in via WebSockets, track automated task extractions, handle vector duplication alerts, and submit proof-of-work documentation—all operating under strict multi-tenant permission rules with total data lineage transparency.

---

## Technical Risk Management Matrix

| High-Risk Vector | Core System Failure State | Local Workstation Mitigation Blueprint |
| --- | --- | --- |
| **Speaker Diarization Shift** | Distorted room audio causes transcription systems to mix speaker identifiers, corrupting task ownership metrics. | Implement a manual editing step within the transcription container block to let users adjust speaker assignments before confirming task changes. |
| **AI Structural Parsing Failures** | External LLM endpoints return poorly formatted JSON text, breaking structural application validation rules. | Deploy a strict schema guard layer using Pydantic validation criteria to catch processing anomalies and trigger automated repair scripts. |
| **Local Processing Congestion** | Running complex audio processing and vector analysis jobs directly on the local PC thread pool causes message drops. | Configure a distinct background worker channel strategy with specific processing limits to prevent thread bottlenecks on the host environment. |

---

## Master Success Verification Checklist

### Phase 1: Local Environmental Integrity

* [ ] Running `npm run build` generates clean Next.js deployment output bundles without linting exceptions or typescript compilation errors.
* [ ] Navigating directly to backend resource routes without active authorization tokens triggers a prompt `403 Forbidden` response code.

### Phase 2: User Onboarding & Interface Accuracy

* [ ] Accessing the application landing page displays the complete copy deck styled with standard Inter typography and modern light blue accent colors.
* [ ] Attempting to access protected paths while logged out triggers an immediate redirect to the login interface.
* [ ] Accepting an invitation via a specialized link extracts token parameters from the URL and locks the email entry field.

### Phase 3: Live Workspace & Pipeline Operations

* [ ] Activating the dashboard audio component captures workshop voices and outputs compressed MP3 chunks within the client browser.
* [ ] Processing a meeting audio asset schedules a background task, creates proper timestamp data rows, and populates the `TranscriptSegment` tables.
* [ ] Creating an identical task item triggers the deduplication check, stops typical creation workflows, and routes the card to the Split-Screen panel.
* [ ] Re-submitting task validation files saves a distinct data record labeled with an incremented tracking version, preventing overwrites.