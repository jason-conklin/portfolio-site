import { useCallback, useSyncExternalStore } from "react";

const REDUCED = "(prefers-reduced-motion: reduce)";

export const prefersReducedMotion = () => window.matchMedia(REDUCED).matches;

/** Follows a media query while the page is open. `before` holds until the browser is asked. */
export function useMedia(query: string, before = false) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => before,
  );
}

/** Still until the browser has been asked. */
export const useReducedMotion = () => useMedia(REDUCED, true);

function onVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

/** Whether the tab is the one being looked at. */
export const usePageVisible = () =>
  useSyncExternalStore(
    onVisibility,
    () => !document.hidden,
    () => false,
  );
