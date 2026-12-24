import { useLocation } from "react-router";

import { prefersReducedMotion } from "@/app/media-query";
import { getMeta } from "@/app/meta";
import { AppLink } from "@/components/AppLink";
import { ExternalLink } from "@/components/ExternalLink";
import { Icon } from "@/components/Icon";
import { Mark } from "@/components/Letters";
import { site } from "@/content/site";

function backToTop() {
  document.getElementById("main")?.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "instant" : "smooth" });
}

export function SiteFooter() {
  const { pathname } = useLocation();
  // On the home page the contact section, just above, has the same links.
  const isHome = getMeta(pathname).path === "/";

  return (
    <footer className="site-footer">
      <div className="page flex flex-wrap items-center justify-between gap-x-10 gap-y-3 py-7">
        <p className="flex items-center gap-4">
          <Mark />
          <span>
            {site.name}. {site.location}.
          </span>
        </p>
        <div className="flex flex-wrap items-center gap-x-6">
          {!isHome && (
            <ul className="flex flex-wrap gap-x-6">
              <li>
                <a className="link inline-block py-3" href={`mailto:${site.email}`}>
                  Email
                </a>
              </li>
              {site.profiles.map(({ label, href }) => (
                <li key={label}>
                  <ExternalLink href={href} className="link inline-block py-3">
                    {label}
                  </ExternalLink>
                </li>
              ))}
              <li>
                <AppLink className="link inline-block py-3" to="/resume">
                  Résumé
                </AppLink>
              </li>
            </ul>
          )}
          <button type="button" className="action" onClick={backToTop}>
            Back to top
            <Icon name="up" size={16} />
          </button>
        </div>
      </div>
    </footer>
  );
}
