# Technical Specification File: Unit 13 — Full System Integration & End-to-End Workflow Wiring

read `context/AGENTS.md` before starting

## Goal

The goal of this unit is to eliminate the temporary "smat initialized" startup message completely, construct a secure server-side edge routing middleware layer to safeguard internal application frames, and seamlessly wire the frontend components with the backend multi-tenant architecture into an automated end-to-end workspace lifecycle on localhost.

---

## Design

* **Layout and Framework:** A unified, fully responsive multi-tenant dashboard matrix utilizing CSS Grid and Flexbox layouts. The main interface frame is titled `Project Hub`.
* **Semantic Token Mapping:** * The primary background canvas for application frames and main layouts implements `color-background` (`#faf9f5` in Light Mode / `#121414` or `#0A0A0A` in Dark Mode).
* The structural layout cards, groupings, and table containers utilize `color-surface-container` (`#efeeea` in Light Mode / `#1e2020` in Dark Mode).


* **Role-Based Workspace Matrix Layout:**
* **Project Leader Frame:** Displays full agile orchestration utilities, live workshop audio record streams, and access to the Split-Screen Resolution Portal for duplicate tasks.
* **Project Member Frame:** Restricts core structural fields to read-only format. Displays an integrated Proof-of-Work Evidence Upload panel.


* **Transcript Streaming Container:** A dedicated editorial log window designed like a live CLI terminal, showcasing raw streaming textual sentences alongside active speaker indicators.

---

## Implementation

### 1. Schema Adjustment / Database Configuration Modification

* **Foreign Key and Lineage Constraints:** Verify that all core operational tables—`projects`, `users`, `meetings`, `transcripts`, and `tasks`—maintain proper transactional integrity constraints to enforce 3NF structure. No row inside `tasks_projecttask_context_segments` or the embedding tables may exist without a direct relational mapping back to an active task and source transcript fragments.
* **Evidence Submission Tracking Counter:** Ensure the task relational tracking schema contains an explicit `submission_attempt` tracking integer attribute (defaulting to `1` on creation) to govern the sequential iteration of proof-of-work documentation.
* **Vector Index Tuning:** Confirm that the high-dimensional semantic task embedding column on the `ProjectTask` table space is correctly indexed via the PostgreSQL `pgvector` HNSW index configuration to keep vector similarity lookups operating under the required 10-millisecond threshold boundary.

### 2. Native Backend Logic Implementation

* **Multi-Tenant Authentication Cookie Extractor:** Implement custom backend cookie-parsing middleware within the Django request-response lifecycle to extract, decode, and validate JSON Web Tokens (JWT) or session identifiers passed from browser clients.
* **Role-Based Access Control (RBAC) Imperative:** Program a permission policy layer inside the backend application layer that intercepts all incoming data mutation attempts. If a session not registered as the Project Leader submits an HTTP `PUT` or `PATCH` request targeting core structural attributes (`title`, `description`, `due_date`, or `story_points`), the system must block execution immediately and throw a strict `403 Forbidden` error response.
* **Non-Destructive File Versioning Strategy:** Program backend object handler logic to catch sub-work documentation uploads. The logic must increment the database `submission_attempt` tracking integer and generate a unique, non-overwriting destination filepath string complying with the pattern: `projects/{project_id}/tasks/{task_id}/sub_v{submission_attempt}_{filename}`.
* **Deterministic Lineage Transaction Gatekeeper:** Build a database transaction routine ensuring that any task extractions failing high-dimensional vector coordinate generation or structural data linkage context mapping trigger an instant, complete operational rollback.

### 3. REST Endpoint / WebSocket Channel Construction

* **Live Transcript Streaming Channel (`ws://`):** Establish an asynchronous WebSocket routing path at `ws://localhost:8000/ws/meetings/<meeting_id>/stream/` via Django Channels. This layer connects directly to the Redis message transport queue to receive processed background text segments from Celery workers and broadcast them instantly to active frontend sockets.
* **Data Payload Specifications:** Ensure the WebSocket payload emits structured JSON objects detailing:
```json
{
  "segment_id": "uuid",
  "speaker_label": "Speaker_01",
  "text": "Extracted string segment from live workshop recording...",
  "timestamp_start": "00:14.20",
  "timestamp_end": "00:18.55"
}

```


* **Multi-Tenant Project Core Endpoint:** Ensure `/api/projects/<project_id>/dashboard/` validates project tenancy limits based on verified user session ownership prior to returning core Kanban or media records.

### 4. Frontend Interface Creation & Immediate Matrix Integration

* **Root Route Refactoring (`/src/app/page.tsx`):** Remove the placeholder "smat initialized" text completely. Refactor the file into a clean, server-side entry point that evaluates request cookies. If valid session credentials reside inside the client storage context, issue an immediate Next.js redirect to `/dashboard`; otherwise, redirect to `/login`.
* **Edge Routing Middleware Gateway (`/src/middleware.ts`):** Create a server-side edge-runtime `middleware.ts` file at the root source layer. Configure the matcher array to intercept all requests directed to internal operational matrices:
```typescript
export const config = {
  matcher: ['/dashboard/:path*', '/projects/:path*', '/admin/:path*'],
};

```


