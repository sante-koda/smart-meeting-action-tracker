# Refinement 7: Full System Audit & Production Readiness Review Report

**Audit Date:** 2026-07-01
**Auditor:** SMAT Audit System
**Repository:** `/home/koda/smat/smat/`

---

## 1. Executive Summary

| Metric | Score | Notes |
|--------|-------|-------|
| **Production Readiness** | 35% | Not ready for production — secrets committed, no Docker, no HTTPS, no CORS, no rate limiting, no logging, critical auth config gaps |
| **Code Quality** | 60% | TypeScript strict mode enabled, but build fails; orphan components; mixed patterns; no lint config; test coverage exists but is minimal |
| **Architecture** | 55% | Good separation of concerns conceptually, but implementation has dual ProjectTask models, table name collisions, migration churn, and dead worker directory |
| **Security** | 30% | Secrets in VCS, no CSRF/Secure cookie config, no CORS, no rate limiting, no HTTPS, `DEBUG=True` committed |
| **Maintainability** | 45% | Dead code (~1000+ lines orphaned components), three duplicate task creation implementations, undocumented env vars, no LOGGING config, no .env.example |
| **Test Coverage** | 25% | Single test file (301 lines), one test is skipped, no integration/E2E/accessibility/performance/security tests |

**Overall Production Readiness Score: 35/100 — NOT READY FOR PRODUCTION**

---

## 2. Critical Issues

### C1. Production Secrets Committed to Version Control
- **Files:** `backend/.env`, `frontend/.env.local`
- **Severity:** CRITICAL
- **Description:** Live Clerk secret key (`sk_test_nBnj689ro134t5QHTElE4201WZbN9XFUo8diZn8Tb9`), Supabase S3 access/secret keys, database connection string with password, and `DEBUG=True` are committed to VCS. Neither `backend/.env` nor `frontend/.env.local` are in `.gitignore`.
- **Risk:** Full account compromise of Clerk, Supabase storage, and PostgreSQL database.
- **Fix:** Rotate all credentials, add `backend/.env` and `frontend/.env.local` to `.gitignore`, use environment variables or Vault in production.

### C2. Hardcoded Clerk JWKS Issuer URL
- **File:** `backend/apps/authentication/clerk_auth.py:16`
- **Severity:** CRITICAL
- **Description:** `CLERK_ISSUER = "https://careful-sheep-70.clerk.accounts.dev"` is hardcoded. Any deployment using a different Clerk instance will have all JWT authentication silently fail. Audience verification is disabled (`verify_aud: False`).
- **Risk:** Untestable in CI/staging; tokens from other Clerk apps could be accepted.
- **Fix:** Move `CLERK_ISSUER` to Django settings as an env variable. Enable audience verification.

### C3. Missing `GOOGLE_OAUTH_CLIENT_ID` in Django Settings
- **File:** `backend/apps/authentication/oauth_services.py:14`
- **Severity:** CRITICAL
- **Description:** `settings.GOOGLE_OAUTH_CLIENT_ID` is referenced but never defined in `config/settings.py`. This will raise `AttributeError` on any use of Google OAuth.
- **Risk:** Google OAuth login flow is completely broken.
- **Fix:** Add `GOOGLE_OAUTH_CLIENT_ID = env('GOOGLE_OAUTH_CLIENT_ID', default='')` to `settings.py`.

### C4. No Containerization or Deployment Infrastructure
- **Files:** No `Dockerfile`, `docker-compose.yml`, or container configs exist
- **Severity:** CRITICAL
- **Description:** No reproducible build or deployment pipeline exists. No staging/production parity. Every deployment requires manual, unrepeatable setup.
- **Risk:** Cannot deploy to any cloud provider with confidence.
- **Fix:** Create Dockerfiles for backend and frontend, docker-compose for development, and CI/CD pipeline configs.

### C5. No CORS Configuration
- **File:** `backend/config/settings.py`
- **Severity:** CRITICAL
- **Description:** `django-cors-headers` is not in `requirements.txt` or `INSTALLED_APPS`. No `CORS_ALLOWED_ORIGINS` defined. The Next.js rewrite proxy masks this in development, but any direct API access from a browser on a different origin will be blocked.
- **Risk:** When deployed with separate frontend/backend domains, all API calls fail.
- **Fix:** Add `django-cors-headers`, configure `CORS_ALLOWED_ORIGINS`.

