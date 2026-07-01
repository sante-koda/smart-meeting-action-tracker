# Refinement Specification: Professional Trust Theme & Landing Page Realignment

read `context/AGENTS.md` before starting

This specification details the structural and visual overhaul of the Smart Meeting Action Tracker (SMAT) web application. It transitions the application to the "Professional Trust" design language across both light and dark variations and structurally aligns the landing page layout with the updated layout system without modifying its core content.

---

## Goal

Refine the visual identity, typography contrast rules, and landing page architecture of the application to deliver an enterprise-grade user experience. This update implements the "Professional Trust" dual-theme tokens and grid parameters while maintaining absolute feature and content parity on the landing page.

---

## Design

### 1. Unified Typography Rules

* **Font Families:** Sans-serif primary stack optimized for high readability in data-dense interfaces.
* **Scale & Hierarchy:**
* `display-lg`: Bold, tracking tight for Hero headings.
* `label-md`: Semi-bold, positioned strictly above input fields.
* `body-sm`: Regular, utilized for metadata, inline validations, and micro-copy.



### 2. Tokenized Theme Palettes

The application must dynamically resolve two independent layout behaviors based on active theme states:

| UI Property | Light Mode Strategy ("Professional Trust") | Dark Mode Strategy ("Professional Trust") |
| --- | --- | --- |
| **Primary Accent** | `#004ac6` (Container: `#2563eb`) | `#adc6ff` (Container: `#4d8eff`) |
| **Surface Canvas** | `#f8f9ff` | `#0b1326` |
| **Text Primary** | `#0b1c30` | `#dae2fd` |
| **Text Secondary** | `#434655` | `#c2c6d6` |
| **Base Radius** | **0.5rem (8px)** Level 2 Geometry | **0.25rem (4px)** Crisp Structural Cut |
| **Card Radius** | **1.0rem (16px)** Curved Elevation | **0.5rem (8px)** Compact Enclosure |
| **Elevation State** | Soft shadows (`rgba(0, 0, 0, 0.05)`) | **Zero Shadows**. Rely on 1px `#334155` borders. |

### 3. Landing Page Structural Layout

* **Hero Frame:** A balanced dual-column or center-stack grid aligning strictly to a structured content container width (`max-w-7xl`).
* **Component Elevation:** Card containers swap drop shadows for clean borders when transitioning from light to dark mode to maintain depth.
* **Interactive Controls:** Input elements and social authorization tokens must adopt explicit sizing bounds matched to the active viewport device state.

---

## Implementation

### Sub-section 1: Tailwind CSS Design Tokens (`tailwind.config.ts`)

Update the Tailwind configuration file to house the core token values under semantic variables map matching Shadcn UI structural properties.

```typescript
import type { Config } from "tailwindcss"

const config: Config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        theme: {
          light: {
            surface: "#f8f9ff",
            surfaceDim: "#cbdbf5",
            surfaceContainerLowest: "#ffffff",
            surfaceContainerLow: "#eff4ff",
            surfaceContainer: "#e5eeff",
            surfaceContainerHigh: "#dce9ff",
            surfaceContainerHighest: "#d3e4fe",
            onSurface: "#0b1c30",
            onSurfaceVariant: "#434655",
            primary: "#004ac6",
            primaryContainer: "#2563eb",
            secondary: "#565e74",
            error: "#ba1a1a",
            outline: "#737686",
          },
          dark: {
            surface: "#0b1326",
            surfaceBright: "#31394d",
            surfaceContainerLowest: "#060e20",
            surfaceContainerLow: "#131b2e",
            surfaceContainer: "#171f33",
            surfaceContainerHigh: "#222a3d",
            surfaceContainerHighest: "#2d3449",
            onSurface: "#dae2fd",
            onSurfaceVariant: "#c2c6d6",
            primary: "#adc6ff",
            primaryContainer: "#4d8eff",
            secondary: "#b7c8e1",
            error: "#ffb4ab",
            outline: "#8c909f",
            borderSplit: "#334155",
            bgInput: "#1e293b",
          }
        }
      },
      // Configured mapping for the fluid border-radius rules
      borderRadius: {
        themeButtonLight: "8px",
        themeCardLight: "16px",
        themeButtonDark: "4px",
        themeCardDark: "8px",
      }
    },
  },
  plugins: [require("tailwindcss-animate")],
}
export default config

```

### Sub-section 2: Root Global Stylesheets (`app/globals.css`)

