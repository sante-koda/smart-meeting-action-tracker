# Code Standards

## General

- **Asynchronous Task Separation:** Decouple all heavy media processing, transcription, and AI extraction tasks from the primary request-response lifecycle. Execute these operations exclusively via asynchronous Celery workers, and manage client-side media modifications using browser WebAssembly threads.
- **Root-Cause Structural Consistency:** Maintain absolute data lineage transparency. Resolve consistency issues or structural anomalies directly at the database schema layer using declarative constraints and foreign keys rather than writing predictive, complex compensation scripts inside the application views.
- **Strict Single-Tenant Isolation:** Never mix workspace multi-tenant execution contexts inside a unified endpoint lifecycle or database transaction. Every database query, caching operation, object storage transaction, and worker loop must isolate tenant parameters based on verified project keys.

## TypeScript

- **Global Strict Type Enforcement:** Strict mode must be enabled globally across the entire frontend ecosystem. Compilation configurations must flag implicit `any` assignments, unmapped type omissions, and loose type casts as build-breaking errors.
- **Domain Modeling with Immutable Interfaces:** Define explicit, concrete TypeScript interfaces or types for all internal entities, including `TranscriptSegment`, `ProjectTask`, and `MeetingPayload`. Avoid ad-hoc inline type definitions or unmapped object arrays.
- **Defensive Boundary Validation:** Validate all unknown external input strings, dynamic URL parameters, and API JSON data packages at the system boundaries using a validation engine (like Zod) before exposing the data structures to downstream UI rendering trees.

## Next.js & Django REST Framework

- **Server-First Layout Architecture:** Default to React Server Components (RSC) across the Next.js App Router for all layout files, tabular data views, and static dashboard structures to maximize performance and minimize client-side bundle size.
- **Isolate Client Components:** Add the `'use client'` directive exclusively to micro-components that explicitly require browser-native Web API interactivity, such as the HTML5 `MediaRecorder` wrapper, dynamic audio wave rendering canvases, and the split-screen deduplication portal.
- **Thin Views, Heavy Workers:** Restrict Django REST Framework view classes strictly to initial request parsing, RBAC validation checkpoints, and Celery job dispatch configurations. Keep business endpoints free of computational data workflows, machine learning models, or external API parsing loops.

## Styling

- **Absolute Token Compliance:** Style components using pre-registered Tailwind or global CSS design variables that match the system's editorial visual theme. Use explicit color tokens (such as Light Canvas `#F5F4F0`, Matte Ink Black `#0A0A0A`, and Security Coral `#FF5A36`). Hardcoded hex strings or out-of-spec colors are strictly forbidden.
- **Uniform Border Radius Scale:** Adhere strictly to the defined asymmetric design language by applying large structural rounding constants (between 32px and 40px) exclusively to major dashboard surfaces, landing layout modules, and primary project cards. Keep interactive structural controls, form elements, and text inputs sharp and flat.

## API Routes

- **Immediate Ingress Parsing:** Validate, clean, and parse all incoming payload variables and parameter matrices at the view level using Django Serializers or Pydantic schemas before running any conditional business logic.
- **Upfront Workspace RBAC Validation:** Enforce permission matching prior to data mutation. Terminate any modifying HTTP requests (`PUT`, `PATCH`, `DELETE`) targeting active agile task criteria with a `403 Forbidden` error if the authenticated user's session role resolves to a basic Project Member instead of a Project Leader.
- **Unified JSON Response Geometries:** Return consistent, predictable payload structures for all API exits. Standardize the response contract by embedding clear success tracking arrays, uniform timestamp blocks, and descriptive HTTP error arrays for all exception triggers.

## Data and Storage

- **Structured Metadata Persistence:** Store highly normalized metadata, conversational text segments, speaker timeline array offsets, project roles, and high-dimensional task vector matrices exclusively within the PostgreSQL schema database.
- **Object Storage for Unstructured Binary Payloads:** Offload unstructured media assets, including client-transcoded 64kbps mono MP3 recordings, image attachments, and user deliverables evidence, directly to the Supabase Storage infrastructure layer.
- **Anti-Bloat DB Invariant:** Never store bulky base64 string buffers, raw multi-sentence transcript dumps, or binary attachments within production database tables. Save these assets to object storage and save only the resulting immutable URL tracking strings in the database.

## File Organization

- `frontend/src/app/` — Houses the Next.js routing files, layout architectures, onboarding pages, and core application workspace modules.
- `frontend/src/lib/` — Contains global client-side technical tools, including background browser web workers and `FFmpeg.wasm` media transcoding engines.
- `backend/apps/` — Organizes the isolated Django REST Framework applications into domain blocks, split into `authentication`, `meetings`, and `tasks`.
- `workers/` — Dedicated home for independent Celery task modules, hosting speech-to-text models, structured Pydantic extraction handlers, and `pgvector` semantic comparison functions.