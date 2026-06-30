# Progress Tracker

Update this file whenever the current phase, active feature, or implementation state changes.

## Current Phase

- Unit 9: Vector Distance Deduplication Pipeline (Complete)
- Unit 10: Multi-Tenant Role-Aware Kanban Interface (Complete)
- Unit 12: Version-Safe Evidence Submission Tracker (Complete)
- Unit 13: Full System Integration & End-to-End Workflow Wiring (Complete)
- Rec 4: Evidence submission review fixes (In Progress)
- Rec 5: Post-integration review fixes (In Progress)

## Current Goal

- Implement Rec 5: Fix WebSocket auth always anonymous, JWT middleware override, wrong meetings tenancy filter, refresh cookie path mismatch, unscoped transcript segment linking, render-time timeout side effect.

## Completed

- [x] Unit 1: Monorepo & Workspace Initialization — created monorepo structure (backend/, frontend/, workers/), Django project with health endpoint, Celery config, Next.js app with init page, env configs, dependency manifests, and ImproperlyConfigured validation.
- [x] Unit 2: Landing Page — tailwind.config.ts updated with darkMode, Inter font, smat color tokens
- [x] Unit 2: Landing Page — landing-matrix.ts created with MockStrategyCard interface, LANDING_COPY_DECK, features, and about content
- [x] Unit 2: Landing Page — page.tsx replaced with ExecutiveLandingPage component (icon dark toggle, Sign Up + Get Started buttons, Features section, About section, mobile nav)
- [x] Unit 2: Landing Page — lucide-react installed
- [x] Unit 2: Landing Page — login and signup placeholder pages created
- [x] Unit 3: Database Schema Execution — PostgreSQL database configured, Django models created (Project, User, Meeting, TranscriptSegment, ProjectTask), pgvector extension enabled, all migrations applied, database table inventory endpoint, database admin panel frontend.
- [x] Unit 4: Public Registration & Google OAuth2 Authentication — Google OAuth2 backend (oauth_services.py, views, urls), google_id migration, frontend login page with sign-in/register tabs and Google button, AuthContext, djangorestframework-simplejwt integration, google-auth and requests dependencies.
- [x] Issue 1: Reverted DATABASES to environment-driven via `env.db('DATABASE_URL')`, added DATABASE_URL back to required vars, removed hardcoded credentials.
- [x] Issue 2 (code review): Meeting views now match model schema — `processing_status`/`error_log` exist on model, `project` FK provided on creation.
- [x] Issue 3 (code review): Added `google_id` to User model (CharField, nullable, unique, db_index), deleted conflicting migration 0003.
- [x] Issue 4 (code review): Added `TokenObtainPairView` at `/api/v1/auth/token/`, `TokenRefreshView`, and `invite_register` view at `/api/v1/auth/invite/register/`. Frontend updated to use relative paths via rewrite proxy.
- [x] Issue 5: Frontend Google sign-in — integrate GIS to obtain real credential, remove simulated JWT placeholder.
- [x] Issue 6: Meeting endpoints — change AllowAny to IsAuthenticated, add object-level project authorization.
- [x] Issue 7: Auth state rehydration — initialize session from localStorage on mount.
- [x] Issue 8: GOOGLE_OAUTH_CLIENT_ID — add to required env validation, remove placeholder default.
- [x] Issue 9: Token verification errors — log server-side, return generic client message.
- [x] Issue 10 (code review): next.config.mjs rewrite destination — changed hardcoded localhost to `NEXT_PUBLIC_BACKEND_ORIGIN` env var with localhost fallback.
- [x] Issue 11 (code review): COOP/COEP headers — scoped Next.js headers to `/dashboard/audio/:path*` and Django middleware to `/api/v1/media/` and `/api/v1/grid/` routes.
- [x] Issue 12 (code review): `execute_async_meeting_processing_pipeline` error handler — guarded `Meeting.DoesNotExist` in the FAILURE transition block.
- [x] Issue 13 (code review): Transcript streaming endpoint — added `transcript_stream` view at `/api/v1/transcript/stream/<uuid:meeting_id>/` returning `{processing_status, segments}` with project ownership enforcement.

## In Progress

