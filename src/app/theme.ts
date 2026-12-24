import { useCallback, useSyncExternalStore } from "react";

export type Theme = "light" | "dark";

/** Same key the previous site used, so returning visitors keep their choice. */
const STORAGE_KEY = "jc-theme";
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// index.html resolves the theme before first paint and writes it to <html data-theme>.
const read = (): Theme =>
  document.documentElement.dataset.theme === "dark" ? "dark" : "light";

export function useTheme() {
  const theme = useSyncExternalStore<Theme>(subscribe, read, () => "light");

  const toggle = useCallback(() => {
    const next: Theme = read() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", next === "dark" ? "#0d1012" : "#eef1f1");
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Private browsing: the choice lasts for this visit only.
    }
    listeners.forEach((listener) => listener());
  }, []);

  return { theme, toggle };
}
