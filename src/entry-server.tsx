import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router";

import { App } from "@/App";
import { getMeta, indexedPaths, pageUrl, renderHead } from "@/app/meta";
import { preloadAll } from "@/app/routes";
import { site } from "@/content/site";

export { indexedPaths, pageUrl, site };

export async function render(path: string) {
  await preloadAll();
  const html = renderToString(
    <StrictMode>
      <StaticRouter location={path}>
        <App />
      </StaticRouter>
    </StrictMode>,
  );
  return { html, head: renderHead(getMeta(path)) };
}
