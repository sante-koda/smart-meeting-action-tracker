# Functional Specification: Unit 2 — High-Performance Executive Landing Page

read `context/AGENTS.md` before starting

## 1. Goal

Create a highly responsive, production-ready premium tech landing page mounted directly at the Next.js root workspace configuration path (`/frontend/src/app/page.tsx`). The interface must enforce strict Inter typography, multi-canvas adaptive color systems, vibrant tech-driven light blue accent parameters, and render three specific verbatim strategy mock cards to display structural layout cohesion immediately.

---

## 2. Design

The interface uses an elegant, information-dense grid framework engineered for enterprise visibility. It adapts structurally between design tokens to deliver distinct light and dark viewing layouts natively.

### 2.1 Aesthetic Tokens and Adaptive Canvas Matrix

* **Typography:** Hard-coded to **Inter** across all UI weights (`400`, `500`, `600`, `700`). No serif fallbacks are allowed within the dominant scale layout.
* **Accent Palette Configuration:** Pure high-visibility tech blue (`#3b82f6` in Light Mode, `#60a5fa` in Dark Mode). **All historical orange variations are strictly eliminated**.
* **Structural Geometry Canvas Profiles:**

| UI Property | Light Mode Execution Layout | Dark Mode Execution Layout |
| --- | --- | --- |
| **Canvas Background** | `#faf9f5` (Warm Cream Canvas) | `#121414` / `#0A0A0A` (Deep Matte Ink Black) |
| **Container Surface** | `#ffffff` (Pure Editorial White) | `#1e2020` / `#1a1c1c` (Cinema Surface Gray) |
| **Border Corners** | **`0px` Structural Edges** (`rounded-none`) | **Soft Geometric Curves** (`rounded-lg` to `rounded-xl`) |
| **Grid Lines** | Visible `1px` high-contrast lines (`border-[#e3e2df]`) | Soft, glowing, desaturated dividers (`border-[#343535]`) |

---

## 3. Implementation

### 3.1 Schema Adjustment / Database Configuration Modification

Because this unit targets the presentation entry node layer, no backend relational migrations are generated. Instead, you must update the design system configurations within the monorepo root to lock down the semantic theme variables.

1. Modify `/frontend/tailwind.config.ts` (or `.js`) to explicitly incorporate the customized adaptive token systems:

```typescript
import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class", // Enables explicit class-driven light/dark control layout
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "sans-serif"],
      },
      colors: {
        smat: {
          bgLight: "#faf9f5",
          bgDark: "#121414",
          surfaceLight: "#ffffff",
          surfaceDark: "#1e2020",
          accentLight: "#3b82f6",
          accentDark: "#60a5fa",
          borderLight: "#e3e2df",
          borderDark: "#343535",
        }
      }
    },
  },
  plugins: [],
};
export default config;

```

### 3.2 Native Backend Logic Implementation

To maintain absolute frontend isolation while supporting standard server-side rendering parameters, create a local immutable data matrix file to serve as the unified source-of-truth copy deck.

1. Generate `/frontend/src/config/landing-matrix.ts`:

```typescript
export interface MockStrategyCard {
  id: string;
  tag: string;
  temporalMarker?: string;
  title: string;
  description: string;
  statusType: "active" | "pending" | "critical";
}

export const LANDING_COPY_DECK = {
  heroHeader: "Smart Meeting Action Tracker",
  tagline: "High-Performance Executive Insight",
  cards: [
    {
      id: "strat-01",
      tag: "ACTIVE STRATEGY",
      temporalMarker: "Q4 FY24",
      title: "Global Logistics Architecture",
      description: "Overhauling the primary supply chain framework with AI-driven predictive modeling for European markets.",
      statusType: "active"
    },
    {
      id: "strat-02",
      tag: "ON HOLD",
      title: "M&A Audit: Project Vector",
      description: "Confidential vetting of fintech acquisition targets in the APAC region.",
      statusType: "pending"
    },
    {
      id: "strat-03",
      tag: "CRITICAL",
      title: "Cyber Resilience",
      description: "Deployment of zero-trust protocols across executive communication channels.",
      statusType: "critical"
    }
  ] as MockStrategyCard[]
};

```

### 3.3 REST Endpoint / WebSocket Channel Construction

To ensure code validation passes and support mock client simulation loops without hitting an external database, implement an inline React custom state listener mechanism to safely toggle the UI canvas state at the layout perimeter.

1. Wrap the top element framework shell with a standalone browser-executable interactive header button that appends or removes the `"dark"` class identifier from the global `document.documentElement` target node tree dynamically.

### 3.4 Frontend Interface Creation & Immediate Matrix Integration

Completely replace the stub file at `/frontend/src/app/page.tsx`. This builds out the full typography system and the responsive horizontal Kanban mockup component grid layout.

1. Mount the entire component presentation grid interface directly into the file:

