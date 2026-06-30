# recommendation 1

read `context/AGENTS.md` before starting

You are working in a Django + React monorepo. Implement the needed fixes and hardening for the new vector-based task deduplication feature.

## Context:
- Backend adds `deduplication_engine.py`, `ProjectTask.embedding`, `ProjectTask.status`, and new endpoints for task create/resolve.
- Frontend adds `SplitScreenResolutionPortal`.
- The feature uses `sentence-transformers` + `pgvector` cosine similarity.

## Goals:
1. Make the backend safe, robust, and production-ready.
2. Remove environment-specific assumptions.
3. Add validation, auth, and test coverage.
4. Keep the UX behavior intact unless it must change for correctness.

Please review and improve the implementation with focus on these issues:
- Replace any hardcoded backend URLs in the frontend with relative URLs or an environment-based API base URL.
- Do not load the sentence-transformer model at module import time if it can block startup or crash the process; use a safer lazy-loading or cached initialization pattern.
- Make sure the deduplication endpoint is not exposed more broadly than intended; review `AllowAny` usage and protect mutation endpoints appropriately.
- Validate request payloads strictly, especially `title`, `description`, and `assignees`.
- Ensure the task creation + duplicate detection flow is transactionally safe and does not create inconsistent states.
- Review the similarity threshold and make it configurable via settings/env rather than hardcoded.
- Verify model imports and app references are correct and consistent across `models.py`, views, and helper modules.
- Clean up exception handling so errors preserve useful stack traces and do not swallow root causes.
- Ensure the migration is correct for production PostgreSQL/pgvector setups.
- Add or update tests for:
  - creating a task
  - detecting a duplicate task
  - resolving a duplicate hold by force release
  - resolving a duplicate hold by discard
  - permission/authorization behavior
  - invalid input handling

## Implementation expectations:
- Prefer small, focused changes.
- Keep existing API responses stable unless a change is necessary for correctness.
- If you change request/response shapes, update the frontend accordingly.
- Add clear comments only where behavior is non-obvious.
- Run through the code path end-to-end mentally to ensure the frontend and backend still match.

## Deliverables:
- Updated backend code
- Updated frontend code if needed
- Any required migration fixes
- Tests covering the new behavior
- A short summary of what was changed and why