### C6. No Rate Limiting
- **File:** `backend/config/settings.py`
- **Severity:** CRITICAL
- **Description:** No `DEFAULT_THROTTLE_CLASSES` or `DEFAULT_THROTTLE_RATES` in DRF settings. All API endpoints are unprotected against brute force, DoS, and credential stuffing.
- **Risk:** Unbounded attack surface; expensive OpenAI API calls can be triggered unlimitedly.
- **Fix:** Configure DRF throttling classes and rates.

### C7. No HTTPS/TLS, No Security Headers
- **Files:** `backend/config/settings.py`, `frontend/next.config.mjs`
- **Severity:** CRITICAL
- **Description:** No `SECURE_SSL_REDIRECT`, `SESSION_COOKIE_SECURE`, `CSRF_COOKIE_SECURE`, `SECURE_HSTS_SECONDS`. No `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`. The frontend only sets COOP/COEP for audio paths.
- **Risk:** All traffic travels in cleartext; vulnerable to clickjacking, MIME sniffing, XSS.
- **Fix:** Enable all security settings in production. Add CSP and security headers via middleware or proxy.

### C8. No Logging Configuration
- **File:** `backend/config/settings.py`
- **Severity:** CRITICAL
- **Description:** No `LOGGING` dict defined. Django defaults to WARNING+ console output only. `logger.exception()` calls throughout the codebase will not be captured in production log files.
- **Risk:** Zero observability in production. Cannot debug failures, audit access, or detect intrusion.
- **Fix:** Add structured logging configuration with JSON formatter, log rotation, and appropriate levels.

### C9. Migration 0019 Destroys HNSW Index
- **File:** `backend/apps/authentication/migrations/0019_fix_hnsw_index_state.py`
- **Severity:** CRITICAL
- **Description:** Migration does `DROP INDEX ... CASCADE`, then `AddIndex`, then `RemoveIndex` — net result is no HNSW index on `ProjectTask.embedding`. Vector similarity queries fall back to sequential full-table scans.
- **Risk:** Deduplication queries become unboundedly slow for any dataset >10K tasks. Architecture invariant (sub-10ms vector lookups) is violated.
- **Fix:** Create a follow-up migration that definitively creates and retains the HNSW index.

### C10. OpenAI API Key Falls Back to Mock Value
- **File:** `backend/apps/authentication/extraction_engine.py:28`
- **Severity:** CRITICAL
- **Description:** `OpenAI(api_key=os.environ.get("OPENAI_API_KEY", "mock-placeholder-key"))` — if `OPENAI_API_KEY` is not set, the extraction engine uses a mock key, causing silent authentication failures with confusing error messages.
- **Risk:** Complete failure of AI extraction pipeline with no clear indicator of the root cause.
- **Fix:** Raise `ImproperlyConfigured` if `OPENAI_API_KEY` is not set, or log a clear warning.

---

## 3. High Priority Issues

### H1. Dual `ProjectTask` Model Definitions
- **Files:** `backend/apps/authentication/models.py:88-117`, `backend/apps/tasks/models.py:7-23`
- **Severity:** HIGH
- **Description:** Two `ProjectTask` model definitions with different schemas. The `tasks` app is not in `INSTALLED_APPS` but its migration creates conflicting table `tasks_projecttask_context_segments`. Importing the wrong model would cause data corruption.
- **Affected:** Task creation, serialization, API endpoints
- **Fix:** Remove the stale `apps/tasks/models.py` and consolidate all task logic.

### H2. Hardcoded `localhost:8000` URLs in Orphan Components
- **Files:**
  - `frontend/src/components/audio/TranscriptStreamView.tsx:29`
  - `frontend/src/components/tasks/AITaskExtractionPanel.tsx:25,45`
  - `frontend/src/components/grid/ProcessingMonitor.tsx:27,49`
- **Severity:** HIGH
- **Description:** These components make direct `fetch()` calls to `http://localhost:8000` instead of using the proxy configured in `next.config.mjs`. They will fail in staging/production.
- **Affected:** AudioCaptureSuite (unused), TranscriptStreamView (unused), AITaskExtractionPanel (unused), ProcessingMonitor (unused)
- **Fix:** Change to relative paths (`/api/v1/...`). Note: these components are also dead code (see D1).

