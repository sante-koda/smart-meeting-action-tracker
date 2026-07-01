# recommendation 3

read `context/AGENTS.md` before starting

You are working on a Django + Next.js PR. Please implement the recommended fixes for the active review findings and make the changes production-safe.
Goals

Fix the bugs and recommendations identified in these findings:

    finding 1: portal requests are unauthenticated
    finding 2: meeting missing on override
    finding 3: PermissionDenied causes NameError
    finding 4: lineage tags lose updates
    finding 5: conflict modal always shown
    finding 6: conflict lookup can 500

Required changes

    Backend auth / permission handling
        Ensure conflict-resolution endpoints require proper authentication and authorization.
        Fix any missing imports or exception handling so PermissionDenied is handled correctly and does not cause a NameError.
        Make sure conflict lookup failures return safe API responses instead of 500s.

    Conflict resolution service logic
        Preserve existing historical_lineage_tags data when merging context.
        Avoid overwriting lineage data on update; append safely and save atomically.
        Ensure override creation includes all required fields and does not rely on missing meeting context.

    Frontend dashboard behavior
        Stop showing the conflict modal by default.
        Only render/open the modal when there is a real conflict to resolve.
        Make the API calls use the correct authenticated flow and handle 403/400 responses cleanly.

    Routing / endpoint consistency
        Verify the frontend endpoint paths match the backend routes exactly.
        Keep the conflict resolution flow aligned with the server-side API contract.

    Data model / migration sanity
        Verify the migration and model definitions are consistent.
        Ensure the new TaskDuplicateConflict model and historical_lineage_tags field are safe for existing data.

Implementation expectations

    Prefer minimal, targeted fixes over refactors.
    Keep behavior backward compatible where possible.
    Use atomic transactions where state changes occur.
    Add or update tests if the repo has test coverage for these areas.
    Ensure the final result passes lint/type checks and does not introduce new regressions.

Deliverable

    Make the code changes directly.
    Summarize what was fixed and which findings were addressed.
    If anything cannot be fixed safely, explain why and leave a clear note