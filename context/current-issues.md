# current-issues

read `context/AGENTS.md` before starting

keep changes minimal and skip if an issue has already been resolved 

## issue 1
The issue below was found during a code review. Follow the provided context and guidance below and implement a solution

## Issue description
`DATABASES` is hardcoded (including a plaintext password) and `DATABASE_URL` is no longer required. This is a security leak and breaks deploy-time configuration.

## Issue Context
The project previously used `env.db('DATABASE_URL')`. The change now forces a single local DB configuration and commits credentials.

## Fix Focus Areas
- backend/config/settings.py[16-32]

## Suggested fix
- Revert to an environment-driven configuration (e.g., `DATABASES = {'default': env.db('DATABASE_URL')}`) and add `DATABASE_URL` back to the required env var list.
- Remove the committed password from source control and rotate/replace any password that may have been used elsewhere.
- If you want a local default, use an optional default only in local/dev (e.g., `DEBUG` gated) and keep production strictly env-driven.

## issue 2
The issue below was found during a code review. Follow the provided context and guidance below and implement a solution

## Issue description
The `/api/v1/system/db-status/` endpoint is publicly accessible and returns internal database metadata (table names, extension presence), which is sensitive reconnaissance information.

## Issue Context
The view is explicitly marked `AllowAny` and is wired into the public URLConf.

## Fix Focus Areas
- backend/apps/tasks/views.py[6-30]
- backend/config/urls.py[15-19]

## Suggested fix
- Require strong authorization (e.g., `IsAdminUser` or a custom permission checking `request.user.is_staff`) instead of `AllowAny`.
- Consider removing the endpoint entirely from production (e.g., only register the URL when `DEBUG` is true).
- If kept, return a minimal boolean health status (no table names) and wrap DB calls in try/except to return a controlled 5xx response without leaking details.

## issue 3
The issue below was found during a code review. Follow the provided context and guidance below and implement a solution

## Issue description
The tasks app has a migration that depends on `0001_initial`, but that migration file is not present in the branch, causing Django to error when building the migration graph.

## Issue Context
`0002_enable_pgvector` declares a dependency on a missing migration node.

## Fix Focus Areas
- backend/apps/tasks/migrations/0002_enable_pgvector.py[4-7]

## Suggested fix
- Create `backend/apps/tasks/migrations/0001_initial.py` containing the initial schema for the tasks app (and ensure it is committed).
- Alternatively, if an initial migration exists under a different name, update the dependency in `0002_enable_pgvector` to point to the correct migration.
- Ensure `0002_enable_pgvector` runs after the migration that creates any vector columns (if applicable), so the extension is available when needed.
## issue 4 
The issue below was found during a code review. Follow the provided context and guidance below and implement a solution

## Issue description
The UI hardcodes a backend origin (`http://localhost:8000`), making the page non-portable and likely to fail due to browser CORS restrictions.

## Issue Context
The backend settings do not include common CORS configuration (no `corsheaders` app/middleware), so cross-origin requests from the Next.js frontend will generally fail.

## Fix Focus Areas
- frontend/src/app/admin/database/page.tsx[19-33]
- backend/config/settings.py[46-67]

## Suggested fix
- Replace the absolute URL with either:
 - a relative path (preferred) and a Next.js rewrite/proxy to the backend, or
 - an environment-driven base URL (e.g., `process.env.NEXT_PUBLIC_API_BASE_URL`).
- If you must call the backend directly from the browser across origins, add and configure `django-cors-headers` (installed app + middleware + allowed origins) for the relevant environments.

## issue 5 
