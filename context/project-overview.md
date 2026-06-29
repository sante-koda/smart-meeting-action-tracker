# project-overview.md

## 1. Project Overview
The Smart Meeting Action Tracker (SMAT) is an enterprise-grade, multi-tenant workspace application designed to optimize group project management through automated, high-fidelity transcription, natural language task extraction, and cryptographic auditability pipelines. Built using a modern full-stack decoupled architecture consisting of a Next.js frontend and a Django REST Framework backend, SMAT bridges the gap between conversational raw audio files and strict agile tracking environments. The platform captures human voice interaction, processes it on the client side using WebAssembly, extracts deliverables via structural AI validation layers, guards production task boards against redundancy using semantic vector similarity checks, and maintains an unalterable database trail connecting live tasks back to exact spoken words.

---

## 2. Core Project Goals
1. **Automate Data Extraction:** Eliminate manual meeting minutes by converting raw multi-speaker audio into distinct, validated, and structured project tasks within 15 minutes of meeting termination.
2. **Enforce Absolute Data Lineage:** Establish deep data traceability by linking every automatically generated task to its non-continuous source transcript fragments using relational database constraints.
3. **Prevent Agile Board Redundancy:** Mitigate task duplication by executing mathematical vector similarity checks over all project task items before committing new tasks to production status.
4. **Secure Project Accountability:** Protect the integrity of academic or enterprise project analytics by implementing structural access controls and unalterable versioned artifact logging for user deliverables.
5. **Optimize Infrastructure Overhead:** Minimize server-side transcoding costs and network load by shifting media processing mechanics directly to the client browser web layer.

---

## 3. End-to-End Core User Flow
1. **Onboarding:** A new user receives an email containing a cryptographically secure, randomized UUIDv4 token invitation link. They click the link, navigating to the Next.js registration view where their target email input field is programmatically locked, and complete identity verification.
2. **Session Capture:** The Project Leader initiates a meeting recording inside the web workspace. The application captures multi-author conversational audio natively via the browser's HTML5 `MediaRecorder` API.
3. **Edge Compression & Upload:** Upon stopping the recorder, a client-side WebAssembly thread running `FFmpeg.wasm` transcodes the raw audio from heavy PCM/WAV formats down to an optimized 64kbps mono MP3 directly in browser memory. The MP3 file is then dispatched asynchronously to the Django backend.
4. **Context Window Buffering:** The meeting status initializes to `AWAITING_CONTEXT`, triggering a delayed Celery worker task with a 15-minute countdown. During this window, regular group members upload supporting visual materials (e.g., whiteboard photos). The Project Leader can optionally bypass this wait window by clicking a "Process Now" override button to force immediate processing.
5. **Asynchronous Processing Engine:** The active Celery task pushes the audio payload through Whisper for timestamped transcript segment generation. The text chunks are then evaluated by a Cloud LLM bounded by an immutable Pydantic/Instructor verification loop to prevent schema formatting failures.
6. **Semantic De-duplication Gating:** The extracted tasks are mapped into high-dimensional coordinates via an `all-MiniLM-L6-v2` embedding model. PostgreSQL executes a `pgvector` cosine distance calculation against active production tasks. If a collision drops below a 0.15 distance threshold (similarity > 85%), the standard task promotion pipeline is locked, forcing the Project Leader to open a Split-Screen Resolution Portal to manually Merge, Link, or Ignore the duplicate.
7. **Task Activation & Lineage Tracing:** Approved tasks are committed to the database in a `TODO` state. The Project Leader views the interactive meeting timeline where selecting any task automatically highlights multiple non-continuous source sentences across the transcript view.
8. **Execution & Auditing Loop:** Assigned Project Members transition tasks from `TODO` to `IN_PROGRESS` to `AWAITING_VERIFICATION`. When flagging a task for verification, the member must upload digital proof of work. This file is written directly to a secure Supabase storage container running Row-Level Security (RLS) tracking, utilizing an immutable folder path pattern (`projects/{project_id}/tasks/{task_id}/sub_v{submission_attempt}_{filename}`) to preserve a tamper-proof historical record of all submission failures and revisions.

---

## 4. Feature Categorization

