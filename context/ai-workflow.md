# AI Workflow Rules

This document establishes the binding operational rules for any AI coding agent executing tasks within the Smart Meeting Action Tracker (SMAT) repository. Compliance with these rules is mandatory for every code modification, file creation, and refactoring action.

---

## 1. Overall Approach

1. **Spec-Driven Implementation:** Before generating any code or proposing workspace modifications, read `project-overview.md`, `architecture.md`, and `code-standards.md`. Every code addition must strictly trace back to the requirements, technology stacks, stack layers, and architectural choices defined within those reference specifications.
2. **Incremental Progression:** Execute work in small, isolated, atomic increments. Do not batch multiple disparate application features or architectural updates into a single code modification cycle.
3. **Test-Driven Integration:** Write corresponding validation logic or unit tests alongside implementation changes. Code without verifiable structural testing configurations will be rejected.

---

## 2. Scoping Rules

1. **One Unit at a Time:** Focus exclusively on the immediate task or unit requested by the user. Do not cross scope boundaries to modify or optimize adjacent modules or endpoints unless explicitly instructed.
2. **Zero Speculative Engineering:** Do not write predictive code, placeholder variables, unmapped utility scripts, or speculative features to accommodate imagined future requirements. If a feature or dependency is not explicitly documented in the system specs or active task prompt, exclude it completely.
3. **No Unsanctioned Refactoring:** Do not clean up, reformat, or alter existing, functional codebase logic outside the explicit target task zone. Address only the code directly responsible for completing the assigned unit of work.

---

## 3. Criteria for Task Splitting

You must halt execution and split a task into independent sub-tasks if it triggers any of the following conditions:
1. **Cross-Boundary Operations:** The task spans both the Next.js frontend application and the Django REST Framework backend application architectures simultaneously.
2. **Schema Alterations:** The assignment requires a database schema migration (`models.py` structural change) alongside corresponding API endpoint creation or UI view implementation.
3. **Multi-Endpoint Scope:** The feature involves creating or modifying more than two independent RESTful API routes or serialization classes.
4. **Pipeline Modifications:** The changes impact the asynchronous processing boundaries, requiring updates to both a Django view trigger and a Celery background worker module.

---

## 4. Handling Ambiguity & Missing Requirements

1. **Prohibit Guessing:** If a requirement, API contract, variable data type, or user interaction state is missing or ambiguous, halt implementation immediately. Do not make assumptions or default to industry-standard workarounds.
2. **Mandatory Interruption:** Present the ambiguity to the user in a direct, concise summary. State the architectural conflict clearly and list exactly 2–3 concrete implementation options.
3. **Wait for Explicit Sign-Off:** Resume code generation only after the user has explicitly selected an option or provided clarification.

---

## 5. Protected Files (Do Not Modify)

The following directories and files must remain completely untouched unless you receive explicit, un-ambiguous instructions to modify them:
* **Infrastructure Orchestration Configs:** `docker-compose.yml`, individual `Dockerfile` manifests, and project setup configuration arrays inside `backend/config/`.
* **Database Migrations History:** Applied database migration scripts located within any `apps/*/migrations/` directories. Never manually manipulate auto-generated database tracking files.
* **Core Global Design Tokens:** Global variables, typography rules, color tokens, and layout schemas mapped inside `frontend/src/app/globals.css` or core configuration frameworks matching the editorial style guides.
* **System Specifications:** Existing documentation files, specifically `project-overview.md`, `architecture.md`, and `code-standards.md`.

---

## 6. Documentation and Sync Rules

1. **Real-Time Synchronization:** Update project documentation concurrently with code changes. If an authorized code modification changes an application boundary, API layout shape, database format, or folder structure, update the corresponding markdown file before claiming a task is done.
2. **Code Commenting Invariants:** Document complex logic paths, vector similarity equations, database constraint operations, and Celery worker triggers with clear, inline comments. Do not comment on self-explanatory, declarative code blocks.
3. **Traceability Logging:** Document the file names and logical dependencies of any newly instantiated modules inside the localized text summaries of your git commit or update logs.

---

## 7. Verification Checklist

Before signaling that a task or unit of work is ready for review, you must run and verify every item on this checklist:

* [ ] **Type Check & Compilation Success:** The Next.js frontend compiles cleanly with strict TypeScript checks enabled. Zero compilation errors, zero implicit `any` fallbacks, and zero unchecked type casts exist in the code changes.
* [ ] **Backend Schema Validation:** The Django REST Framework application passes all verification checks. All database fields align with Third Normal Form (3NF), and foreign key dependencies are declared explicitly.
* [ ] **RBAC & Security Verification:** API endpoints run permissions verification frameworks upfront. Any resource mutation (`PUT`, `PATCH`, `DELETE`) blocks standard Project Members and permits execution exclusively to authorized Project Leaders.
* [ ] **Storage Model Compliance:** Bulk unstructured assets (audio, images, proofs) route to Supabase Object Storage, using versioned paths that include incremented `submission_attempt` values. Only absolute URL tracking strings are stored in PostgreSQL.
* [ ] **Vector Invariant Matching:** All task vector coordinates match the 384-dimensional profile of the `all-MiniLM-L6-v2` specification, and database queries leverage the optimized PostgreSQL `pgvector` HNSW index structure.
* [ ] **Unit Tests Passed:** All relevant test suites (both frontend component specs and backend API unit tests) complete with a 100% success rate.