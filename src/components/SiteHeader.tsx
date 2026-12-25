import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation } from "react-router";

import { useTheme } from "@/app/theme";
import { Board } from "@/board/Board";
import { railPlan } from "@/board/plans";
import { AppLink } from "@/components/AppLink";
import { ExternalLink } from "@/components/ExternalLink";
import { Icon } from "@/components/Icon";
import { Mark } from "@/components/Letters";
import { navigation, site } from "@/content/site";

/** The last section to pass the upper third of the screen, on the home page. */
function useCurrentSection(shownPath?: string) {
  const [current, setCurrent] = useState<string>();

  useEffect(() => {
    setCurrent(undefined);
    if (shownPath !== "/") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entered = entries.find((entry) => entry.isIntersecting);
        if (entered) setCurrent(entered.target.id);
      },
      { rootMargin: "-33% 0px -66% 0px" },
    );
    for (const id of ["home", ...navigation.map(({ section }) => section)]) {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [shownPath]);

  return current;
}

const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

/** A signal on the header's lower edge that travels to whichever link is current. */
function NavSignal({ current }: { current?: string }) {
  const signal = useRef<HTMLSpanElement>(null);
  const [on, setOn] = useState(false);
  const last = useRef<string>();

  useIsomorphicLayoutEffect(() => {
    const place = () => {
      const link =
        signal.current?.parentElement?.querySelector<HTMLElement>("[aria-current]");
      setOn(Boolean(link));
      const from = last.current;
      last.current = link ? current : undefined;
      if (!link || !signal.current) return; // It fades where it is.
      // It travels between links, and appears in place when there was none before.
      if (from !== current) signal.current.toggleAttribute("data-travels", Boolean(from));
      signal.current.style.setProperty("--from", `${link.offsetLeft + 14}px`);
      signal.current.style.setProperty("--span", String(link.offsetWidth - 28));
    };
    place();
    void document.fonts.ready.then(place);
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [current]);

  return <span ref={signal} className="nav-signal" data-on={on || undefined} />;
}

function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <button
      type="button"
      className="icon-button"
      onClick={toggle}
      aria-label={theme === "dark" ? "Use light theme" : "Use dark theme"}
    >
      <Icon name={theme === "dark" ? "sun" : "moon"} />
    </button>
  );
}

export function SiteHeader({ shownPath }: { shownPath?: string }) {
  const { pathname } = useLocation();
  const section = useCurrentSection(shownPath);
  const menu = useRef<HTMLDialogElement>(null);
  const closeMenu = () => menu.current?.close();
  // The address decides, and sections only count on the home page: while the page changes, the
  // last section is still known for a moment. So there is never more than one current item.
  const current =
    pathname === "/" ? section : pathname === "/resume" ? "resume" : undefined;

  useEffect(() => {
    // The menu only exists on small screens; don't leave it open after rotating or resizing.
    const wide = window.matchMedia("(min-width: 60rem)");
    wide.addEventListener("change", closeMenu);
    return () => wide.removeEventListener("change", closeMenu);
  }, []);

  // Back and forward change the page without a click inside the menu.
  useEffect(closeMenu, [pathname]);

  const home = (
    <AppLink
      to="/"
      onClick={closeMenu}
      className="inline-flex min-h-[2.75rem] items-center gap-3 font-[550] tracking-[-0.01em]"
      aria-label={`${site.name}, home`}
    >
      <Mark />
      <span aria-hidden="true" className="[@media(max-width:17rem)]:hidden">
        {site.name}
      </span>
    </AppLink>
  );

  return (
    <header className="site-header">
      <div className="page flex h-[var(--header)] items-center justify-between">
        {home}

        <div className="hidden items-center gap-2 nav:flex">
          <nav aria-label="Main" className="relative flex items-center">
            {navigation.map(({ label, section }) => (
              <AppLink
                key={section}
                to={`/#${section}`}
                className="nav-link"
                aria-current={current === section ? "true" : undefined}
              >
                {label}
              </AppLink>
            ))}
            <AppLink
              to="/resume"
              className="nav-link"
              aria-current={current === "resume" ? "page" : undefined}
            >
              Résumé
            </AppLink>
            <NavSignal current={current} />
          </nav>
          <ThemeToggle />
          <AppLink to="/#contact" className="action ml-2 min-h-[2.4rem] px-4 py-1">
            Get in touch
          </AppLink>
        </div>

        <div className="-mr-3 flex shrink-0 items-center nav:hidden">
          <ThemeToggle />
          <button
            type="button"
            className="icon-button text-ink"
            aria-label="Open menu"
            aria-haspopup="dialog"
            onClick={(event) => {
              // Safari doesn't focus a clicked button, and closing returns the focus to it.
              event.currentTarget.focus();
              menu.current?.showModal();
            }}
          >
            <Icon name="menu" size={24} />
          </button>
        </div>
      </div>

      <dialog ref={menu} className="menu" aria-label="Menu">
        <div className="on-board min-h-full">
          <Board plan={railPlan} light={[0.7, 0.6]} every={1600} />
          <div className="page flex min-h-[100dvh] flex-col pb-8">
            <div className="flex h-[var(--header)] shrink-0 items-center justify-between">
              {home}
              <button
                type="button"
                className="icon-button -mr-3 text-ink"
                aria-label="Close menu"
                onClick={closeMenu}
              >
                <Icon name="close" size={24} />
              </button>
            </div>
            <nav
              aria-label="Menu"
              className="mt-4 border-t border-line"
              data-anchor="column"
            >
              <ul>
                {navigation.map(({ label, section }) => (
                  <li key={section}>
                    <AppLink
                      to={`/#${section}`}
                      onClick={closeMenu}
                      className="menu-link"
                      aria-current={current === section ? "true" : undefined}
                    >
                      {label}
                      <span className="contact-point" />
                    </AppLink>
                  </li>
                ))}
                <li>
                  <AppLink
                    to="/resume"
                    onClick={closeMenu}
                    className="menu-link"
                    aria-current={current === "resume" ? "page" : undefined}
                  >
                    Résumé
                    <span className="contact-point" />
                  </AppLink>
                </li>
              </ul>
            </nav>
            <div className="mt-auto grid gap-4 pt-8">
              <a href={`mailto:${site.email}`} className="action action--solid">
                <Icon name="mail" size={18} />
                {site.email}
              </a>
              <p className="flex flex-wrap gap-x-6 text-soft">
                {site.profiles.slice(0, 2).map(({ label, href }) => (
                  <ExternalLink
                    key={label}
                    href={href}
                    className="link inline-block py-2"
                  >
                    {label}
                  </ExternalLink>
                ))}
              </p>
            </div>
          </div>
        </div>
      </dialog>
    </header>
  );
}