The middleware must extract cookie data, evaluate token presence, and terminate unauthorized browser route parsing by forcing an immediate redirect back to `/login`.
* **Dashboard Component Wiring:** Connect the pre-built sub-modules inside `/src/app/dashboard/page.tsx` into an unified responsive workspace display:
* **Audio Recorder Terminal:** Integrate native HTML5 microphone capture and WebAssembly-driven client-side audio transcoding widgets.
* **Live Transcript Stream Log:** Map local React state arrays to incoming messages from the WebSocket connection to display text in real time.
* **Kanban Strategy Interface:** Feed data lists dynamically into active Kanban blocks utilizing visual components defined in the color token layout system:
* *Card Module 1:* Display system tag `ACTIVE STRATEGY`, temporal marker `Q4 FY24`, core text `Global Logistics Architecture`, and a solid Coral circular link icon block housing `->`.
* *Card Module 2:* Display system tag `ON HOLD`, text `M&A Audit: Project Vector`, and a tracking progress bar displaying `65% Task Completion`.
* *Card Module 3:* Display system tag `CRITICAL`, text `Cyber Resilience`, and a desaturated border circle container housing a sharp directional indicator line `->`.


* **Evidence Upload System:** Embed the file capture component configured to push files securely to Supabase Storage.



### 5. Error Handling & Validation Fail-Safes

* **WebSocket Connection Resilience:** Embed auto-reconnection state loops inside the frontend canvas using exponential backoff timers (e.g., retry at 2s, 4s, 8s, up to 30s max). In the event of network disruption, preserve current streamed transcript line states while cleanly displaying a desaturated network warning tag in the console header.
* **Middleware Loop Prevention:** Enforce precise path condition checking in `middleware.ts` to guarantee that unauthenticated redirect rules never loop indefinitely between `/` and `/login`.
* **RBAC 403 Forbidden Interceptor:** Implement an axial request hook on the frontend to gracefully handle an HTTP `403 Forbidden` status. When a standard Project Member triggers an illegal field alteration, catch the error code, cancel state drift, and trigger an immediate high-contrast warning banner outlining the read-only operational constraint.
* **Graceful Extraction Rollbacks:** If the backend aborts a task generation process due to vector failures, the system must bubble up a descriptive validation error payload to the frontend without breaking the core dashboard runtime layout.

### 6. Manual Verification Check Execution

* **Edge Middleware Interception Test:** Clear browser cookies and navigate directly to `http://localhost:3000/dashboard`. Verify that the page blocks access instantly and smoothly changes the URL location pointer back to `/login`.
* **Root Pathway Traversal Test:** Navigate directly to `http://localhost:3000/`. Verify that the placeholder "smat initialized" code message does not render, and the system forwards the request cleanly depending on cookie auth tokens.
* **WebSocket Real-Time Feed Check:** Authenticate and initiate a live workshop recording session. Open the browser Network Inspector tab, locate the active `ws://` lane, and ensure that textual transcript segments dynamically update local screen array states as they pass through the channel.
* **RBAC Scope Block Verification:** Authenticate under a standard Project Member user account profile. Attempt to modify field details on a Kanban strategy card. Verify that a `403 Forbidden` error is returned over the network and the data changes do not persist.
* **Duplicate Similarity Portal Verification:** Trigger a meeting event containing tasks matching an existing task title where the calculated cosine distance drops below the `0.15` boundary limit. Ensure that the system automatically routes the colliding string data items directly into the Split-Screen Resolution Portal layout.
* **Non-Destructive Versioning Path Verification:** Re-submit a proof-of-work payload asset on a rejected checkpoint task. Review the Supabase object management container and verify that the target resource was successfully written to a new file location matching `projects/{project_id}/tasks/{task_id}/sub_v{submission_attempt}_{filename}` without modifying previous versions.

---

## Dependencies

* **Frontend UI Package:** `js-cookie` (v3.0.5) & `@types/js-cookie` (v3.0.6) – For client-side cookie evaluation and validation routing checks.
* **State & Icons Wrapper:** `lucide-react` (v0.300.0) – To render the directional indicators, warning shields, and avatar array meta layers.
* **Backend Communication Hub:** `channels` (v4.0.0) & `channels-redis` (v4.1.1) – For managing the WebSocket streaming layer in Django.

---

## Verification Checklist

### Next.js Client Edge Layer

* [ ] Temporary "smat initialized" startup markup code block is completely wiped out from `/src/app/page.tsx`.
* [ ] Next.js edge runtime gateway file `middleware.ts` extracts cookie objects successfully and redirects unauthenticated users to `/login`.
* [ ] The dashboard environment loads seamlessly on localhost for verified users.

### Real-Time Pipeline Coordination

* [ ] Full WebSocket communication pipeline wires up successfully to `ws://localhost:8000/ws/meetings/...`.
* [ ] Transcript logs output speaker tokens and textual strings inside the console log display without dropouts.
* [ ] Connection failures trigger reconnect routines using exponential backoff without crashing the application state.

### Multi-Tenant Permission & Data Integrity Checks

* [ ] Modifying protected task components while signed in as a standard Project Member returns an explicit `403 Forbidden` status code.
* [ ] Redundant tasks with a semantic cosine similarity distance under `0.15` are stopped and forwarded to the Split-Screen Resolution Portal.
* [ ] Evidence asset re-submissions increment the relational database tracking records and store artifacts using the `sub_v{submission_attempt}_{filename}` path pattern.
* [ ] Relational lineage constraints prevent tasks from drifting without high-dimensional vector coordinates or structural context connections.