### Ingestion & Edge Processing
* **HTML5 Media Recording:** Native web-browser audio capture wrapper without reliance on external desktop or mobile plugins.
* **Client-Side WebAssembly Transcoding:** In-browser conversion of multi-speaker streams using `FFmpeg.wasm` to deliver lightweight 64kbps mono MP3 files.
* **Multi-Modal Asset Association:** Drag-and-drop file upload engine allowing users to bundle visual media (whiteboards, diagrams) into the pending meeting buffer.

### AI Extraction & Context Engine
* **Automated Diarization & Transcription:** High-fidelity conversion of raw audio into distinct text fragments categorized by sequential speaker labels and real-number timestamps.
* **Self-Healing Pydantic Extraction Layer:** Dual-stage structural verification utilizing Instructor validation loops to catch, repair, and format LLM outputs into exact JSON data schemas.
* **Failure Telemetry Retention:** Automated logging of rejected AI task models inside draft database tables to accumulate negative examples for future offline few-shot prompt training.

### Data Provenance & Traceability
* **Many-to-Many Context Junction Mapping:** Relational junction schema table connecting long-term agile deliverables to non-sequential chronological blocks of meeting conversation text.
* **Interactive Timeline Highlighting:** A UI tracking component that filters and illuminates source transcript strings when an unverified task card is inspected.

### Agile Lifecycle & Access Management
* **Role-Based Access Control (RBAC):** Immutable schema configuration restricting Project Members to status updates and file uploads while reserving task creation, description mutation, and task rejection authorities exclusively for Project Leaders.
* **Split-Screen Resolution Gate:** A 50/50 dashboard component displaying conflicting task properties side-by-side, requiring explicit leader confirmation to execute data Merges, Dependency Linking, or Creation Overrides.

### Security & Multi-Tenant Isolation
* **Supabase Row-Level Security (RLS):** Server-side policy architecture blocking unauthorized public link scraping by validating user session tokens against the target workspace group partition.
* **Identity-Bound Token Invitations:** UUIDv4 validation mapping that locks the target registration email field to match the exact address defined on the invitation record.

---

## 5. System Scope Boundaries

### In-Scope (What is Being Built)
* Client-side audio compilation, compression, and encoding via `FFmpeg.wasm` inside a Next.js web ecosystem.
* Dual-stage Celery execution queues supporting 15-minute countdown buffers and transactional "Process Now" database overrides.
* Pydantic schema validation routines driving structured model extractions.
* Post-meeting text timeline generation mapping task entries to multiple distinct `TranscriptSegment` primary keys via a normalized junction table.
* Vector similarity scanning over active workspace schemas using PostgreSQL `pgvector` supported by an optimized HNSW graph index.
* Absolute multi-tenant data partitioning validated through backend API middleware layers and Supabase RLS policies.
* Immutable folder structure tracking sequential submission version numbers for task verification evidence.

### Out-of-Scope (What is NOT Being Built)
* **External Calendar Integration Services:** No two-way syncing pipelines with third-party software (e.g., Google Calendar, Outlook Graph API). All project timelines, deadlines, and tracking updates are processed and stored natively within internal relational schema tables.
* **Real-Time Collaborative Document Workspace Editing:** No multi-user live document editing panels leveraging Operational Transformation (OT) or Conflict-free Replicated Data Types (CRDTs). All system modifications are handled via asynchronous, single-user RESTful API calls.

---

## 6. Success Criteria ("Definition of Done")
* **Database Normalization Integrity:** The relational schema passes structural deployment checks in PostgreSQL, maintaining Third Normal Form (3NF) across the core `projects`, `users`, `meetings`, `transcripts`, and `tasks` tables.
* **Pipeline Error Isolation:** The background Celery extraction worker processes validated transcript payloads cleanly, returning a zero-percentage unhandled exception rate across 50 consecutive automated mock testing cycles.
* **Deduplication Threshold Accuracy:** The `pgvector` HNSW index executes similarity lookup queries in under 10 milliseconds, successfully routing duplicate item strings to the Split-Screen Resolution Portal whenever the calculated cosine distance drops below the 0.15 boundary limit.
* **RBAC Enforcement Security:** Integration tests verify that any raw HTTP `PATCH` or `PUT` request aimed at altering core task requirements (title, description text, or point assignments) initiated by a regular Project Member user account returns a strict `403 Forbidden` status response code.
* **Tamper-Proof File Integrity:** The application data stream correctly processes sequential task failures by incrementing the `submission_attempt` integer and saving separate, non-overwritten artifacts to the Supabase container according to the predefined versioned directory structure.