Expose explicit theme variants through root level CSS layer extensions to synchronize base HTML structures automatically.

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --background: theme('colors.theme.light.surface');
    --foreground: theme('colors.theme.light.onSurface');
    --card: theme('colors.theme.light.surfaceContainerLowest');
    --card-foreground: theme('colors.theme.light.onSurface');
    --primary: theme('colors.theme.light.primaryContainer');
    --primary-foreground: #ffffff;
    --muted-foreground: theme('colors.theme.light.onSurfaceVariant');
    --border: theme('colors.theme.light.outline');
    --radius-btn: theme('borderRadius.themeButtonLight');
    --radius-card: theme('borderRadius.themeCardLight');
  }

  .dark {
    --background: theme('colors.theme.dark.surface');
    --foreground: theme('colors.theme.dark.onSurface');
    --card: theme('colors.theme.dark.surfaceContainer');
    --card-foreground: theme('colors.theme.dark.onSurface');
    --primary: #3b82f6; /* Solid brand blue defined in dark-mode system */
    --primary-foreground: #ffffff;
    --muted-foreground: theme('colors.theme.dark.onSurfaceVariant');
    --border: theme('colors.theme.dark.borderSplit');
    --radius-btn: theme('borderRadius.themeButtonDark');
    --radius-card: theme('borderRadius.themeCardDark');
  }
}

```

### Sub-section 3: Component-Level Refactoring Overrides

Enforce dynamic adjustments across UI interaction elements using tailwind classes bound to root variables.

#### Buttons Configuration (`components/ui/button.tsx`)

```tsx
import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cn } from "@/lib/utils"

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(
          "inline-flex items-center justify-center font-medium transition-colors focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50",
          "bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90",
          "h-[52px] px-6 md:h-11 md:px-4", // Mobile height setting optimized to 52px
          "rounded-[var(--radius-btn)]", // Geometry derived from token rules
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"
export { Button }

```

#### Input Fields Configuration (`components/ui/input.tsx`)

```tsx
import * as React from "react"
import { cn } from "@/lib/utils"

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex w-full file:border-0 file:bg-transparent file:text-sm file:font-medium",
          "text-[var(--foreground)] text-base md:text-sm",
          "rounded-[var(--radius-btn)] border px-4 py-3 md:py-2 transition-all duration-200",
          // Light Mode Styles
          "border-slate-200 bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100",
          // Dark Mode Overrides
          "dark:border-[var(--border)] dark:bg-theme-dark-bgInput dark:focus:border-blue-500 dark:focus:shadow-[0_0_8px_rgba(59,130,246,0.4)] dark:focus:ring-0",
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"
export { Input }

```

### Sub-section 4: Landing Page Structuring Realignment

Update the main landing page canvas wrapper (`app/page.tsx`) to implement crisp alignment configurations while ensuring text content, taglines, and marketing asset texts remain unchanged.

```tsx
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] transition-colors duration-300">
      {/* Structural Container Bounds Alignment */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 md:py-20">
        
        {/* Realigned Hero Section Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="flex flex-col space-y-6 text-left">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[var(--foreground)] leading-none">
              {/* Existing Header Content Kept Intact */}
              Smart Meeting Action Tracker
            </h1>
            <p className="text-lg text-[var(--muted-foreground)]">
              {/* Existing Body Paragraph Content Kept Intact */}
              Transform raw multi-speaker audio files into accurate project tasks and clear data tracing maps instantly.
            </p>
            
            {/* Input Action Group with Updated Geometry */}
            <div className="flex flex-col sm:flex-row gap-3 w-full max-w-md">
              <Input type="email" placeholder="Enter your work email" aria-label="Work email address" />
              <Button type="submit">Get Started</Button>
            </div>
          </div>

          {/* Interactive Graphic Frame Container */}
          <div className="w-full h-[350px] md:h-[450px] rounded-[var(--radius-card)] bg-[var(--card)] border border-[var(--border)] shadow-sm dark:shadow-none transition-shadow duration-200">
            {/* Content Core Asset/Mockup remains untouched inside the frame */}
          </div>
        </section>

      </main>
    </div>
  )
}

```

---

## Dependencies

Ensure that the following layout engine rendering package variables are recorded inside `package.json`:

```json
{
  "dependencies": {
    "clsx": "^2.1.1",
    "tailwind-merge": "^2.3.0",
    "next-themes": "^0.4.0",
    "lucide-react": "^0.395.0"
  }
}

```

---

## Verification Checklist

### 1. Light Mode Visual Integrity

* [ ] Background canvas verifies correctly at exactly `#f8f9ff`.
* [ ] UI interaction cards use smooth `16px` (`rounded-lg`) borders.
* [ ] Inputs and action components match the `8px` (`rounded-md`) standard layout grid.
* [ ] Primary button actions reflect clean `#2563EB` solid indigo backgrounds.

### 2. Dark Mode Visual Integrity

* [ ] System background shifts completely to `#0b1326`.
* [ ] Container bounds drop shadow configurations entirely.
* [ ] Active borders evaluate strictly to 1px `#334155` layout shapes.
* [ ] Sharp layout adjustments scale down to crisp base corner boundaries (`4px`).

### 3. Functional Hydration Checkpoints

* [ ] Mobile button active target states preserve exact `52px` physical action layouts.
* [ ] Input text adjustments display structural labels crisp over input forms without truncation.
* [ ] Running theme-swapping procedures updates layout values cleanly without asset context shifting.