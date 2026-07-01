# current-issues

read `context/AGENTS.md` before starting

keep changes minimal and skip if an issue has already been resolved 

## issue 1
Fix the dashboard header workspace selector logic. Currently, the top navbar displays a "failed to load project" string. We need to diagnose if this is a backend API issue, a frontend state handling bug, or both, and then implement a functional workspace switcher dropdown menu.

Please perform a full-stack diagnosis and fix using these steps:

1. Step 1: Verify the Django Backend Endpoint
   - Inspect the backend URL routing and views (e.g., check `backend/` apps, specifically `urls.py` and `views.py` matching the `/api/v1/projects/` path).
   - Ensure the endpoint handles HTTP GET requests cleanly, authenticates the session/token correctly, and returns an array of serialized project models.
   - Verify that if a user has no projects, it returns an empty array `[]` with a 200 OK status, rather than throwing a 404 or 500 Internal Server Error.

2. Step 2: Trace the Next.js Frontend Request & State
   - Locate where the string "failed to load project" is rendered (check layout files like `src/app/dashboard/layout.tsx` or header components).
   - Look at the `fetch` block targeting `/api/v1/projects/`. Ensure that a failed network request, a non-200 response, or an empty dataset is caught gracefully via try/catch instead of breaking the layout state.
   - Ensure a proper loading state (like a loading skeleton) is shown while the fetch operation is in-flight, instead of flashing the error message prematurely.

3. Step 3: Implement the Workspace Dropdown Switcher UI
   - Once the data pipeline is secure, replace the static text with an interactive workspace dropdown menu utilizing our standard Shadcn UI primitive (`@/components/ui/dropdown-menu`).
   - The dropdown trigger button must display the current active project name alongside a subtle chevron icon (`lucide-react` ChevronDown).
   - If no project is currently selected in the active state context, default to the first project returned in the workspace array.
   - Map over the project array to populate the dropdown menu items. Selecting an item must trigger our state management handler (e.g., `setActiveProject(project)`) to dynamically update the active context space.

4. Step 4: Visual Polish
   - Ensure the dropdown matches our "Professional Trust" styling guidelines: apply a clean 1px border (`border-slate-200` or equivalent token), soft background transitions on hover, an explicit 8px corner radius (`rounded-md`), and standard Inter typography alignment.

Ensure both the Next.js and Django environments compile and run cleanly without TypeScript or routing exceptions.

## issue 2


## issue 3


## issue 4 


## issue 5 


## issue 6


## issue 7

## issue 8