- [ ] Unit 5: Client-Side Audio Capturing & WebAssembly Transcoding — next.config.mjs headers, audio types, WebAssemblyIsolationMiddleware, diagnostic endpoint, ffmpeg Web Worker, AudioCaptureSuite component, dashboard page mount, @ffmpeg/ffmpeg and @ffmpeg/util dependencies.
- [ ] Unit 6: Local Asynchronous Processing Grid (Redis & Celery) — processing_status/error_log migration on Meeting, Celery config with Redis broker, celery.py app, tasks.py with execute_async_meeting_processing_pipeline, grid dispatch/status API views and routes, ProcessingMonitor frontend component, celery==5.4.0 and redis==5.0.4 deps.
- [ ] Unit 7: Audio Transcription Pipeline (Whisper Integration) — faster-whisper engine integration, TranscriptSegment model in authentication app, migration 0004, run_audio_transcription_pipeline task, fetch_incremental_transcript_stream endpoint, TranscriptStreamView frontend component.
- [x] Unit 13: Schema Adjustment — verified FK constraints on core tables, confirmed submission_attempt tracking integer (latest_submission_attempt default 0, first upload at v1), confirmed pgvector HNSW index configuration.
- [x] Unit 13: JWT Cookie Extractor Middleware — JWTTokenCookieMiddleware in config/middleware.py extracts smat_refresh/smat_access cookies and validates them against DRF simplejwt, registered in settings MIDDLEWARE.
- [x] Unit 13: RBAC Intercepted Fields — added due_date and story_points to intercepted_mutations list in IsProjectLeaderOrReadOnly permission.
- [x] Unit 13: Non-Destructive File Versioning — storage_services.py already uses projects/{project_id}/tasks/{task_id}/sub_v{submission_attempt}_{filename} pattern with auto-incrementing latest_submission_attempt.
- [x] Unit 13: Deterministic Lineage Transaction Gatekeeper — execute_deterministic_lineage_task_creation in services.py wraps task+vector+context segment creation in atomic transaction with full rollback on failure.
- [x] Unit 13: Live Transcript Streaming WebSocket — LiveTranscriptStreamConsumer in meetings/consumers.py at ws://localhost:8000/ws/meetings/<meeting_id>/stream/ with structured JSON payload, AuthMiddlewareStack, registered in ASGI with ProtocolTypeRouter.
- [x] Unit 13: Multi-Tenant Dashboard Endpoint — ProjectDashboardAPIView at /api/v1/projects/<project_id>/dashboard/ validates tenancy, returns Kanban tasks and recent meetings.
- [x] Unit 13: Root Route Refactoring — page.tsx converted to server component, checks smat_refresh cookie, redirects to /dashboard or /login.
- [x] Unit 13: Edge Middleware — middleware.ts created at root source layer, intercepts /dashboard/*, /projects/*, /admin/*, checks smat_refresh cookie, redirects unauthenticated to /login, loop prevention via exact path matching.
- [x] Unit 13: Dashboard Component Wiring — AudioCaptureSuite, TranscriptStreamView, Kanban board, and TaskEvidenceTracker integrated into single unified workspace layout.
- [x] Unit 13: WebSocket Reconnection — useWebSocketReconnection hook with exponential backoff (2s, 4s, 8s, 16s, max 30s), network warning indicator.
- [x] Unit 13: RBAC 403 Forbidden Interceptor — frontend catches 403 responses, cancels state drift, displays high-contrast warning banner.
- [x] Unit 13: Graceful Extraction Rollbacks — error payloads bubble up without breaking dashboard layout.
- [x] Unit 13: Dependencies — installed js-cookie 3.0.5, @types/js-cookie 3.0.6, channels 4.0.0, channels-redis 4.1.0.
- [x] Rec 5: Fix WebSocket auth — replaced AuthMiddlewareStack with custom JWTWebSocketAuthMiddleware that extracts smat_access from cookies/query params; sets scope['user'] for authenticated users; consumer tenant checks preserved.
- [x] Rec 5: Fix middleware ordering — moved JWTTokenCookieMiddleware after AuthenticationMiddleware in the MIDDLEWARE list so it is not overridden.
- [x] Rec 5: Fix meetings tenancy — ProjectDashboardAPIView now scopes meetings via workspace member project IDs instead of request.user.project.
- [x] Rec 5: Fix cookie path — changed set_refresh_cookie path from '/api/' to '/' so the cookie is visible to Next.js middleware on all routes.
- [x] Rec 5: Fix segment linking scope — execute_deterministic_lineage_task_creation now validates transcript segments belong to the same meeting; raises ValueError on mismatch.
- [x] Rec 5: Fix render-time timeout — moved setTimeout from render body into useEffect with proper cleanup in dashboard/page.tsx.
- [x] Unit 8: Structured AI Task Extraction Engine — ProjectTask/ProjectTaskContextSegment models, migration 0005, extraction_engine.py (instructor + Pydantic), trigger/fetch API endpoints, AITaskExtractionPanel frontend component, instructor/pydantic/openai deps.
- [x] Issue 1 (code review): Extraction AI task endpoints — changed AllowAny to IsAuthenticated, added project scoping check (403 on cross-project access).
- [x] Issue 2 (code review): Extraction engine — stop overwriting processing_status, persist errors to error_log.
- [x] Issue 3 (code review): Extraction engine — deduplicate ProjectTaskContextSegment creation.
- [x] Issue 4 (code review): Migration 0005 — add missing dependency on meetings app.
- [x] Issue 5 (code review): Extraction endpoint — queue to Celery, return 202 Accepted.
- [x] Unit 10: Multi-Tenant Role-Aware Kanban Interface — migration 0008, ProjectWorkspace/ProjectMembership models, IsProjectLeaderOrReadOnly permission, KanbanBoardWorkspaceViewSet, kanban routes, KanbanDashboardPage frontend with role-based locked/unlocked states.
- [x] Rec 2: Fix kanban RBAC enforcement — NameError fix (ProjectWorkspace before ProjectTask), cross-project create bypass fix (URL-only project_id), read-scope enforcement (membership required for reads), kanban create meeting_id requirement, PATCH payload key alignment (column→kanban_column), relative API URL.
- [x] Unit 11: Split-Screen Conflict Resolution Portal — TaskDuplicateConflict model, migration 0009, historical_lineage_tags field, services.py conflict resolution logic, ConflictMergeContextAPIView/ConflictOverrideCommitAPIView, endpoint routes, SplitScreenConflictPortal component, dashboard integration, RBAC leader enforcement, transactional double-resolution prevention.
- [x] Rec 3: Fix Unit 11 review findings — portal auth, meeting on override, PermissionDenied NameError, lineage tags save, modal default state, conflict 404 handling.
- [x] Unit 12: Version-Safe Evidence Submission Tracker — migration 0010, TaskEvidenceAttachment model, latest_submission_attempt field, storage_services.py, TaskEvidenceSubmissionAPIView, evidence submission route, TaskEvidenceTracker frontend component, boto3 dependency, Supabase storage settings.


## Open Questions

- Add unresolved product or implementation questions here.

## Architecture Decisions

- Add decisions that affect the system design or data model.

## Session Notes

- Add context needed to resume work in the next session.
