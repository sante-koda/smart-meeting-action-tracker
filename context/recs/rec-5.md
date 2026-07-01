# recommendation 5

read `context/AGENTS.md` before starting

You are working in a Django + Next.js monorepo. Your job is to implement the recommended fixes from the latest PR review and clean up the bugs introduced by the current integration work.

Focus on these review findings:
- finding 1: WebSocket auth always anonymous
- finding 2: JWT middleware overridden
- finding 3: Wrong meetings tenancy filter
- finding 4: Refresh cookie path mismatch
- finding 5: Unscoped transcript segment linking
- finding 6: Render-time timeout side effect

Primary goal
- Make the full-stack integration secure, tenant-safe, and stable.
- Preserve the current product direction: dashboard, WebSocket transcript streaming, JWT cookie-based auth, project dashboard endpoint, RBAC enforcement, and the unified workspace UI.

Backend tasks
1) Fix WebSocket authentication
- Ensure WebSocket connections are authenticated with the same auth model used by the app.
- Do not leave `scope['user']` anonymous for authenticated users.
- If the app relies on JWT cookies, wire WebSocket auth so the consumer can see the logged-in user.
- Preserve tenant checks in the consumer; unauthorized users must still be rejected.

2) Fix middleware registration / override issue
- Inspect `config/settings.py` and any environment-specific settings overrides.
- Ensure `JWTTokenCookieMiddleware` is actually active in the final middleware stack and not overwritten later.
- Verify ordering is correct relative to session/auth/CSRF middleware.

3) Fix project tenancy in dashboard endpoint
- In `ProjectDashboardAPIView`, use the validated project/workspace from tenancy validation consistently.
- Do not fetch meetings via `request.user.project`.
- Scope meetings to the validated project/workspace and ensure the response only includes data from that tenant.

4) Fix transcript segment linking scope
- In `execute_deterministic_lineage_task_creation`, validate that any transcript segment IDs belong to the same meeting/project context as the task being created.
- Avoid linking arbitrary transcript segments from other meetings/projects.
- Keep the transaction atomic so task creation and context linking succeed or roll back together.

5) Review any related auth/permission code
- Confirm the member-leadership RBAC changes still behave correctly.
- Verify that the dashboard endpoint and WebSocket stream both reject cross-tenant access.

Frontend tasks
6) Fix the refresh-cookie redirect mismatch
- Inspect the Next.js middleware and login flow.
- Ensure the cookie name/path/domain/`sameSite` settings match how the middleware checks for auth.
- The dashboard guard should not redirect authenticated users incorrectly because the cookie is not visible at the current path.
- Make the auth guard work consistently for `/dashboard`, `/projects/*`, and `/admin/*`.

7) Fix render-time timeout side effect
- In `frontend/src/app/dashboard/page.tsx`, remove any `setTimeout(...)` calls executed directly during render.
- Move timeout-based state clearing into `useEffect` with proper cleanup.
- Ensure the warning banner disappears without causing re-render loops or repeated timers.

8) Keep the unified workspace stable
- Preserve existing dashboard sections: kanban board, transcript stream, evidence tracker, and meeting session controls.
- Ensure the WebSocket reconnection hook does not leak timers or reconnect endlessly after unmount.

Quality bar / acceptance criteria
- Authenticated users can access the dashboard and WebSocket stream.
- Cross-tenant access is blocked everywhere it should be blocked.
- Meeting and transcript data are scoped to the validated project.
- No render-time state updates or timer side effects remain.
- The app builds successfully on both backend and frontend.
- Existing functionality is preserved; do not remove unrelated UI or routing changes.

Implementation notes
- Prefer minimal, targeted fixes over broad refactors.
- Update tests or add tests where they help prove tenant isolation and auth behavior.
- If you change cookie behavior, confirm the frontend middleware and backend auth extraction use the same token name and path assumptions.
- If you touch ASGI/WebSocket auth, make sure the consumer still rejects unauthenticated or cross-project users.

Deliverables
- Code changes in the relevant backend and frontend files.
- Brief summary of what was fixed and how each finding was addressed.
- Any follow-up notes about remaining risks or test gaps.