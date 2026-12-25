import type { ComponentProps, MouseEvent } from "react";
import { flushSync } from "react-dom";
import { Link, useLocation, useNavigate } from "react-router";

import { prefersReducedMotion } from "@/app/media-query";
import { rememberPosition } from "@/app/PageEffects";
import { preloadPath } from "@/app/routes";

type AppLinkProps = Omit<ComponentProps<typeof Link>, "to"> & { to: string };

/** Counts navigations, so that a page that loads slowly can't replace a later choice. */
let latest = 0;
if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => latest++);
}

/**
 * An internal link. It loads the next page's code first, then swaps pages inside a view
 * transition where the browser supports one and motion is welcome.
 */
export function AppLink({ to, onClick, ...props }: AppLinkProps) {
  const navigate = useNavigate();
  const { pathname: current } = useLocation();
  const pathname = to.split("#")[0] || "/";

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    const plainClick =
      event.button === 0 &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      !event.altKey;
    if (event.defaultPrevented || !plainClick) return;
    const turn = ++latest;
    if (pathname === current) return; // The router only has to scroll.

    event.preventDefault();
    const picture = event.currentTarget
      .closest("[data-project]")
      ?.querySelector<HTMLElement>("[data-shot]");
    const swap = () => {
      if (turn !== latest) return;
      // Stop a section link that is still gliding, or the next page would inherit the scroll.
      // Firefox ignores a jump to where it already is, hence the pixel there and back.
      const top = window.scrollY;
      window.scrollTo({ top: top + 1, behavior: "instant" });
      window.scrollTo({ top, behavior: "instant" });
      rememberPosition();
      if (!document.startViewTransition || prefersReducedMotion()) {
        void navigate(to);
        return;
      }
      // A project's picture is carried over to the top of its own page. See shell.css.
      const { dataset } = document.documentElement;
      if (picture && pathname.startsWith("/work/")) {
        picture.style.setProperty("view-transition-name", "shot");
      }
      const transition = document.startViewTransition(() => {
        if (turn !== latest) return;
        if (picture) dataset.morph = "";
        flushSync(() => void navigate(to));
      });
      transition.ready.catch(() => {}); // Skipped, because another one started.
      void transition.finished.finally(() => delete dataset.morph);
    };
    preloadPath(pathname).then(swap, () => {
      if (turn === latest) window.location.assign(to);
    });
  };

  return <Link to={to} onClick={handleClick} {...props} />;
}
