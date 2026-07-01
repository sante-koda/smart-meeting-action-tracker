# recommendation 2

read `context/AGENTS.md` before starting

You are editing the Kanban multi-tenant PR. Follow this execution order exactly if there are any misaligning issues let me know :

1. Fix model/migration correctness first.
   - Ensure `ProjectWorkspace` is defined before it is referenced.
   - Remove any `NameError` / import-order issues.
   - Verify the migration and `models.py` stay aligned.

2. Wire the workspace/task relationship end-to-end.
   - Confirm `ProjectTask.project` is present in both the model and migration.
   - Ensure `KanbanBoardWorkspaceViewSet` filters by the correct `project_id`.
   - Make create/list/update use the same project scoping.

3. Repair RBAC enforcement before touching UI behavior.
   - Enforce leader-only write access.
   - Prevent cross-project access and cross-project creates.
   - Keep read access scoped correctly and intentionally defined.

4. Fix API payload/auth mismatches.
   - Make frontend payload keys match backend expectations.
   - Ensure PATCH/PUT requests include the right identifiers and auth context.
   - Validate create/update semantics against the serializer.

5. Align kanban create/update behavior.
   - Confirm create requires a meeting if the backend expects one.
   - Ensure task creation and task mutation are not conflated.
   - Return consistent response shapes.

6. Update the frontend only after backend behavior is stable.
   - Keep role-based lock/unlock behavior consistent with backend RBAC.
   - Remove any mock-only assumptions that conflict with API flow.
   - Preserve optimistic updates only if rollback paths are reliable.

7. Verify the final contract.
   - Test leader vs member behavior.
   - Test list/create/update for the same project.
   - Confirm no unintended read leaks or write bypasses remain.

Priority order for current findings:
- finding 3: `ProjectWorkspace` NameError
- finding 6: workspace model not wired
- finding 4: cross-project create bypass
- finding 1: kanban read leaks
- finding 5: kanban create missing meeting
- finding 2: kanban PATCH payload/auth mismatch