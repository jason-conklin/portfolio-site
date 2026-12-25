# jasonconklin.dev

The portfolio of Jason Conklin. React, TypeScript, Vite and Tailwind CSS, prerendered to static HTML and hosted on Render.

## Run it

```bash
npm ci
npm run dev        # http://localhost:5173
```

| Command                             | What it does                                                                                                        |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `npm run build`                     | Type-checks, builds, then prerenders every page into `dist/`                                                        |
| `npm run preview`                   | Serves `dist/` at http://localhost:4173                                                                             |
| `npm test`                          | Builds, then runs the browser tests in your installed Chrome                                                        |
| `npm run test:browsers`             | The same tests in Firefox and WebKit, the engine of Safari. Run `npx playwright install firefox webkit` once before |
| `npm run lint`, `npm run typecheck` | Static checks                                                                                                       |
| `npm run media`                     | Creates web-sized images from `media/source` (only needed when images change)                                       |

## Change something

| To change                               | Edit                                                                                                      |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| A project, its case study or its colors | `src/content/projects.ts`                                                                                 |
| Jobs and education on the home page     | `src/content/experience.ts`                                                                               |
| Email, links, navigation                | `src/content/site.ts`                                                                                     |
| The tools list                          | `src/content/tools.ts` (which project uses what is set by `uses` on each project and job)                 |
| The résumé PDF                          | Replace `src/assets/jason-conklin-resume.pdf`, keeping its name. The résumé page shows the file itself.   |
| An image                                | Add the original to `media/source`, list it in `scripts/build-media.mjs`, run `npm run media`             |
| The StateStats map's numbers            | Run `node scripts/build-statestats.mjs`, which copies the app's public data into `src/content/statestats` |
| Colors, type sizes, timing              | `src/styles/tokens.css`                                                                                   |

Adding a project to `projects.ts` gives it a page, a sitemap entry, metadata and a place in the index.

## How it fits together

```
src/
  app/         routes, old addresses, page metadata, theme, scroll and focus handling
  content/     everything the site says, typed
  board/       the animated circuit board behind every section
  components/  shared pieces (header, footer, pictures, image viewer)
  stage/       the rotating product windows at the top of the home page
  sections/    the home page, top to bottom
  demos/       interactive explanations, loaded when they come near the screen
  pages/       one component per route
  styles/      tokens first, then one file per area, print and high contrast last
scripts/
  prerender.mjs     writes dist/<route>/index.html, sitemap.xml and robots.txt
  build-media.mjs   creates responsive images
  build-statestats.mjs  refreshes the map's data
media/source/       original images, never shipped
```

Each prerendered file records the path it was made for. If the host answers an unknown URL with the home page, the app notices the mismatch and renders the right page (or the 404) instead of hydrating the wrong one.

## The board

The background is drawn from the layout, not from an image. Elements that wiring should reach carry a `data-anchor`. A plan in `src/board/plans.ts` receives their measured positions and returns routes, `route.ts` turns those into bundles of parallel lanes, and `Board.tsx` draws them as SVG. `signals.ts` runs the moving light on a canvas over each animated board, only while that board is on screen and the tab is visible, and not at all under reduced motion.

| To change                     | Edit                                               |
| ----------------------------- | -------------------------------------------------- |
| Where wires run in a section  | its plan in `src/board/plans.ts`                   |
| How often signals appear      | `every` (milliseconds) on that section's `<Board>` |
| Copper, trace and hole colors | the trace tokens in `src/styles/tokens.css`        |
| Turn it off for a section     | remove its `<Board>`; nothing else depends on it   |

## Credits

- [Instrument Sans](https://github.com/Instrument/instrument-sans) and [Martian Mono](https://github.com/evilmartians/mono), subset, under the SIL Open Font License 1.1 (see `src/assets/fonts/`).
- Map data: Census Bureau, BLS, NOAA and USGS, via [statestats.us](https://statestats.us). Each metric names its own source under the picker. State outlines: [us-atlas](https://github.com/topojson/us-atlas).
- The VirtusHQ, MicoByte and NJIT logos belong to those organizations.
- Metric icons: [Lucide](https://lucide.dev), under the ISC License.

See [DEPLOY.md](DEPLOY.md) for hosting.
