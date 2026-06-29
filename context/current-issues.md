# current-issues

read `context/AGENTS.md` before starting

keep changes minimal and skip if an issue has already been resolved 

## issue 1
The issue below was found during a code review. Follow the provided context and guidance below and implement a solution

## Issue description
`frontend/postcss.config.mjs` enables the `autoprefixer` plugin, but the project does not declare `autoprefixer` in `package.json` / lockfile. That mismatch can break `next build` when PostCSS tries to load the plugin.

## Issue Context
- `postcss.config.mjs` lists `autoprefixer: {}`.
- `package.json` and the pnpm lockfile’s importer devDependencies do not include `autoprefixer`.

## Fix Focus Areas
- frontend/package.json[5-22]
- frontend/postcss.config.mjs[1-8]
- frontend/pnpm-lock.yaml[9-35]

## Suggested fix
- Add `autoprefixer` to `devDependencies` (and ensure the lockfile is regenerated).
- Alternatively, if not needed, remove `autoprefixer` from `postcss.config.mjs`.

## issue 2
The issue below was found during a code review. Follow the provided context and guidance below and implement a solution

## Issue description
`package.json` includes `"lint": "next lint"`, but the dependency set in `package.json`/lockfile does not include ESLint tooling. This makes `pnpm lint` behavior unreliable across environments.

## Issue Context
The pnpm lockfile importer devDependencies list only type packages, tailwindcss, and typescript.

## Fix Focus Areas
- frontend/package.json[5-22]
- frontend/pnpm-lock.yaml[9-35]

## Suggested fix
- Add `eslint` and `eslint-config-next` to `devDependencies` and regenerate the lockfile.
- If linting is intentionally deferred, remove the `lint` script until dependencies/config are added.

## issue 3
The issue below was found during a code review. Follow the provided context and guidance below and implement a solution

## Issue description
A Windows ZoneTransfer metadata file (`*:Zone.Identifier`) was committed. This is not source content and should be removed.

## Issue Context
The file contains `[ZoneTransfer]` and `ZoneId=3`.

## Fix Focus Areas
- context/specs/00-build-plan.md:Zone.Identifier[1-2]

## Suggested fix
- Delete `context/specs/00-build-plan.md:Zone.Identifier` from the repository.
- Add a `.gitignore` rule to prevent committing `*:Zone.Identifier` artifacts again.

## issue 4 
The issue below was found during a code review. Follow the provided context and guidance below and implement a solution

## Issue description
`ALLOWED_HOSTS` is fixed to localhost/127.0.0.1, which rejects any non-local host header.

## Issue Context
The settings module already uses `django-environ`, so `ALLOWED_HOSTS` can be driven by env vars with a safe local default.

## Fix Focus Areas
- backend/config/settings.py[6-34]

## Suggested fix
- Replace the hardcoded list with an environment-driven value, e.g.:
 - `ALLOWED_HOSTS = env.list('ALLOWED_HOSTS', default=['localhost', '127.0.0.1'])`
- Optionally document the variable in the setup docs.

## issue 5 
The issue below was found during a code review. Follow the provided context and guidance below and implement a solution

## Issue description
The settings module hard-fails on import if `REDIS_URL` (and `DATABASE_URL`) are missing. Because settings import happens for all Django management commands and runtime, this blocks workflows that don’t need Redis/Celery.

## Issue Context
- The required-var loop enforces `DATABASE_URL` and `REDIS_URL`.
- Redis is only used for Celery broker/result backend in this file.

## Fix Focus Areas
- backend/config/settings.py[11-23]
- backend/config/settings.py[82-83]

## Suggested fix
- Gate Redis requirements behind a feature flag (e.g., `CELERY_ENABLED`) or provide a safe default (or allow empty) when running without Celery.
- Consider separating settings (e.g., `settings/base.py` + `settings/dev.py`) so local-only services don’t block all commands.
- Keep `DATABASE_URL` required if the project truly depends on Postgres, but consider a test/dev fallback (e.g., sqlite) if needed.