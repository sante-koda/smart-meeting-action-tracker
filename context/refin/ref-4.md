# refinement 4 

read `context/AGENTS.md` before starting

You are a meticulous Senior Frontend Developer and UI/UX implementation specialist. 

### YOUR TASK:
You must build the complete, pixel-perfect frontend interface for the "Smart Meeting Action Tracker" (SMAT) using Next.js App Router, Tailwind CSS, TypeScript, and Shadcn UI components. 

I have the exact design screenshots for these pages at `context/screenshots`. You must treat these images as the absolute visual ground truth for component placement, layout alignment, typography scaling, margins, padding, and UI element composition. 

---

### 1. STRICT ROUTING & ENTRY ARCHITECTURE
You must route these screens cleanly using the Next.js App Router. Ensure that when a user first hits the root URL ("/"), they are directly served the Landing Page. Group your protected dashboard layouts under a unified `/dashboard` layout.

Implement this file map exactly:
- `app/page.tsx`                  -> SCREEN: Public Marketing Landing Page (Default root entry)
- `app/sign-in/[[...sign-in]]/page.tsx` -> SCREEN: Sign In Workspace (Handles base /sign-in and dynamic catch-all auth paths)
- `app/join/page.tsx`             -> SCREEN: Join Workspace (Invitation onboarding link handler)
- `app/dashboard/layout.tsx`      -> Persistent Workspace Shell: Includes the left sidebar navigations, profile indicators, and project context dropdown switches.
- `app/dashboard/page.tsx`       -> SCREEN: Main Hub Dashboard Workspace / Analytics Overview
- `app/dashboard/recorder/page.tsx` -> SCREEN: Meeting Recorder UI (with active audio canvas/wave elements)
- `app/dashboard/transcript/page.tsx` -> SCREEN: Transcript Trace & Lineage View
- `app/dashboard/agile-board/page.tsx` -> SCREEN: Production Agile Task Board (with simulated Role Switcher toggle)
- `app/dashboard/deduplication/page.tsx` -> SCREEN: Split-Screen Resolution Portal (Side-by-side overlap inspector)
- `app/dashboard/evidence/page.tsx` -> SCREEN: Task Validation Evidence History Workbench

---

### 2. VISUAL TRANSLATION INSTRUCTIONS (IMAGE GROUND TRUTH)
- Look at the attached screenshots carefully. Replicate the precise visual hierarchies, spacing scales (paddings/margins), sizing relationships, grid systems, and flex alignments exactly as they are laid out in the images.
- Use clean, modular components utilizing Tailwind CSS classes. 
- Implement a responsive paradigm ensuring the left-hand navigation shells adapt gracefully to compact mobile viewports via collapsable panels or sheet overlays.
- Provide clean mock JSON datasets inside each page so that all tables, charts, lists, and boards are heavily populated with realistic project data matching the screens.

---

### 3. THEME TOKENS & DESIGN PRINCIPLES
Dynamically map the system components to toggle perfectly across both configurations using Tailwind variant classes:

#### LIGHT MODE ("Professional Trust" System)
- Canvas Background Surface: #f8f9ff | Core Container Fields: #ffffff | Base Low Container: #eff4ff
- Text Scale Weights: High-contrast headings use #0b1c30, body texts use #434655
- Brand Focus Accent: Solid Blue/Indigo #2563EB | Outlines: #737686 | Error text: #ba1a1a
- Level 2 Shape Geometry: Standard text fields, dropdown selectors, and default button layouts must hold an explicit 8px border-radius. Larger cards and section containment wrappers must scale up to 16px (rounded-lg). Checkboxes maintain an exact 4px curve.
- Buttons & Interactivity: Primary CTAs must stand out at a fixed height of 52px. Active focus transitions from a thin 1px resting outline to a 2px blue bounding frame with an accompanying glow ring.

#### DARK MODE ("Professional Trust" System)
- Canvas Background Surface: #0b1326 | Base Containers: #171f33 | Embedded Card Boxes: #1e293b
- Text Scale Weights: Main headers use #dae2fd, supporting descriptors use #c2c6d6
- Brand Focus Accent: #3b82f6 | Outlines: #334155 | Errors: #ffb4ab
- Soft Shape Geometry: Standardize an intentional 4px base border-radius across all buttons, active inputs, and container nodes. Heavy overlays or modal dialog layouts use an 8px standard curve.
- Components & Interactivity: Disable drop-shadows on cards completely. Separate containers cleanly using subtle variations in surface background fills bounded by crisp 1px borders. Highlight row hover states by shifting light index attributes upward by 2-3%.

---

### 4. BEHAVIORAL SIMULATION CONSTRAINTS
Ensure the following interactive frontend configurations are fully wired up:
1. **Landing Page CTA:** The main interactive button on `app/page.tsx` must link cleanly via Next.js `Link` or `useRouter` to `/sign-in`.
2. **Onboarding Email Input Locking:** On the Join Workspace screen, force the invitee email input text field into a `disabled` / read-only layout state to prevent user mismatches.
3. **Agile Board RBAC Switcher:** On the Agile Board screen, add a prominent frontend toggle button in the header labeled "Simulate User Role: Project Leader / Project Member".
   - When *Project Leader* is selected, cards can be manipulated and inputs are fully modifiable.
   - When *Project Member* is selected, freeze all card modifications. If a user clicks to modify a task title, description, date, or point allocation, catch the action and throw a modern, elegant banner overlay asserting: "403 Forbidden - Insufficient Permissions".
4. **Deduplication Interface:** Render a perfect side-by-side split viewport mapping the "Baseline Production Task" on the left canvas container and the "Candidate Parsing Request" on the right. Highlight similarities cleanly, and provide mock action routes for "Merge", "Dismiss", or "Bifurcate".
5. **Non-Destructive Evidence Versioning:** Render a clear sequential data path tracking user submissions over time using clear chronological layout blocks tagged explicitly as `sub_v1`, `sub_v2`, `sub_v3` without dropping prior records.

Generate the code step-by-step, ensuring clean layouts, strict TypeScript typing schemas, and perfect layout alignment matching the visual references. if need clarification somewhere ask