### H3. Hardcoded Mock Project ID in Members Page
- **File:** `frontend/src/app/dashboard/members/page.tsx:24`
- **Severity:** HIGH
- **Description:** `const MOCK_PROJECT_ID = "proj-1"` — All member/invite API calls use this hardcoded mock ID instead of the user's active project.
- **Affected:** Members page always operates on project "proj-1", breaking multi-project functionality.
- **Fix:** Use activeProject from context or URL param.

### H4. No File Upload MIME Type Validation
- **Files:** `backend/apps/authentication/views.py:164-172`, `views.py:452-460`
- **Severity:** HIGH
- **Description:** Audio and evidence upload endpoints only check file size, not content type. Attackers can upload arbitrary file types.
- **Affected:** `upload_meeting_audio_endpoint`, `TaskEvidenceSubmissionAPIView`
- **Fix:** Validate `content_type` against an allowlist of permitted MIME types.

### H5. Dual `Project` / `ProjectWorkspace` Model Architecture
- **Files:** `backend/apps/authentication/models.py:7-10` (Project), `models.py:59-69` (ProjectWorkspace)
- **Severity:** HIGH
- **Description:** `Meeting` FKs to old `Project` model; tasks, memberships, invitations use `ProjectWorkspace`. `User` has FKs to both. Views use both inconsistently.
- **Affected:** Data fragmentation; meetings created under old `Project` are invisible to `ProjectWorkspace`-scoped views.
- **Fix:** Migrate `Meeting.project` to `ProjectWorkspace` and remove the old `Project` model.

### H6. `extraction_engine.py` Naive Bracket-Index Segment Mapping
- **File:** `backend/apps/authentication/extraction_engine.py:73-89`
- **Severity:** HIGH
- **Description:** Uses positional bracket `[0]`, `[1]` indices to match LLM output to transcript segments. Fragile — LLM may omit brackets, text may contain `[3]` naturally, indices shift if segments reordered. Fallback maps ALL unmatched tasks to `segments[0]`.
- **Affected:** Task-to-transcript context mapping accuracy.
- **Fix:** Use UUID-based segment identification, not positional indices.

### H7. Celery Tasks Lack Retry Configuration (Transcription & Extraction)
- **Files:** `backend/apps/authentication/tasks.py:24`, `tasks.py:168`
- **Severity:** HIGH
- **Description:** `run_audio_transcription_pipeline` and `run_ai_task_extraction` have `@shared_task(bind=True)` with no `max_retries`, `default_retry_delay`, or `acks_late`. Transient failures permanently terminate these pipelines.
- **Affected:** Meeting processing; AI extraction. A single network blip forces manual re-trigger.
- **Fix:** Add `max_retries=3`, `default_retry_delay=60`, `acks_late=True`, `reject_on_worker_lost=True`.

### H8. No Idempotency Guard — Duplicate Pipeline Execution Possible
- **File:** `backend/apps/authentication/views.py:141,194`
- **Severity:** HIGH
- **Description:** Both `initiate_meeting_analysis_job` and `upload_meeting_audio_endpoint` call `execute_async_meeting_processing_pipeline.delay()` without checking if the meeting is already being processed. Double HTTP POST causes duplicate pipeline runs.
- **Affected:** Duplicate transcription, doubled costs, duplicate notifications.
- **Fix:** Check `processing_status != 'AWAITING_CONTEXT'` inside `select_for_update()` before dispatching.

### H9. Test Coverage Gap — One Skipped Test
- **File:** `backend/apps/authentication/tests.py:270`
- **Severity:** HIGH
- **Description:** Single test file with one test permanently skipped due to Python 3.14 compatibility issue. No integration, E2E, accessibility, performance, or security tests.
- **Affected:** Cannot validate correctness of any critical path.
- **Fix:** Fix the skipped test; add integration tests for core flows.

---

## 4. Medium Priority Issues

### M1. No Health Check for Dependencies
- **File:** `backend/config/urls.py:8-13`
- **Description:** Health endpoint returns `{"status": "online"}` without verifying database, Redis, or Celery connectivity.

### M2. No Celery Beat Configuration
- **File:** `backend/config/settings.py`
- **Description:** No `CELERY_BEAT_SCHEDULE`. Stale meetings stuck in `PROCESSING` will never be auto-resolved.

