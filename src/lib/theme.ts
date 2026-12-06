import { useEffect, useState } from "react";

export type Theme = "light" | "dark";
const KEY = "aarot.theme";

export const getTheme = (): Theme => {
  try { const t = localStorage.getItem(KEY); if (t === "light" || t === "dark") return t; } catch { /* ignore */ }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

export const applyTheme = (t: Theme) => {
  document.documentElement.classList.toggle("dark", t === "dark");
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", t === "dark" ? "#121513" : "#FFFFFF");
};

export function useTheme() {
  const [theme, set] = useState<Theme>(getTheme);
  useEffect(() => { applyTheme(theme); }, [theme]);
  const setTheme = (t: Theme) => { try { localStorage.setItem(KEY, t); } catch { /* ignore */ } set(t); };
  return { theme, setTheme, toggle: () => setTheme(theme === "dark" ? "light" : "dark") };
}
