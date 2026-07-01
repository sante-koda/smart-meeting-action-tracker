# Refinement 1

read `context/AGENTS.md` before starting

Act as an expert Full-Stack QA and DevOps Engineer. Your task is to perform a comprehensive system health check, integration verification, and AI pipeline diagnostic on our application ("smat"). The system consists of a Next.js frontend (managed via npm) and a Django backend (utilizing PostgreSQL, Celery, Redis, and AI/NLP models for meeting tracking).

The project lives in a native Linux/WSL filesystem (~/smat/smat) to ensure optimal file-watching and compilation performance.

Please execute the following verification checklist and provide a detailed diagnostic report:

---

### 1. Backend & Database Verification
- Target Directory: `~/smat/smat/backend`
- Verify that the Django development server is running stably.
- Check the database connection to PostgreSQL. Ensure the application can read and write data successfully.
- Verify that all database migrations are completely up to date (zero pending migrations).
- Check the status of the Celery worker and the Redis message broker to ensure background task queues are active and accessible.

### 2. AI/NLP Pipeline Verification
- Verify that your core AI/NLP features (e.g., Whisper transcription / GPT task extraction) are fully operational.
- Confirm all required external API keys or local model paths are properly loaded from the environment configuration.
- Trigger a mock or test execution of the meeting processing pipeline to confirm the backend successfully interacts with the AI models, processes the response, and saves the extracted tasks to the database.

### 3. Frontend & Compilation Performance Verification
- Target Directory: `~/smat/smat/frontend`
- Verify that the Next.js development server is up and running via npm.
- Analyze the compilation and hot-reloading performance. Ensure that the Next.js compilation layer is utilizing the native Linux filesystem properly and that build/dev rendering times are fast, with no missing manifest errors (e.g., middleware-manifest.json).

### 4. End-to-End Integration & Communication
- Test the communication bridge between the Next.js frontend and the Django backend API.
- Verify that CORS configurations, environment variables, and authentication endpoints (including Google OAuth setups) are properly configured on localhost.
- Confirm that the frontend can successfully fire API requests to the backend and receive valid data payloads.

---

### Expected Deliverables
When finished, provide a markdown report structured as follows:
1. **System Status Table:** A quick checklist showing [PASS/FAIL] for Backend, Database, Migrations, Celery/Redis, AI Pipeline, Frontend, and API Connectivity.
2. **Performance Metrics:** A note on frontend compilation/hot-reload speeds (confirming they are running efficiently).
3. **Error Log (If applicable):** If any feature, environment variable, or connection fails, output the exact error trace and apply the necessary fix immediately.