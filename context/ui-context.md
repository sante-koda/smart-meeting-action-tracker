# ui-context.md

## 1. Semantic Color Token System

The Smart Meeting Action Tracker (SMAT) implements a dual-theme dynamic token engine. The system bridges a text-centric, print-media-inspired Light Mode with a deeply structural, cinema-inspired Dark Mode.

| Token Name | Light Mode Value (High-Contrast Editorial) | Dark Mode Value (SMAT Cinematic Noir) | Core Functional UI Mapping |
| --- | --- | --- | --- |
| `color-background` | `#faf9f5` (Warm Cream Canvas) | `#121414` / `#0A0A0A` (Deep Matte Ink Black Canvas) | Primary background canvas for application frames and main layout sections. |
| `color-surface` | `#faf9f5` | `#121414` | Default structural layer for views and content backdrops. |
| `color-surface-container` | `#efeeea` | `#1e2020` | Standard structural container card backgrounds for list groupings and items. |
| `color-surface-container-low` | `#f5f4f0` | `#1a1c1c` | Subtle content boxes requiring minor contrast isolation. |
| `color-surface-container-lowest` | `#ffffff` | `#0d0e0f` | Deepest base level layout compartments or nested table layers. |
| `color-surface-container-high` | `#e9e8e4` | `#292a2a` | Elevated element boundaries or highlighted panel selections. |
| `color-surface-container-highest` | `#e3e2df` | `#343535` | Highest base-contrast panels for modal foreground content options. |
| `color-text-primary` | `#081525` / `#1D2A3A` (Deep Indigo Navy) | `#FFFFFF` / `#e3e2e2` (Stark White) | Maximum legibility typography for primary headers, titles, and main values. |
| `color-text-secondary` | `#44474c` | `#A0A0A0` / `#c4c7c7` (Muted Silver) | Lower-contrast typography for metadata logs, time markers, and subtitles. |
| `color-accent` | `#3b82f6` / `#60a5fa` (Vibrant Light Blue) | `#60a5fa` / `#93c5fd` (Tech Light Blue) | Dedicated focal color for primary CTAs, active operational highlights, and notifications. |
| `color-border` | `1px` stroke of `#1D2A3A` at 15% opacity | `1px` white border at 8% opacity ("Stroke of Light") | Razor-thin border separators and explicit grid partition lines. |
| `color-error` | `#ba1a1a` | `#ffb4ab` / `#93000a` | Status flags signifying workflow failures, processing errors, or data rejections. |

---

## 2. Typography Architecture Scale

| Token Name | Font Family | Size (px) | Weight | Line Height | Letter Spacing / Applied Context |
| --- | --- | --- | --- | --- | --- |
| `font-display-lg` | Inter | Light: 72px<br>

<br>Dark: 64px | 700 (Bold) | Light: 1.1<br>

<br>Dark: 72px | -0.02em letter spacing; utilized for oversized marketing headers or overlapping brand expressions. |
| `font-headline-lg` | Inter | 48px | Light: 600<br>

<br>Dark: 700 | Light: 1.2<br>

<br>Dark: 56px | Used for primary section titles and workspace index headings (Dark variant includes -0.01em spacing). |
| `font-headline-md` | Inter | 32px | Light: 500<br>

<br>Dark: 600 | Light: 1.3<br>

<br>Dark: 40px | Target mapping for action tracker card titles and internal popups. |
| `font-body-lg` | Inter | Light: 20px<br>

<br>Dark: 18px | 400 (Regular) | Light: 1.6<br>

<br>Dark: 28px | Primary readability standard for AI insights descriptions and core summaries. |
| `font-body-md` | Inter | 16px | 400 (Regular) | Light: 1.5<br>

<br>Dark: 24px | Applied across conversational transcript text blocks and general field tables. |
| `font-label-md` | Inter | 14px | 600 (SemiBold) | Light: 1.2<br>

<br>Dark: 20px | All-caps structural tags and technical descriptors (Light: 0.1em spacing, Dark: 0.05em spacing). |
| `font-label-sm` | Inter | 12px | Light: 700<br>

<br>Dark: 500 | Light: 1.2<br>

<br>Dark: 16px | Tiny indicator markers, timeline timestamps, and user meta tags. |

---

## 3. Structural Border Radius Scale

