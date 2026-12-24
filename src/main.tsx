import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";

import { App } from "@/App";
import { currentAddress } from "@/app/address";
import { applyHead, getMeta } from "@/app/meta";
import { preloadAll, preloadPath } from "@/app/routes";
import "@/styles/index.css";

const container = document.getElementById("root");
if (!container) throw new Error("Missing #root element");

history.replaceState(history.state, "", currentAddress(window.location));
const path = window.location.pathname;
// The prerenderer records which path each HTML file was built for. The host answers unknown
// URLs with the home page, so only hydrate when the markup really belongs to this URL.
const isPrerendered = document.documentElement.dataset.path === path;

// Without `useTransitions={false}` the router defers its update past the end of a view
// transition's callback, and the browser would animate the old page into itself.
const app = (
  <StrictMode>
    <BrowserRouter useTransitions={false}>
      <App />
    </BrowserRouter>
  </StrictMode>
);

function start(root: HTMLElement) {
  if (isPrerendered) {
    hydrateRoot(root, app);
  } else {
    root.replaceChildren();
    applyHead(getMeta(path));
    createRoot(root).render(app);
  }
  delete document.documentElement.dataset.wait;

  // The other pages are a few kilobytes each. Having them makes every later click instant, and
  // keeps an open tab working after a deploy has replaced the files.
  const loadRest = () => setTimeout(() => void preloadAll().catch(() => {}), 1500);
  if (document.readyState === "complete") loadRest();
  else window.addEventListener("load", loadRest, { once: true });
}

// Not a top-level await: page chunks import from this one, so awaiting them here would deadlock.
void preloadPath(path).then(
  () => start(container),
  () => {
    // This page's code is missing. If the right page is already there, prerendered, it can
    // still be read. Otherwise start anyway, and let LoadBoundary reload or explain.
    if (!isPrerendered) start(container);
  },
);
