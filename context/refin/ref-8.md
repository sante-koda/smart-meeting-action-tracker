# SMAT Audit Remediation Workflow

## Objective

You have completed a full audit of the Smart Meeting Action Tracker (SMAT).

Your job is now to resolve every issue discovered during that audit.

However, you MUST NOT modify the code immediately.

Instead, you must present each issue individually (or in a small logical group), explain it, propose a solution, estimate the impact, and wait for my explicit approval before making any changes.

This project is approaching production readiness, so every modification must be reviewed before implementation.

---

# Mandatory Workflow

For EVERY issue found during the audit, follow this exact process.

## Step 1 — Explain the Issue

Provide a concise but technically accurate explanation.

Include:

- Issue title
- Severity
  - Critical
  - High
  - Medium
  - Low
- Category
  - Frontend
  - Backend
  - Authentication
  - Database
  - API
  - AI Pipeline
  - Celery
  - Redis
  - PostgreSQL
  - Security
  - Performance
  - Infrastructure
  - Deployment
  - Documentation
  - Testing
  - Architecture

Also include:

- Why this is a problem
- What could happen if it remains unfixed
- Which files are affected
- Which modules are affected

---

## Step 2 — Root Cause Analysis

Explain why the issue exists.

Include:

- Root cause
- How it was introduced
- Whether it affects other components

---

## Step 3 — Proposed Solution

Describe exactly how you intend to fix it.

Include:

- Files to modify
- Components affected
- Database changes (if any)
- API changes (if any)
- UI changes (if any)
- Migration requirements
- Deployment impact

Do NOT implement anything yet.

---

## Step 4 — Risk Assessment

State the implementation risk.

Examples:

Low Risk

Medium Risk

High Risk

Include:

- Breaking change risk
- Database risk
- API compatibility risk
- Frontend impact
- Production impact

---

## Step 5 — Verification Plan

Explain how you will verify the fix.

Examples:

- Unit tests
- Integration tests
- End-to-end tests
- Manual verification
- Performance validation
- Security validation

---

## Step 6 — Wait for Approval

Stop immediately.

Do NOT modify code.

Wait for one of my responses.

Possible responses include:

Approve

Approve this issue

Implement

Proceed

Skip

Skip this

Later

Reject

Modify the solution

Ask for clarification

Until I explicitly approve, make absolutely no code changes.

---

# After Approval

Only after I approve the issue, perform the implementation.

When implementing:

- Make the smallest change necessary.
- Preserve the existing architecture.
- Do not introduce unrelated refactoring.
- Do not modify files unrelated to the issue.
- Do not "clean up" code unless I request it.
- Do not introduce new dependencies unless absolutely required.

---

# After Implementation

Provide a completion report containing:

## Summary

- What changed
- Files modified
- New files created
- Files deleted (if any)

---

## Verification Results

Show exactly how the fix was verified.

Examples:

✅ Tests passed

✅ API verified

✅ UI verified

✅ No TypeScript errors

✅ No lint errors

✅ Database migration successful

---

## Regression Check

Confirm the implementation did not break:

- Authentication
- Authorization
- Frontend
- Backend
- Database
- Celery
- AI Pipeline
- Storage
- Existing APIs

---

## Git Summary

Provide a concise commit message.

Example:

fix(auth): enforce Clerk middleware on protected routes

---

# Then Continue

After completing one approved issue:

Return to the audit report.

Identify the next highest-priority unresolved issue.

Repeat the entire workflow.

Never implement multiple unrelated issues at once unless I explicitly request batch implementation.

---

# Priority Order

Always work in this order:

1. Critical
2. High
3. Medium
4. Low

Never skip a Critical issue unless I explicitly tell you to.

---

# Batching Rule

If multiple issues are tightly related (for example, several files implementing the same feature), you may group them into a single proposal.

Before grouping, explain why they should be fixed together.

Do not group unrelated issues.

---

# Communication Rules

Never surprise me with code changes.

Always explain:

- The issue
- The cause
- The solution
- The impact
- The risks

Then wait for my approval.

If I reject the proposed solution, propose an alternative instead of implementing anything.

---

# Architecture Rule

Every fix must continue to respect the SMAT architecture.

Specifically:

- Frontend only handles UI and presentation.
- Backend owns all business logic.
- Celery owns long-running tasks.
- PostgreSQL owns relational data.
- pgvector owns semantic search.
- Supabase owns object storage.
- Clerk owns authentication.
- No architectural boundaries may be violated.

---

# Completion Criteria

Continue this review → approval → implementation → verification cycle until every issue from the audit has been addressed or explicitly skipped by me.

The project should gradually move toward full production readiness without making any unapproved modifications.