| Token Name | Light Mode Value (High-Contrast Editorial) | Dark Mode Value (SMAT Cinematic Noir) | Applied Target UI Elements |
| --- | --- | --- | --- |
| `radius-none` | `0px` (Strict Sharp Corners) | `0px` | Base layouts, full page partitions, and flat editorial component borders. |
| `radius-sm` | `0px` | `0.5rem` (8px) | Micro status blocks, metadata checkboxes, and nested alert containers. |
| `radius-default` | `0px` | `1rem` (16px) | Secondary task panels, inline input entry text spaces. |
| `radius-md` | `0px` | `1.5rem` (24px) | Intermediate action popups and workflow resolution modules. |
| `radius-lg` | `0px` | `2rem` (32px) | Primary workspace cards and activity container layouts. |
| `radius-xl` | `0px` | `3rem` (48px) | Large focal blocks and hero workspace boundaries. |
| `radius-full` | `0px` | `9999px` (Pill Design) | Rounded status elements ("Active Strategy") and main trigger icons. |

---

## 4. Interactive AI & Accent Color Variants

| Token Name | Mode Context | Variable Definition / Structural Rule | Target Behavioral Interaction |
| --- | --- | --- | --- |
| `gradient-glow-hero` | Dark Mode | Smooth programmatic transition tracking from deep sapphire blue into vibrant electric blue. | Background lighting emission layer placed behind text panels to produce an executive atmosphere. |
| `surface-glass-blur` | Dark Mode | Solid container fill with 32px background blurring effects plus a 15% opacity external ambient glow. | Simulates ambient light escaping around elevated data analysis containers. |
| `interactive-card-cta` | Dark Mode | Solid custom layout tile utilizing a bright tech light blue fill coupled with white typography. | Designed for prompt workflow components like the "Initialize New Track" trigger dashboard block. |
| `timeline-glow-point` | Dark Mode | 8px circular nodes utilizing the rich accent gradient set on top of a 2px vertical separator line. | Highlights the temporal position of automated AI action deliverables along a timeline stream. |
| `tonal-layer-overlay` | Light Mode | Solid matte bone gray (`#EAE8E2`) layer backed by an absolute 1px wide deep indigo navy border line. | Projects clear editorial structural hierarchy without utilizing drop shadows. |
| `timeline-text-trace` | Both | Light: Soft translucent blue text overlay fill.<br>

<br>Dark: Luminous high-contrast underline or glow accent. | Connects selected project tracking cards to specific source sentences within meeting transcripts. |

---

## 5. UI Engine & Component Library Conventions

### Component Archetype: shadcn/ui

The application relies on `shadcn/ui` primitives (built on Radix UI and Tailwind CSS) as its fundamental component platform.

* **Theme Transformation Injection:** Overwrite native `shadcn/ui` radius classes programmatically at the component initialization layer by dynamically routing core design system variables:
* In **Light Mode**, components enforce an absolute `radius-none` constraint, resulting in strict `0px` geometric corners on all input fields, buttons, dialog boxes, and menu layouts.
* In **Dark Mode**, components shift to an expressive curvature scale, deploying soft rounded containers (`radius-lg` to `radius-xl`) combined with pill-shaped control mechanisms (`radius-full`).



### Iconography Architectural Rules: lucide-react

All system dashboard interfaces, status trackers, timelines, and command nodes deploy vectors exclusively from the `lucide-react` library.

* **Component Context Sizing:**
* Major Section Titles / Top Command Triggers: `24px` (`w-6 h-6`).
* Kanban Action Items / File Upload Matrices / Standard Controls: `16px` (`w-4 h-4`).
* Granular Transcript Metatags / Inline Timeline Updates: `12px` (`w-3 h-3`).


* **Visual Representation Standard:** Match the color tokens of accompanying text layers (`color-text-primary` or `color-text-secondary`) to maintain systematic contrast boundaries across theme toggle events.

---

## 6. Predefined System Layout Patterns

To prevent structural layout drift during engineering sprints, the full-stack interface is bound to three canonical grid geometries built natively in Tailwind:

### A. Workspace Center Dashboard Layout (Asymmetric Hub)

An asymmetrical layout system emphasizing content priorities through distinct spatial grouping widths.

```text
┌────────────────────────────────────────────────────────────────────────┐
│                          TOP BAR NAVIGATION                            │
├───────────────┬────────────────────────────────────────────────────────┤
│               │                                                        │
│               │             HERO HEADER SECTION                        │
│  NAVIGATION   │                                                        │
│    SIDEBAR    ├────────────────────────┬───────────────────────────────┤
│               │                        │                               │
│  (col-span-3) │   PRIMARY TRACK PANELS │     METRIC UTILITY RAILS      │
│               │                        │                               │
│               │      (col-span-6)      │         (col-span-3)          │
└───────────────┴────────────────────────┴───────────────────────────────┘


```

