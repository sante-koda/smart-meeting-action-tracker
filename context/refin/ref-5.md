# Feature Specification: Audio Upload Ingestion & Asynchronous Transcription Pipeline

### Goal

Implement a high-fidelity file ingestion interface in the Next.js frontend that allows team members to upload pre-recorded meeting audio files, transcodes them client-side into standardized compressed mono MP3 formats using WebAssembly to eliminate server-side processing bottlenecks, and initiates an asynchronous Django-Celery pipeline to populate relational transcript tables and track data lineage.

---

### Design

* **Visual Structure:** A new secondary navigation view card ("Upload Meeting Audio") is integrated directly into the layout panel of the Meeting Recorder workbench (`app/dashboard/recorder/page.tsx`). It features a primary drag-and-drop file target area alongside a manual native file picker selector supporting `.mp3`, `.wav`, `.m4a`, `.wma`, and `.mp4` audio containers.
* **Light Mode ("Professional Trust" System):**
* *Ingestion Workspace Dropzone:* Styled with a `rounded-lg` boundary structure (16px corner radius), utilizing a Surface Container Low background color (`#eff4ff`) with a 1px dashed resting line configured using the Outline variant token (`#737686`).
* *Active Drag State:* The boundary box transitions fluidly to a 2px thick brand bounding outline (`#2563EB`) accompanied by a soft background index shift to Surface Container (`#e5eeff`).
* *Control Interaction:* The final "Process and Upload" execution button maintains a strict geometric height of 52px, an 8px base border radius, and a solid Primary Indigo fill (`#2563EB`) displaying white text weights.
* *Error & Status Banners:* Inline validation alerts appear immediately underneath the file input wrapper in `body-sm` typography using high-contrast Error Red text (`#ba1a1a`).


* **Dark Mode ("Professional Trust" System):**
* *Ingestion Workspace Dropzone:* Leverages Surface Container Low background styling (`#131b2e`) bounded by a subtle 1px slate divider border line (`#334155`) utilizing a disciplined 4px soft corner radius layout rule across all input nodes.
* *Active Drag State:* Disables drop-shadow layers completely, shifting the internal background fill upward in value by 3% to Surface Container (`#171f33`) while drawing a crisp brand blue focus indicator (`#3b82f6`) with an outer glowing frame blur.
* *Control Interaction:* Action buttons are bounded by clean 1px parameters utilizing a solid brand accent fill (`#3b82f6`) that maintains a uniform 4px corner geometry.
* *Error & Status Banners:* Validation messaging presents natively below the targeted field boundary nodes using Dark Mode Error Red (`#ffb4ab`).



---

### Implementation

#### 1. Client-Side Processing & WebAssembly Audio Transcoding

To protect server resources, files are processed locally using WebAssembly before uploading. The frontend layout intercepts file input payloads up to a hard cap of 100MB.

* **Module Ingestion:** `@ffmpeg/ffmpeg` is lazy-loaded only when a user selects or drops a file to keep the core dashboard initial bundle lightweight.
* **WASM Environment Injection:** The application mounts the underlying binary decoders using deterministic paths to avoid CORS cross-origin blocks:
```typescript
await ffmpeg.load({
  coreURL: '/assets/ffmpeg-core.js',
  wasmURL: '/assets/ffmpeg-core.wasm',
});

```


* **Transcoding Execution Parameters:** The raw asset payload is written directly to the virtual file system environment via `ffmpeg.writeFile('input_raw', await fetchFile(file))`. The system executes a single-pass extraction pass targeting mono audio parameters specifically tailored for optimal transcription density:
```bash
ffmpeg -i input_raw -ac 1 -b:a 128k output_mono.mp3

```


The output is read via `ffmpeg.readFile('output_mono.mp3')` and wrapped inside a standard browser `Blob` object (`type: 'audio/mpeg'`).

#### 2. Multi-Tenant Project Context Verification & Intent Declaration

Before pushing any binary stream, the client validates workspace tenancy boundaries against the backend API Gateway layer.

