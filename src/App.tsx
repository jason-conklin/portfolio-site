import { Suspense, useState, type MouseEvent } from "react";
import { useLocation } from "react-router";

import { LoadBoundary } from "@/app/LoadBoundary";
import { PageEffects } from "@/app/PageEffects";
import { AppRoutes } from "@/app/routes";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

/** Moves without changing the URL, so Back still leaves the page. */
function skipToContent(event: MouseEvent) {
  event.preventDefault();
  const main = document.getElementById("main");
  main?.focus({ preventScroll: true });
  main?.scrollIntoView({ behavior: "instant" });
}

export function App() {
  const { pathname } = useLocation();
  // Differs from the URL while the code of the next page is still loading.
  const [shownPath, setShownPath] = useState<string>();

  return (
    <>
      <a href="#main" className="skip-link" onClick={skipToContent}>
        Skip to content
      </a>
      <SiteHeader shownPath={shownPath} />
      <main id="main" tabIndex={-1}>
        <LoadBoundary key={pathname}>
          <Suspense fallback={<div className="min-h-screen" />}>
            <AppRoutes />
            <PageEffects onShown={setShownPath} />
          </Suspense>
        </LoadBoundary>
      </main>
      <SiteFooter />
    </>
  );
}
