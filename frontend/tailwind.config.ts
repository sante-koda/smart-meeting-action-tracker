import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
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
