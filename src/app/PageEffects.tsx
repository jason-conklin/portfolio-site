import { useEffect, useLayoutEffect } from "react";
import { useLocation, useNavigationType } from "react-router";

import { prefersReducedMotion } from "@/app/media-query";
import { applyHead, getMeta } from "@/app/meta";

const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

const STORE = "jc-scroll";
const positions = new Map<string, number>();

/** Positions survive a reload, so that Back still works after one. */
function loadPositions() {
  try {
    const stored = JSON.parse(sessionStorage.getItem(STORE) ?? "[]") as [
      string,
      number,
    ][];
    for (const [entry, top] of stored) positions.set(entry, top);
  } catch {
    // Storage is blocked: positions last as long as the page does.
  }
}

function savePositions() {
  try {
    sessionStorage.setItem(STORE, JSON.stringify([...positions]));
  } catch {
    // As above.
  }
}

/** False when the page was opened afresh, even if this tab has shown the same URL before. */
function isReturning() {
  const [navigation] = performance.getEntriesByType(
    "navigation",
  ) as PerformanceNavigationTiming[];
  return navigation?.type === "reload" || navigation?.type === "back_forward";
}

function focusQuietly(element: HTMLElement | null) {
  if (!element) return;
  element.tabIndex = -1;
  element.focus({ preventScroll: true });
}

/** The link in view that leads to `pathname`, which is the one a returning reader left by. */
function findLinkTo(pathname: string) {
  const links = document.querySelectorAll<HTMLElement>(`main a[href="${pathname}"]`);
  return [...links].find((link) => {
    const { top, bottom } = link.getBoundingClientRect();
    const inView = bottom > 0 && top < window.innerHeight;
    // The windows further back in the hero hold links too.
    // Safari before 17.4 can't tell, and then the first link in view is good enough.
    const visible = !("checkVisibility" in link) || link.checkVisibility();
    return inView && !link.closest("[inert]") && visible;
  });
}

/** The entry shown last. Not a ref, because this component is replaced with every page. */
let previous: { key: string; pathname: string } | undefined;
let current: string | undefined;

/** For the moment of leaving, when the last scroll may not have been reported yet. */
export function rememberPosition() {
  if (current) positions.set(current, window.scrollY);
}

/**
 * Keeps the head, scroll position and focus in step with the route. Rendered beside the page,
 * inside its Suspense boundary, so that all of it waits until there is a page to scroll.
 */
export function PageEffects({ onShown }: { onShown: (pathname: string) => void }) {
  const { pathname, hash, key } = useLocation();
  const action = useNavigationType();
  const entry = `${key} ${pathname}${hash}`;

  useEffect(() => {
    // Take over scroll restoration while the app is running, but hand it back on the way
    // out, so the browser can place a reloaded page before this script has started.
    const leave = () => {
      history.scrollRestoration = "auto";
      rememberPosition();
      savePositions();
    };
    const enter = () => {
      history.scrollRestoration = "manual";
    };
    enter();
    window.addEventListener("pagehide", leave);
    window.addEventListener("pageshow", enter);
    return () => {
      window.removeEventListener("pagehide", leave);
      window.removeEventListener("pageshow", enter);
    };
  }, []);

  useEffect(() => onShown(pathname), [onShown, pathname]);

  // A layout effect, because the listener has to be gone before the next page scrolls to its top.
  useIsomorphicLayoutEffect(() => {
    current = entry;
    const remember = () => positions.set(entry, window.scrollY);
    window.addEventListener("scroll", remember, { passive: true });
    return () => window.removeEventListener("scroll", remember);
  }, [entry]);

  useIsomorphicLayoutEffect(() => {
    const last = previous;
    if (last?.key === key && last.pathname === pathname) return;
    previous = { key, pathname };
    if (!last) loadPositions();

    const newPage = last?.pathname !== pathname;
    const goingBack = last ? action === "POP" : isReturning();
    const saved = goingBack ? positions.get(entry) : undefined;
    const target = hash ? document.getElementById(hash.slice(1)) : null;

    // Only links within a page glide. As a CSS rule this would also slow down keyboard focus,
    // and a page change in the middle of it would start in the wrong place.
    const behavior = newPage || prefersReducedMotion() ? "instant" : "smooth";

    if (saved !== undefined) {
      window.scrollTo({ top: saved, behavior: "instant" });
    } else if (target) {
      target.scrollIntoView({ behavior });
    } else if (last) {
      window.scrollTo({ top: 0, behavior });
    }

    if (!last) return;
    if (newPage) applyHead(getMeta(pathname));
    // Focus follows the view, so that Tab continues from here and screen readers announce the
    // page or section through its heading.
    const origin = saved !== undefined && newPage && findLinkTo(last.pathname);
    if (origin) origin.focus({ preventScroll: true });
    else if (target) focusQuietly(target.querySelector("h2") ?? target);
    else if (newPage) focusQuietly(document.querySelector("main h1"));
  }, [pathname, hash, key, action, entry]);

  return null;
}
