# Progress Tracker

Update this file whenever the current phase, active feature, or implementation state changes.

## Current Phase

- Code Review Fixes (In Progress)

## Current Goal

- Resolve security and portability issues identified during code review: hardcoded database credentials, public internal endpoint, missing migration, and hardcoded frontend origin.

## Completed

- [x] Unit 1: Monorepo & Workspace Initialization — created monorepo structure (backend/, frontend/, workers/), Django project with health endpoint, Celery config, Next.js app with init page, env configs, dependency manifests, and ImproperlyConfigured validation.
- [x] Unit 2: Landing Page — tailwind.config.ts updated with darkMode, Inter font, smat color tokens
- [x] Unit 2: Landing Page — landing-matrix.ts created with MockStrategyCard interface, LANDING_COPY_DECK, features, and about content
- [x] Unit 2: Landing Page — page.tsx replaced with ExecutiveLandingPage component (icon dark toggle, Sign Up + Get Started buttons, Features section, About section, mobile nav)
- [x] Unit 2: Landing Page — lucide-react installed
- [x] Unit 2: Landing Page — login and signup placeholder pages created
- [x] Unit 3: Database Schema Execution — PostgreSQL database configured, Django models created (Project, User, Meeting, TranscriptSegment, ProjectTask), pgvector extension enabled, all migrations applied, database table inventory endpoint, database admin panel frontend.

## In Progress

- [x] Unit 4: Public Registration & Google OAuth2 Authentication — Google OAuth2 backend (oauth_services.py, views, urls), google_id migration, frontend login page with sign-in/register tabs and Google button, AuthContext, djangorestframework-simplejwt integration, google-auth and requests dependencies.
- [x] Issue 1: Reverted DATABASES to environment-driven via `env.db('DATABASE_URL')`, added DATABASE_URL back to required vars, removed hardcoded credentials.
- [x] Issue 2: Secured db-status endpoint with IsAdminUser, DEBUG-gated URL registration, wrapped in try/except, removed table name exposure.
- [x] Issue 3: Migration ordering fixed — renamed to `0001_enable_pgvector` (extension first) with `0002_initial` depending on it.
- [x] Issue 4: Replaced hardcoded origin with relative path, added Next.js rewrite proxy to backend.

## Open Questions

- Add unresolved product or implementation questions here.

## Architecture Decisions

- Add decisions that affect the system design or data model.

## Session Notes

- Add context needed to resume work in the next session.