* **Endpoint Configuration:** `POST /api/v1/projects/{project_id}/meetings/upload-intent/`
* **Request Metadata Block:** Sends parameters containing `{ original_filename: string, file_size_bytes: number }`.
* **Backend Validation Guard:** The Django REST Framework (DRF) interceptor checks authorization headers to verify the session holds active participant permissions for that specific `project_id`. It provisions a new `Meeting` model instance tracking index inside the database with an operational state property set to `PENDING_UPLOAD`.
* **Response Payload Structure:** Returns a clean validation response containing a uniquely generated tracking key, `meeting_id`, and a signed multi-tenant storage reference route identifier:
```json
{
  "meeting_id": "8fa21b14-99c1-4b77-832d-209f28d8b13d",
  "destination_path": "projects/4/meetings/8fa21b14-99c1-4b77-832d-209f28d8b13d/uploaded_audio.mp3"
}

```



#### 3. Object Storage Capture & Asynchronous Pipeline Ingestion

Once authorization keys are settled, the compressed mono MP3 asset transitions directly to cloud binary infrastructure.

* **Supabase Storage Ingestion:** The client pushes the transcoded `Blob` data stream directly up to the Supabase bucket space targeting the designated multi-tenant object layout structure: `projects/{project_id}/meetings/{meeting_id}/uploaded_audio.mp3`.
* **Execution Lifecycle Finalization Trigger:** Upon a successful `200 OK` return from the storage server object cluster, the frontend fires a final execution notification to the DRF system:
```http
POST /api/v1/meetings/{meeting_id}/process-upload/

```


* **Database Transaction Lifecycle & Message Broker Routing:** * The backend database transaction pipeline transitions the specific meeting record target parameters to a working state of `PROCESSING`.
* The backend generates an asynchronous task payload packet enclosing the primary `meeting_id` and the cloud path pointer string before pushing the record directly out to the Redis transport queue layer.
* An active Celery worker background node claims the background process task entry block, pulls down the mono MP3 structure, slices audio sections down for chunked translation sequences, maps speaker nodes via diarization engines, and fills out the relational tables (`tasks_projecttask_context_segments`) while executing semantic similarity checks down inside the PostgreSQL `pgvector` index environment.



---

### Dependencies

* `@ffmpeg/ffmpeg` (v0.12.x+) — Facilitates high-performance programmatic browser-native WebAssembly file translation execution loops.
* `@ffmpeg/util` (v0.12.x+) — Safely reads input file streams into raw Uint8Array structures.
* `lucide-react` — Renders explicit status indication nodes including `UploadCloud`, `FileAudio`, `CheckCircle2`, and `AlertTriangle`.

---

### Verification Checklist

* [ ] **WASM Ingestion Thread Isolation:** Dropping a 75MB dual-channel `.wav` meeting file successfully kicks off the client-side conversion worker routines without triggering page freezing issues across the Next.js active user shell layout.
* [ ] **Transcoding Stream Accuracy:** The file system inspector proves that the resulting export from the browser-level WebAssembly converter is structured as a single-channel mono MP3 artifact operating cleanly at a 128kbps bit-rate parameter scale.
* [ ] **Tenant Boundary Validation Enforcements:** Submitting an initial intent file validation payload signature referencing an unauthorized or foreign `project_id` workspace environment is caught by DRF project check middleware layers and blocked with a `403 Forbidden` error.
* [ ] **Storage Structural Namespace Alignment:** Cloud log traces confirm that successful frontend file execution transfers map explicitly to the predefined multi-tenant configuration folder map scheme: `projects/{project_id}/meetings/{meeting_id}/uploaded_audio.mp3`.
* [ ] **Asynchronous Pipeline Integration Integrity:** End-to-end local workstation tests demonstrate that firing the process upload route triggers Redis queue handling, changes database properties to `PROCESSING`, logs records cleanly inside the background Celery tracking loops, and maps the corresponding transcription segments into PostgreSQL within 15 minutes of target file completion.

---

To see a real-world demonstration of managing WebAssembly configurations in web applications and handling binary data conversions inside modern frameworks, check out this guide on [Building Web-Based Media Tools with Next.js](https://www.youtube.com/watch?v=e8Ppm25DKC0). This video provides useful context on managing browser-based virtual filesystems and handling WASM loading sequences cleanly without triggering module bundle exceptions.