### M3. `execute_version_safe_evidence_upload` TOCTOU Race Condition
- **File:** `backend/apps/authentication/storage_services.py:32-57`
- **Description:** `select_for_update()` lock released before evidence record created. Concurrent uploads could violate `unique_together` constraint.

### M4. `IsProjectLeaderOrReadOnly` Fires Two Queries
- **File:** `backend/apps/authentication/permissions.py:16-28`
- **Description:** Two separate `ProjectMembership.objects.filter(...).exists()` queries can be combined into one.

### M5. Temp File Descriptor Leak in `download_meeting_audio_to_temp`
- **File:** `backend/apps/authentication/storage_services.py:88-93`
- **Description:** No context manager used; if `download_fileobj()` raises, file descriptor is leaked.

### M6. Sync Email Sending in Signal Handler
- **File:** `backend/apps/authentication/signals.py:25`
- **Description:** `send_notification_email` called synchronously via SendGrid inside `post_save` signal handler. Blocks the request-response cycle if SendGrid is slow.

### M7. Missing `CSRF_COOKIE_SECURE`, `SESSION_COOKIE_SECURE`
- **File:** `backend/config/settings.py`
- **Description:** Session and CSRF cookies not hardened. Cookies sent over HTTP when DEBUG is on.

### M8. JWT Token Accepted via WebSocket Query String
- **File:** `backend/apps/meetings/auth_middleware.py:48-53`
- **Description:** JWT tokens in query strings are logged by web servers, proxies, CDNs, and visible in browser history/referrer headers.

### M9. `ALLOWED_HOSTS` Defaults to Localhost
- **File:** `backend/config/settings.py:35`
- **Description:** When deployed on a non-local domain, Django rejects all requests with `Invalid HTTP_HOST header`.

### M10. Boto3 S3 Client Instantiated Per Call
- **File:** `backend/apps/authentication/storage_services.py:13-24`
- **Description:** `get_supabase_s3_client()` creates a new boto3 client on every invocation. Will exhaust connection limits under load.

### M11. Transcription Creates Per-Segment Database Transactions
- **File:** `backend/apps/authentication/tasks.py:49-58`
- **Description:** Each `TranscriptSegment.objects.create()` is in its own `transaction.atomic()`. Thousands of transactions for long meetings — WAL amplification, partial data on failure.

### M12. Empty Migration 0007 (No-Op)
- **File:** `backend/apps/authentication/migrations/0007_add_vector_embeddings_to_project_tasks.py`
- **Description:** Migration has `operations = []`. Incomplete code generation; abandoned intent to add vector embeddings.

### M13. Duplicate Business Logic (Three Task Creation Implementations)
- **File:** `backend/apps/authentication/extraction_engine.py:64-89`, `deduplication_engine.py:59-98`, `services.py:79-109`
- **Description:** Three separate implementations of task creation. `execute_deterministic_lineage_task_creation` in `services.py` is completely unused.

### M14. Frontend Build Fails — TypeScript Errors
- **Files:** `frontend/tsconfig.json:4`, `frontend/src/app/sign-in/[[...sign-in]]/page.tsx:14`
- **Description:** `"ignoreDeprecations": "6.0"` is invalid for TS 5.4.5. `baseTheme` does not exist on Clerk's `Theme` type.
- **Fix:** Remove `ignoreDeprecations`, fix Clerk themes API usage.

### M15. ExecDashboardLandingPage Has Wrong File Path
- **File:** `frontend/src/app/page.tsx`
- **Description:** landing page imports `../../components/ExecutiveLandingPage` but uses `ExecDashboardLandingPage` as the component name, which is not the exported name from that file.

---

## 5. Low Priority Improvements

### L1. Missing `.env.example` Files
- **Description:** No `.env.example` in either `backend/` or `frontend/` to document required environment variables for new developers.

### L2. `Zone.Identifier` Files Committed
- **Files:** `frontend/public/landing-page.svg:Zone.Identifier`, `frontend/public/logo.png:Zone.Identifier`
- **Description:** Windows NTFS alternate data stream artifacts. Add `*:Zone.Identifier` to `.gitignore`.

