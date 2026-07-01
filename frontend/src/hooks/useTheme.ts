"use client";

import { useState, useEffect } from "react";

export function useTheme(): "light" | "dark" {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const html = document.documentElement;
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

    const update = () => {
      setTheme(html.classList.contains("dark") ? "dark" : "light");
    };

    update();

    const observer = new MutationObserver(update);
    observer.observe(html, { attributes: true, attributeFilter: ["class"] });

    mediaQuery.addEventListener("change", update);

    return () => {
      observer.disconnect();
      mediaQuery.removeEventListener("change", update);
    };
  }, []);

  return theme;
}
