# Deploying on Render

The site is a Render **Static Site**.

- **Build command**: `npm ci && npm run build`
- **Publish directory**: `dist`

`npm run build` type-checks, builds, prerenders each page to `dist/<route>/index.html`, and writes `sitemap.xml` and `robots.txt`. The production address used in canonical links and the sitemap is `site.url` in `src/content/site.ts`.

## Rewrite rules

These are set in the Render dashboard: open the static site, then **Redirects/Rewrites**. Nothing in the repository sets them (see [render.yaml](#why-there-is-no-renderyaml)).

Render serves a file that exists before it applies rules. `/work/applictus/` therefore gets its own HTML, but `/work/applictus`, without the slash, doesn't count as existing and falls through to `/*`: checked on the live site on December 24, 2026. Visitors still see the right page once the app has started, but link previews and crawlers that don't run JavaScript get the home page's title and picture. Canonical links and the sitemap use the address with the slash. Links that people copy from the address bar don't have it, and need these rules.

### Step 1: every page answers with its own HTML

Add these **above** the existing `/*` rule. The first rule that matches wins.

| Source                            | Destination                           | Action  |
| --------------------------------- | ------------------------------------- | ------- |
| `/resume`                         | `/resume/index.html`                  | Rewrite |
| `/work/applictus`                 | `/work/applictus/index.html`          | Rewrite |
| `/work/giftperch`                 | `/work/giftperch/index.html`          | Rewrite |
| `/work/statestats`                | `/work/statestats/index.html`         | Rewrite |
| `/work/sentinelauth`              | `/work/sentinelauth/index.html`       | Rewrite |
| `/work/flowguard`                 | `/work/flowguard/index.html`          | Rewrite |
| `/work/autoscale-cirm`            | `/work/autoscale-cirm/index.html`     | Rewrite |
| `/work/ai-interview-coach`        | `/work/ai-interview-coach/index.html` | Rewrite |
| `/work/kanji-gator`               | `/work/kanji-gator/index.html`        | Rewrite |
| `/work/coveytown-poker`           | `/work/coveytown-poker/index.html`    | Rewrite |
| `/work/road-segmentation`         | `/work/road-segmentation/index.html`  | Rewrite |
| `/*` (exists already, stays last) | `/index.html`                         | Rewrite |

A new project needs a line of its own. Then check that a page arrives with its own title, not the home page's:

```bash
curl -s https://jasonconklin.dev/work/applictus | grep -o "<title>[^<]*"
curl -s https://jasonconklin.dev/resume | grep -o "<title>[^<]*"
```

### Step 2: unknown addresses get a real 404 (optional)

With `/*` in place, an unknown address shows the 404 page, but is sent with status 200 and the home page's HTML, and only marked `noindex` by the app. To send status 404, first add the addresses of the previous site, which the app still redirects:

| Source                               | Destination                          | Action  |
| ------------------------------------ | ------------------------------------ | ------- |
| `/projects`                          | `/index.html`                        | Rewrite |
| `/work`                              | `/index.html`                        | Rewrite |
| `/about`                             | `/index.html`                        | Rewrite |
| `/skills`                            | `/index.html`                        | Rewrite |
| `/contact`                           | `/index.html`                        | Rewrite |
| `/work/giftperch-recipient-profiles` | `/work/giftperch/index.html`         | Rewrite |
| `/work/statestats-data-explorer`     | `/work/statestats/index.html`        | Rewrite |
| `/work/sentinelauth-access-control`  | `/work/sentinelauth/index.html`      | Rewrite |
| `/work/flowguard-monitor`            | `/work/flowguard/index.html`         | Rewrite |
| `/work/road-segmentation-sam`        | `/work/road-segmentation/index.html` | Rewrite |

Then delete the `/*` rule and check:

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://jasonconklin.dev/nope       # 404
curl -s https://jasonconklin.dev/nope | grep -o "<title>[^<]*"                 # Page not found
curl -s -o /dev/null -w "%{http_code}\n" https://jasonconklin.dev/projects   # 200
```

Render's documentation doesn't mention `404.html`, but the live site already answers missing files such as `/nope.png` with it, and with status 404. If `/nope` shows anything else, add `/*` to `/index.html` again: that is the state after step 1.

## Caching (recommended)

File names under `assets/` change whenever their content does, so browsers can keep them for good. Render's default makes browsers ask again on every visit. In the dashboard, under **Headers**, add:

| Path        | Name            | Value                                 |
| ----------- | --------------- | ------------------------------------- |
| `/assets/*` | `Cache-Control` | `public, max-age=31536000, immutable` |

The résumé is the exception: it is always at `/jason-conklin-resume.pdf`, so that links to it and tabs left open keep working after an update. It is outside `assets/`, so the rule above doesn't touch it. After a deploy, check that it arrives as a PDF and not as the home page:

```bash
curl -sI https://jasonconklin.dev/jason-conklin-resume.pdf | grep -i content-type
```

To check the caching rule, look at any script the home page loads:

```bash
curl -sI "https://jasonconklin.dev$(curl -s https://jasonconklin.dev/ | grep -oE '/assets/[^"]+\.js' | head -1)" | grep -i cache-control
```

## Why there is no render.yaml

Render can read rules and headers from a `render.yaml` file, but only for services that belong to a Blueprint. This one was set up in the dashboard. Moving it means that every setting has to be in the file, because what is missing falls back to a default, and that later changes in the dashboard are overwritten. For a handful of rules the dashboard is the smaller risk.