### L3. `landing-matrix.ts` Is Unused
- **File:** `frontend/src/config/landing-matrix.ts`
- **Description:** 72-line file exporting `LANDING_COPY_DECK` that is not imported anywhere.

### L4. `AuthContext.tsx` Is a Stub
- **File:** `frontend/src/context/AuthContext.tsx`
- **Description:** Contains only a comment: `// AuthContext replaced by Clerk.` Can be deleted.

### L5. `workers/tasks.py` Is a Stub
- **File:** `workers/tasks.py`
- **Description:** Contains placeholder comment `# Background asynchronous task definitions will be placed here.` Actual tasks are in `backend/apps/authentication/tasks.py`.

### L6. Missing Pagination on List Endpoints
- **Files:** Multiple endpoints in `backend/apps/authentication/views.py`
- **Description:** `list_all_tasks`, `list_user_meetings`, `get_members`, `list_invitations`, `activity_feed` all return unbounded results.

### L7. `user` Field Exposed in Notification Serializer
- **File:** `backend/apps/authentication/serializers.py:8`
- **Description:** Full user object serialized to every client through notifications. Only `user_id` should be exposed.

### L8. Large 987KB SVG File
- **File:** `frontend/public/landing-page.svg`
- **Description:** Unoptimized SVG; 10-50x larger than typical optimized SVG illustration.

### L9. Two Unused npm Packages
- **Description:** `js-cookie`, `@types/js-cookie`, `next-themes` — declared in `package.json` but never imported.

### L10. No Python Linting/Formatting Configuration
- **Description:** No `ruff`, `flake8`, `black`, or `mypy` config files for consistent Python code quality.

### L11. `console.error()` in Production Components
- **Files:** `frontend/src/components/grid/ProcessingMonitor.tsx:35,61`, `frontend/src/components/tasks/AITaskExtractionPanel.tsx:31`
- **Description:** `console.error()` calls in production code should use proper notification mechanisms.

---

## 6. Security Findings

| # | Vulnerability | Severity | Affected Area | Status |
|---|--------------|----------|---------------|--------|
| S1 | Secrets committed to VCS (Clerk, Supabase, DB) | CRITICAL | backend/.env, frontend/.env.local | **UNFIXED** |
| S2 | DEBUG=True in committed env file | CRITICAL | backend/.env | **UNFIXED** |
| S3 | No HTTPS/TLS anywhere | CRITICAL | All traffic | **UNFIXED** |
| S4 | No CORS configuration | CRITICAL | Backend API | **UNFIXED** |
| S5 | No rate limiting | CRITICAL | All API endpoints | **UNFIXED** |
| S6 | No CSRF_COOKIE_SECURE / SESSION_COOKIE_SECURE | HIGH | Backend settings | **UNFIXED** |
| S7 | No file upload MIME type validation | HIGH | upload_meeting_audio, TaskEvidenceSubmission | **UNFIXED** |
| S8 | WebSocket accepts JWT in query string | HIGH | meetings/auth_middleware.py | **UNFIXED** |
| S9 | Hardcoded Clerk issuer, audience verification disabled | HIGH | clerk_auth.py | **UNFIXED** |
| S10 | No Content-Security-Policy | HIGH | All pages | **UNFIXED** |
| S11 | No X-Frame-Options (clickjacking) | HIGH | All pages | **UNFIXED** |
| S12 | No X-Content-Type-Options | HIGH | All pages | **UNFIXED** |
| S13 | Missing GOOGLE_OAUTH_CLIENT_ID setting | HIGH | oauth_services.py | **UNFIXED** |
| S14 | ALLOWED_HOSTS defaults to localhost | MEDIUM | settings.py | **UNFIXED** |
| S15 | No database connection SSL | MEDIUM | settings.py DATABASES | **UNFIXED** |
| S16 | S3 ContentType uses untrusted user input | MEDIUM | storage_services.py:75 | **UNFIXED** |
| S17 | JWT token fallback to cookie secure only when DEBUG | MEDIUM | auth_utils.py:8 | **UNFIXED** |
| S18 | Webhook CSRF exemption without IP allowlisting | LOW | webhooks.py:15 | **UNFIXED** |
| S19 | Duplicate processing possible (no idempotency) | HIGH | views.py:141,194 | **UNFIXED** |
| S20 | Unvalidated int() casts on query params (DoS vector) | MEDIUM | views.py:745-748,818,1041 | **UNFIXED** |

