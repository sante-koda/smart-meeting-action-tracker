import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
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
      borderRadius: {
        themeButtonLight: "8px",
        themeCardLight: "16px",
        themeButtonDark: "4px",
        themeCardDark: "8px",
      }
    },
  },
  plugins: [require("tailwindcss-animate")],
};
export default config;