* **Grid Blueprint:** Outer viewport implements an asymmetrical 12-column template wrap (`grid grid-cols-12 w-full min-h-screen`).
* **Navigation Sidebar Component:** Bounded to `col-span-3` (with a responsive fixed boundary threshold of `280px`). Uses flat `color-border` lines for structural encapsulation.
* **Main Working Stage Component:** Spans across `col-span-9`. Embedded sub-grids display workspace information modules using a 3-column architectural pattern (`grid grid-cols-1 md:grid-cols-3 gap-8`).

### B. Split-Screen Duplicate Resolution Gate (Symmetric 50/50 Layout)

A layout variant deployed automatically when the database semantic layer captures an active task duplication threshold violation.

* **Grid Blueprint:** Divides viewport canvas symmetrically into two vertical panes (`grid grid-cols-2 w-full h-auto gap-0 items-stretch`).
* **Left Pane Context:** Renders existing active data configurations stored inside the production PostgreSQL vector layer space.
* **Right Pane Context:** Renders new payload entries generated by the Pydantic AI text extraction workers.
* **Central Partition Line:** Enforces zero-overlap isolation using a continuous line (`border-r border-color-border`).

### C. Live Transcription / Audit Timeline Feed (Asymmetric Workspace Split)

Maps task items directly to foundational data lineage text blocks.

* **Left Pane (Transcript Workspace):** Spans `col-span-7`. Displays chronological, scrollable blocks of conversation parsed directly from `TranscriptSegment` tables.
* **Right Pane (Task Spec Panel):** Spans `col-span-5`. Houses actionable interactive components, Kanban tracking entities, and proof-of-work file submission forms.

---

## 7. Landing Page Verbatim Content & Copy Matrix

The landing layout must replicate the design language and copy patterns of the system prototype exactly:

* **Top Navigation Header Container:**
* *Left Position Brand Glyph:* `SMAT`
* *Center Positioning Menu Options:* `Journal` *(Renders active underline state indicator)*, `Analytics`, `Dashboard`
* *Right Position Primary Action Button:* `Process Now ->` *(Rendered using an absolute pill capsule layout configuration)*
* **Hero Branding Section Context:**
* *Categorization Tag Label:* `DECISION SUPPORT PLATFORM`
* *Main Display Catchphrase:* `High-Performance Executive Insight.`
* *Operational Narrative Statement:* `Transform chaotic meeting cycles into structured, high-stakes decision tracks. SMAT provides the cinematic clarity required for board-level oversight.`
* *Primary Launch CTA Button:* `Get Started ->` *(Solid color-accent block layer)*
* *Secondary Explanatory Action Button:* `View Demo` *(Clean transparent frame with structural 1px border stroke outline)*
* **Main Structural Grid Display Title:* `Project Hub`
* **Dynamic Kanban Strategy Cards (Verbatim Execution Data):**
* **Card Module 1 (Active Status Focus):**
* *Top System Tag:* `ACTIVE STRATEGY` | *Temporal Tag Marker:* `Q4 FY24`
* *Core Action Title Text:* `Global Logistics Architecture`
* *Scope Summary Block Description:* `Overhauling the primary supply chain framework with AI-driven predictive modeling for European markets.`
* *Footer Interface Meta:* Array of member user avatars + numerical tracking box `+4`
* *Interactive Link Element:* Solid Blue circular icon block layer housing a directional arrow `->`
* **Card Module 2 (Pending Lifecycle State):**
* *Top System Tag:* `ON HOLD`
* *Core Action Title Text:* `M&A Audit: Project Vector`
* *Scope Summary Block Description:* `Confidential vetting of fintech acquisition targets in the APAC region.`
* *Internal Analytics Tracking Component:* Solid indicator block showing `65% Task Completion` progress
* *Interactive Link Element:* Directional arrow graphic
* **Card Module 3 (Critical Security Warning State):**
* *Top System Tag:* `CRITICAL`
* *Core Action Title Text:* `Cyber Resilience`
* *Scope Summary Block Description:* `Deployment of zero-trust protocols across executive communication channels.`
* *Footer Interface Meta:* Structural security shield indicator icon
* *Interactive Link Element:* Desaturated border circle housing a sharp directional line indicator `->`