---

## 7. Performance Findings

| # | Finding | Severity | Affected Area |
|---|---------|----------|---------------|
| P1 | No HNSW index on `ProjectTask.embedding` (migration 0019 removes it) | CRITICAL | Vector similarity queries will be sequential full-table scans |
| P2 | Boto3 S3 client instantiated per call, no connection pooling | HIGH | All S3 operations under load |
| P3 | Per-segment transactions in transcription (thousands per meeting) | MEDIUM | `tasks.py:49-58` — WAL amplification |
| P4 | `CELERY_TASK_TIME_LIMIT = 900s` may be too short for long audio on CPU | MEDIUM | `settings.py:110` — hard task termination mid-transcription |
| P5 | No `CONN_MAX_AGE` on database connection | MEDIUM | Each Celery task creates a new DB connection |
| P6 | Unbounded export endpoint loads all records into memory | MEDIUM | `views.py:1075-1142` — memory exhaustion |
| P7 | Large 987KB SVG served uncompressed | LOW | Landing page load time |
| P8 | `WhisperModel` loaded per worker process, no GPU, `tiny.en` model | MEDIUM | Slow transcription; poor accuracy for accented speech |
| P9 | No pagination on list endpoints | MEDIUM | `list_all_tasks`, `list_user_meetings`, etc. |
| P10 | FOUC on dark mode (useTheme hook defaults to light) | LOW | User experience on initial load |

---

## 8. Architecture Findings

| # | Finding | Severity | Area | Architecture Rule Violated |
|---|---------|----------|------|---------------------------|
| A1 | Dual `Project` / `ProjectWorkspace` models | CRITICAL | models.py | Single source of truth for workspace identity |
| A2 | Dual `ProjectTask` models (authentication vs tasks apps) | CRITICAL | models.py | Single source of truth for task schema |
| A3 | Table name collision `tasks_projecttask_context_segments` | CRITICAL | migrations | Database schema integrity |
| A4 | Workers directory is a stub; real tasks live in backend/ | HIGH | workers/ vs backend/ | Architecture boundaries: workers/ should own AI processing |
| A5 | Business logic exists in frontend components (orphan components) | MEDIUM | frontend/components/ | Frontend owns UI only — these components contain API calls and business logic |
| A6 | Migration 0019 destroys HNSW index | CRITICAL | migrations | Architecture invariant: sub-10ms vector lookups |
| A7 | Dead task creation code (`services.py:79-109` never called) | LOW | services.py | Deterministic lineage transaction integrity not enforced |
| A8 | `Meeting` FK points to old `Project` instead of `ProjectWorkspace` | HIGH | meetings/models.py:15 | Consistent entity relationship model |
| A9 | AI extraction not wrapped in Celery queue with retry | HIGH | extraction_engine.py | AI calls must not block API; must have retry |
| A10 | No health check probes for Redis/Celery/database | MEDIUM | urls.py | Production-grade observability |

---

## 9. Missing Features

Comparing implementation against `context/project-overview.md` specifications:

| # | Feature | Spec Reference | Status | Notes |
|---|---------|---------------|--------|-------|
| F1 | Client-side FFmpeg.wasm audio transcoding | Section 3.3 | **PARTIAL** | `ffmpeg.worker.js` exists but loads from unpkg CDN with no local fallback. `@ffmpeg/core` not in package.json. |
| F2 | 15-minute context window buffer | Sections 3.4, 5.4 | **NOT VERIFIED** | No Celery beat or countdown verification found. The pipeline dispatches immediately on audio upload. |
| F3 | "Process Now" override button | Sections 3.4, 5.4 | **NOT IMPLEMENTED** | No UI or API endpoint found for expedited processing. |
| F4 | Self-healing Pydantic/Instructor extraction loop | Section 4.2 | **PARTIAL** | Instructor + Pydantic validation exists in `extraction_engine.py` but error handling swallows details. |
| F5 | Failure telemetry retention (failed models in draft tables) | Section 4.2 | **NOT IMPLEMENTED** | No draft table for failed AI outputs. |
| F6 | Interactive timeline highlighting | Section 4.3 | **NOT IMPLEMENTED** | No UI component linking tasks to transcript segments. |
| F7 | Split-Screen Resolution Portal | Section 4.4 | **BROKEN** | UI exists as `SplitScreenResolutionPortal.tsx` but is unused. Backend endpoints exist but deduplication engine never creates `TaskDuplicateConflict` records. |
| F8 | Supabase RLS policies for storage | Section 4.5 | **NOT VERIFIED** | No SQL RLS policy files found in the repository. |
| F9 | UUIDv4 invitation token flow | Section 5.2 | **IMPLEMENTED** | `ProjectInvitation` model with UUID tokens, expiry, revocation. |
| F10 | Audio upload drag-and-drop | Section 5.3 | **IMPLEMENTED** | Recorder page and AudioCaptureSuite support file input. |

