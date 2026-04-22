import { useEffect, useState } from "react";

type Theme = "light" | "dark";

const KEY = "hify-theme";
const EV  = "hify-theme-change";

function detect(): Theme {
  try {
    const s = localStorage.getItem(KEY);
    if (s === "light" || s === "dark") return s;
  } catch {}
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function applyTheme(t: Theme) {
  document.documentElement.setAttribute("data-theme", t);
  try { localStorage.setItem(KEY, t); } catch {}
  window.dispatchEvent(new CustomEvent(EV, { detail: t }));
}

// Run immediately so the attribute is set before React hydrates
applyTheme(detect());

export function useTheme() {
  const [theme, set] = useState<Theme>(detect);

  useEffect(() => {
    const h = (e: Event) => set((e as CustomEvent<Theme>).detail);
    window.addEventListener(EV, h);
    return () => window.removeEventListener(EV, h);
  }, []);

  const setTheme = (t: Theme) => { set(t); applyTheme(t); };

  return {
    theme,
    isDark: theme === "dark",
    setTheme,
    toggle: () => setTheme(theme === "dark" ? "light" : "dark"),
  };
}
