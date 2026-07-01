# recommendation 4

read `context/AGENTS.md` before starting

You are working in a Django + React codebase that just added an evidence submission feature. Your task is to implement the fixes for the PR review findings and make the feature production-safe.

Scope to address:
- finding 1: frontend upload authenticated URL
- finding 2: invalid boto3 Config
- finding 3: broken download URL format
- finding 4: raw exception leaked
- finding 5: upload inside DB lock
- finding 6: no upload size enforcement

Goals
1. Make evidence uploads work through the authenticated app flow.
2. Fix backend storage client configuration.
3. Make download links valid and environment-aware.
4. Stop leaking raw exception details to API clients.
5. Remove object-storage upload work from the database lock/transaction path.
6. Enforce a maximum upload size consistently on both frontend and backend.

Implementation requirements

Backend
- Fix the boto3 client config in `backend/apps/authentication/storage_services.py`.
  - Use the proper config class import for boto3.
  - Do not pass `boto3.session.Config(...)`.
  - Ensure the S3 client is initialized with a valid signature version config.
- Refactor evidence upload flow so the database lock is only held for the minimal state update.
  - Reserve/increment `latest_submission_attempt` atomically.
  - Release the transaction lock before performing the actual `upload_fileobj` call.
  - If needed, create the `TaskEvidenceAttachment` row after the upload completes.
  - Preserve monotonic attempt numbering.
- Enforce upload size server-side in `TaskEvidenceSubmissionAPIView`.
  - Reject files larger than 25 MB with a clear 4xx response.
  - Validate before any storage writes occur.
- Replace the broad `except Exception as system_fault` path.
  - Log the exception server-side with `logger.exception(...)`.
  - Return a generic 500 message to the client.
  - Do not expose raw exception text.
- Keep authorization checks intact:
  - user must be authenticated
  - user must belong to the project workspace

Frontend
- Update `frontend/src/components/TaskEvidenceTracker.tsx` so the upload request uses the app’s authenticated API flow.
  - Do not hardcode `http://localhost:8000`.
  - Use the same API base / auth mechanism as the rest of the app.
  - Include credentials or bearer auth as required by the app’s existing pattern.
- Fix the evidence download link.
  - Do not hardcode `https://supabase.co/...`.
  - Build the URL from configured storage settings or use a backend-generated signed/download URL endpoint.
  - Ensure the link is actually valid in the deployed environment.
- Enforce the 25 MB limit in the UI before upload.
  - Disable submit or show a validation message when the file is too large.
  - Prevent sending oversized files.
- Keep the current UX behavior: drag/drop, file picker, success/error messaging, and refresh callback.

Testing requirements
Run and add tests for both backend and frontend.

Backend tests
- Add/update tests for the evidence submission endpoint covering:
  1. authenticated user in project can upload successfully
  2. unauthenticated user is rejected
  3. user outside the project is rejected
  4. file larger than 25 MB returns 4xx and never uploads
  5. backend returns a generic 500 message on unexpected exception
  6. attempt counter increments correctly across successive submissions
- Add a test or assertion that the boto3 S3 client is created with the proper config object.
- Add a test that the upload work is not executed while the DB lock is held longer than necessary, if feasible in the existing test setup.

Frontend tests
- Add/update component tests for `TaskEvidenceTracker` covering:
  1. it posts to the correct authenticated endpoint
  2. it blocks oversized files client-side
  3. it renders the download link using the correct URL source
  4. it shows success and error states correctly

Manual verification checklist
- Upload a valid file as an authorized project member.
- Confirm the backend stores the attachment record and increments the attempt number.
- Confirm the download link opens the correct file in the deployed environment.
- Try uploading a file > 25 MB and verify it is rejected client-side and server-side.
- Try as an unauthorized user and verify access is denied.
- Confirm server logs contain the exception stack trace while the API response remains generic.

Implementation notes
- Prefer minimal, targeted changes.
- Preserve existing model fields and API response shape unless the fix requires a small, justified adjustment.
- Keep storage paths stable and deterministic.
- Use the repository’s existing test conventions and factories/fixtures.

Deliver the code changes plus the relevant tests.