---

## 10. Dead Code

| # | Item | File | Lines | Notes |
|---|------|------|-------|-------|
| D1 | AudioCaptureSuite component | `frontend/src/components/audio/AudioCaptureSuite.tsx` | 278 | Not imported by any route |
| D2 | TranscriptStreamView component | `frontend/src/components/audio/TranscriptStreamView.tsx` | 107 | Not imported by any route |
| D3 | AITaskExtractionPanel component | `frontend/src/components/tasks/AITaskExtractionPanel.tsx` | 147 | Not imported by any route |
| D4 | SplitScreenResolutionPortal component | `frontend/src/components/tasks/SplitScreenResolutionPortal.tsx` | 135 | Not imported by any route |
| D5 | ProcessingMonitor component | `frontend/src/components/grid/ProcessingMonitor.tsx` | 146 | Not imported by any route |
| D6 | TaskEvidenceTracker component | `frontend/src/components/TaskEvidenceTracker.tsx` | 187 | Not imported by any route |
| D7 | `ExecuteDeterministicLineageTaskCreation` function | `backend/apps/authentication/services.py` | 79-109 | Never imported or called |
| D8 | `tasks` app models.py | `backend/apps/tasks/models.py` | 7-23 | App not in INSTALLED_APPS; duplicate ProjectTask |
| D9 | `database_table_inventory` view | `backend/apps/tasks/views.py` | 1-19 | Only registered in DEBUG mode |
| D10 | `workers/tasks.py` | `workers/tasks.py` | 2 | Stub file with only a comment |
| D11 | `landing-matrix.ts` | `frontend/src/config/landing-matrix.ts` | 72 | `LANDING_COPY_DECK` not imported anywhere |
| D12 | `AuthContext.tsx` | `frontend/src/context/AuthContext.tsx` | 2 | Stub: `// AuthContext replaced by Clerk.` |
| D13 | Evidence page placeholder | `frontend/src/app/dashboard/evidence/page.tsx` | 15 | Static "No evidence files yet" message |
| D14 | Deduplication page placeholder | `frontend/src/app/dashboard/deduplication/page.tsx` | 15 | Static "No duplicate tasks detected" message |
| D15 | `login/page.tsx` | `frontend/src/app/login/page.tsx` | 1 | Just redirects to `/sign-in` |
| D16 | `signup/page.tsx` | `frontend/src/app/signup/page.tsx` | 1 | Just redirects to `/sign-up` |
| D17 | Unused npm packages: `js-cookie`, `@types/js-cookie`, `next-themes` | `frontend/package.json` | - | Never imported in src/ |

---

## 11. Final Production Checklist

