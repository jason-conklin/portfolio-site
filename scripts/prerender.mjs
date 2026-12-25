// Runs after `vite build`. Renders every public page to static HTML and writes the sitemap
// and robots.txt, so crawlers and link previews see real content.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const DIST = path.resolve("dist");
const SERVER = path.resolve("node_modules/.prerender");

const { render, indexedPaths, pageUrl, site } = await import(
  pathToFileURL(path.join(SERVER, "entry-server.js")).href
);
const template = await readFile(path.join(DIST, "index.html"), "utf8");

for (const marker of ['<html lang="en"', "<!--head-->", '<div id="root"></div>']) {
  if (!template.includes(marker)) throw new Error(`index.html is missing ${marker}`);
}

async function writePage(route, file) {
  const { html, head } = await render(route);
  const page = template
    .replace('<html lang="en"', () => `<html lang="en" data-path="${route}"`)
    .replace("<!--head-->", () => head)
    .replace('<div id="root"></div>', () => `<div id="root">${html}</div>`);
  const target = path.join(DIST, file);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, page);
}

for (const route of indexedPaths) {
  await writePage(route, route === "/" ? "index.html" : `${route.slice(1)}/index.html`);
}
await writePage("/404", "404.html");

const urls = indexedPaths
  .map((route) => `  <url><loc>${pageUrl(route)}</loc></url>`)
  .join("\n");
await writeFile(
  path.join(DIST, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
);
await writeFile(
  path.join(DIST, "robots.txt"),
  `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`,
);
await rm(SERVER, { recursive: true, force: true });

console.log(`Prerendered ${indexedPaths.length + 1} pages`);