```tsx
"use client";

import React, { useState, useEffect } from "react";
import { Inter } from "next/font/google";
import { Shield, ArrowRight } from "lucide-react";
import { LANDING_COPY_DECK } from "@/config/landing-matrix";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export default function ExecutiveLandingPage() {
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    const root = window.document.documentElement;
    if (isDarkMode) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [isDarkMode]);

  return (
    <div className={`${inter.variable} font-sans min-h-screen transition-colors duration-200 dark:bg-smat-bgDark bg-smat-bgLight dark:text-white text-[#121414]`}>
      {/* Structural Global Utility Navigation Header */}
      <header className="border-b dark:border-smat-borderDark border-smat-borderLight px-8 py-4 flex justify-between items-center bg-transparent">
        <span className="font-bold tracking-tight text-sm uppercase">{LANDING_COPY_DECK.heroHeader}</span>
        <button 
          onClick={() => setIsDarkMode(!isDarkMode)}
          className="text-xs tracking-widest uppercase border dark:border-smat-borderDark border-smat-borderLight px-3 py-1.5 dark:bg-smat-surfaceDark bg-smat-surfaceLight transition-all duration-150 active:scale-95 dark:rounded-md rounded-none"
        >
          Toggle Layout Canvas: {isDarkMode ? "Light Mode" : "Dark Mode"}
        </button>
      </header>

      {/* Main Presentation Executive Hero Block Section */}
      <section className="max-w-7xl mx-auto px-8 pt-20 pb-16 text-center">
        <h1 className="text-4xl md:text-6xl font-extrabold tracking-tighter max-w-4xl mx-auto leading-none">
          {LANDING_COPY_DECK.heroHeader}
        </h1>
        <p className="mt-6 text-lg md:text-xl font-medium tracking-tight dark:text-smat-accentDark text-smat-accentLight">
          {LANDING_COPY_DECK.tagline}
        </p>
      </section>

      {/* Verbatim Strategy Mock Kanban Component Section Space */}
      <main className="max-w-7xl mx-auto px-8 pb-24">
        <div className="mb-6 flex items-center justify-between border-b dark:border-smat-borderDark border-smat-borderLight pb-4">
          <h2 className="text-sm font-bold tracking-widest uppercase">Project Hub</h2>
          <span className="text-xs opacity-60">3 Micro-Context Nodes Mounted Natively</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {LANDING_COPY_DECK.cards.map((card) => (
            <div
              key={card.id}
              className={`border p-6 transition-all duration-200 flex flex-col justify-between min-h-[240px]
                dark:bg-smat-surfaceDark bg-smat-surfaceLight
                dark:border-smat-borderDark border-smat-borderLight
                dark:rounded-xl rounded-none
                dark:shadow-md shadow-none`}
            >
              {/* Card Meta Tag Header Sub-Grid */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className={`text-[10px] font-bold tracking-widest px-2 py-0.5 dark:rounded-sm rounded-none
                    ${card.statusType === 'active' ? 'bg-emerald-500/10 text-emerald-500' : ''}
                    ${card.statusType === 'pending' ? 'bg-amber-500/10 text-amber-500' : ''}
                    ${card.statusType === 'critical' ? 'bg-rose-500/10 text-rose-500' : ''}
                  `}>
                    {card.tag}
                  </span>
                  {card.temporalMarker && (
                    <span className="text-[10px] tracking-wider opacity-50 font-medium">{card.temporalMarker}</span>
                  )}
                </div>

                {/* Main Component Text Layout Matrix */}
                <h3 className="text-lg font-bold tracking-tight mb-2 leading-tight">{card.title}</h3>
                <p className="text-xs leading-relaxed opacity-70 mb-6">{card.description}</p>
              </div>

              {/* Explicit Feature-Conditional Interface Elements Footers */}
              <div className="pt-4 border-t dark:border-smat-borderDark/50 border-smat-borderLight/50 flex items-center justify-between">
                <div>
                  {/* Conditional Render Grouping: Active Card Profile Elements */}
                  {card.statusType === "active" && (
                    <div className="flex items-center space-x-1.5">
                      <div className="flex -space-x-1.5">
                        <div className="w-5 h-5 rounded-full bg-neutral-400 border dark:border-smat-surfaceDark border-smat-surfaceLight text-[8px] flex items-center justify-center font-bold text-white">A1</div>
                        <div className="w-5 h-5 rounded-full bg-neutral-500 border dark:border-smat-surfaceDark border-smat-surfaceLight text-[8px] flex items-center justify-center font-bold text-white">B2</div>
                      </div>
                      <span className="text-[9px] font-mono opacity-60 bg-neutral-200 dark:bg-neutral-800 px-1 py-0.5 rounded-sm">+4</span>
                    </div>
                  )}

                  {/* Conditional Render Grouping: Pending Task Completion Metric Loading Ring */}
                  {card.statusType === "pending" && (
                    <div className="flex items-center space-x-2">
                      <div className="w-16 bg-neutral-200 dark:bg-neutral-800 h-1 dark:rounded-full rounded-none overflow-hidden">
                        <div className="bg-smat-accentLight dark:bg-smat-accentDark h-full w-[65%]" />
                      </div>
                      <span className="text-[9px] font-mono font-bold tracking-tighter">65% Task Completion</span>
                    </div>
                  )}

                  {/* Conditional Render Grouping: Critical Asset Indicator Security Badges */}
                  {card.statusType === "critical" && (
                    <div className="flex items-center text-rose-500">
                      <Shield className="w-3.5 h-3.5 stroke-[2.5]" />
                    </div>
                  )}
                </div>

                {/* Standardized Core Interactive Link Traversal Tokens */}
                <div>
                  {card.statusType === "active" && (
                    <div className="w-6 h-6 rounded-full dark:bg-smat-accentDark/10 bg-smat-accentLight text-white dark:text-smat-accentDark flex items-center justify-center transition-transform hover:translate-x-0.5">
                      <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
                    </div>
                  )}
                  {card.statusType === "pending" && (
                    <ArrowRight className="w-4 h-4 text-neutral-400 dark:text-neutral-500 transition-transform hover:translate-x-0.5" />
                  )}
                  {card.statusType === "critical" && (
                    <div className="w-6 h-6 rounded-full border border-neutral-300 dark:border-neutral-700 flex items-center justify-center text-neutral-400 dark:text-neutral-500 transition-transform hover:translate-x-0.5">
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

```

### 3.5 Error Handling & Validation Fail-Safes

* **Font Fallback Recovery Safeguard:** Ensure the layout system includes a robust variable registry config block fallback list. If local browser security matrices block CDN font requests, Tailwind forces layout boundaries down to standard `system-ui`, `-apple-system`, or `sans-serif` styles sequentially to safeguard readability.
* **Client-Side Hydration Lockout Block:** The local interactive state hooks utilize the Next.js App Router standard compiler structure. Wrap initial window parsing triggers cleanly inside standard `useEffect` loops. This prevents server execution loops from generating rendering mismatch validation drops in the development browser console space.

### 3.6 Manual Verification Check Execution

Confirm aesthetic alignment across all UI requirements by validating the presentation layout directly within the browser window.

1. **Initialize Local Host Instance Engine:**
```bash
cd frontend
npm run dev

```


2. **Execute Cross-Browser Structural Audits:** Open a clean browser window path targeting `http://localhost:3000`.
3. **Validate Light Mode Architectural Invariants:** Set the utility button to Light Mode. Ensure the background displays the clean warm cream fill (`#faf9f5`) and confirm that card boundaries showcase a sharp **`0px` corner configuration** without curves (`rounded-none`).
4. **Validate Dark Mode Architectural Invariants:** Flip the toggle layout switch option to Dark Mode. Verify that the canvas canvas shifts instantly to deep ink matte black and that all geometric layout outlines shift dynamically to **soft curves** (`rounded-xl`).
5. **Inspect Accent Palette Consistency:** Run the integrated browser inspection panel tool across the hero section elements. Verify that headers map directly to the light blue accent hex targets (`#3b82f6` or `#60a5fa`) and that zero traces of historical orange elements exist on the layout interface.

---

## 4. Dependencies

### 4.1 Frontend UI Assembly Packages

Confirm that the primary system node assembly sheet contains these baseline modules inside `/frontend/package.json`:

* `next@14.2.3` — Central workspace framework.
* `react@18.3.1` — Runtime interface configuration layer.
* `lucide-react@0.378.0` — Standard lightweight corporate application vector symbols.
* `tailwindcss@3.4.3` — Utility token layout system interface framework.

---

## 5. Verification Checklist

### Aesthetic Integrity & Design System Alignment

* [ ] Inspecting the landing page layout structure confirms the complete absence of orange elements, with all accent systems pointing to light blue tokens (`#3b82f6` / `#60a5fa`).
* [ ] Inspecting elements in Light Mode confirms a flat profile grid layout using sharp `0px` geometric borders (`rounded-none`).
* [ ] Switching the target layout state to Dark Mode updates the background canvas cleanly to deep ink black without layout latency.
* [ ] The core canvas elements adjust layout constraints fluidly across mobile device dimensions, dropping columns to a single stack.

### Copy & Data Invariant Integrity

* [ ] The core presentation header displays the corporate strategy tagline string *"High-Performance Executive Insight"* verbatim with zero spelling drift.
* [ ] Module Card 1 displays the headline *"Global Logistics Architecture"* along with two avatar profiles and a specialized circular link icon tracking block.
* [ ] Module Card 2 displays the tracking description *"Confidential vetting of fintech acquisition targets in the APAC region."* accompanied by a progress indicator marked at exactly `65% Task Completion`.
* [ ] Module Card 3 contains the verbatim title *"Cyber Resilience"* and renders a dedicated structural shield indicator icon within its layout perimeter.