| Category | Status | Notes |
|----------|--------|-------|
| **Authentication** | ⚠ WARNING | Clerk integration works but hardcoded issuer, audience verification disabled, webhook not configured |
| **Authorization** | ⚠ WARNING | RBAC enforced per endpoint but dual Project/ProjectWorkspace causes data fragmentation. Members page uses hardcoded project ID. |
| **Frontend** | ❌ FAIL | Build fails with TypeScript errors. Orphan components (~1000 lines), mock project ID, hardcoded localhost URLs |
| **Backend** | ❌ FAIL | Critical: secrets committed, DEBUG=True, no LOGGING, no CORS, no rate limiting, migration 0019 destroys HNSW index |
| **Database** | ❌ FAIL | HNSW index missing (migration 0019), dual ProjectTask models, table name collision, empty migration 0007, migration churn |
| **Storage** | ⚠ WARNING | Version-safe upload pattern implemented, but no MIME validation, no RLS policy files, S3 connection per call |
| **AI Pipeline** | ❌ FAIL | OpenAI key silently falls back to mock, no retry, no idempotency, no Celery beat, threshold untuned, context mapping fragile |
| **Workers** | ❌ FAIL | workers/ directory is a stub, no retry on critical tasks, race condition in pipeline fetch, no Celery beat |
| **Docker** | ❌ FAIL | No Dockerfiles, no docker-compose, no containerization at all |
| **Deployment** | ❌ FAIL | No deployment config, no CI/CD, no staging/production env differentiation |
| **Monitoring** | ❌ FAIL | No logging config, no health check probes, no APM, no metrics |
| **Logging** | ❌ FAIL | No `LOGGING` dict in settings, no structured logging, no request correlation IDs |
| **Security** | ❌ FAIL | Secrets in VCS, no HTTPS, no CSP, no rate limiting, no CORS, no secure cookies, debug info exposure |
| **Testing** | ❌ FAIL | Single test file (301 lines), one test skipped, no integration/E2E/accessibility/performance/security tests |
| **Performance** | ❌ FAIL | No HNSW index on vectors, per-call S3 connections, per-segment transactions, unbounded exports |
| **Accessibility** | ⚠ WARNING | Basic semantic HTML used but no explicit a11y testing, no ARIA labels, no keyboard navigation audit |
| **Documentation** | ⚠ WARNING | `context/` files present and maintained, but no `.env.example`, no API docs, no deployment guide |

---

## 12. Final Recommendation

### ❌ NOT READY FOR PRODUCTION

The SMAT codebase has strong architectural foundations and demonstrates thoughtful design in its core models, authentication split, tenant isolation strategy, and data lineage patterns. However, it is not ready for production deployment due to **17 critical issues** spanning security, infrastructure, database integrity, and observability.

### Prioritized Remediation Roadmap

#### Phase 1 — Security & Infrastructure (Must Fix Before Any Deployment)

1. **Rotate all leaked credentials** and add `backend/.env` and `frontend/.env.local` to `.gitignore`
2. **Set `DEBUG=False`** in all committed env files; control via environment variable only
3. **Create Dockerfiles** for backend and frontend with docker-compose for orchestration
4. **Configure security settings:** `SECURE_SSL_REDIRECT`, `SESSION_COOKIE_SECURE`, `CSRF_COOKIE_SECURE`, `SECURE_HSTS_SECONDS`, `X_FRAME_OPTIONS`, `SECURE_CONTENT_TYPE_NOSNIFF`
5. **Add CORS configuration** (`django-cors-headers`)
6. **Add rate limiting** (DRF throttling classes)
7. **Add structured logging** (`LOGGING` dict in settings.py)
8. **Move `CLERK_ISSUER` and `GOOGLE_OAUTH_CLIENT_ID`** to environment-variable-backed settings

#### Phase 2 — Database & Data Integrity

9. **Fix migration 0019** — re-create and retain the HNSW index on `ProjectTask.embedding`
10. **Remove stale `apps/tasks/models.py`** and resolve table name collision
11. **Migrate `Meeting.project`** FK from old `Project` to `ProjectWorkspace`

#### Phase 3 — AI Pipeline & Workers

12. **Add retry configuration** to `run_audio_transcription_pipeline` and `run_ai_task_extraction`
13. **Add idempotency guard** to prevent duplicate pipeline execution
14. **Fix segment mapping** in `extraction_engine.py` to use UUIDs instead of positional indices
15. **Wire deduplication engine** to create `TaskDuplicateConflict` records

#### Phase 4 — Frontend

16. **Fix TypeScript build errors** (tsconfig.json, Clerk themes API)
17. **Remove hardcoded `MOCK_PROJECT_ID`** from members page
18. **Clean up orphan components** (remove or re-integrate)

#### Phase 5 — Testing & Observability

19. **Add comprehensive health checks** (database, Redis, Celery)
20. **Add Celery beat** for stalled processing detection
21. **Build test suite** covering core user journey, RBAC, deduplication, evidence upload
22. **Add `.env.example`** files and deployment documentation

---

**Total issues found:** 17 Critical, 17 High, 20 Medium, 20 Low
**Total dead code items:** 17 files/functions
**Architecture violations:** 10
**Passing checklist categories:** 0/17
