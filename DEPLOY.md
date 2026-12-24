# Deploying on Render

The site is a Render **Static Site**.

- **Build command**: `npm ci && npm run build`
- **Publish directory**: `dist`

`npm run build` type-checks, builds, prerenders each page to `dist/<route>/index.html`, and writes `sitemap.xml` and `robots.txt`. The production address used in canonical links and the sitemap is `site.url` in `src/content/site.ts`.

## Rewrite rule

Keep the existing rule under **Redirects/Rewrites**:

| Source | Destination   | Action  |
| ------ | ------------- | ------- |
| `/*`   | `/index.html` | Rewrite |

Render serves a file that exists before it applies rules. That should cover `/work/applictus` as well as `/work/applictus/`, but its documentation doesn't say so, which is why the check below matters. The rule covers old addresses (`/projects`, `/about`, `/contact`, `/skills`) and unknown ones, which the app then redirects or answers with its 404 page.

After a deploy, check that `https://jasonconklin.dev/work/applictus` arrives with its own title:

```bash
curl -s https://jasonconklin.dev/work/applictus | grep "<title>"
```

If that prints the home page's title, visitors still get the right page, but link previews and crawlers that don't run JavaScript won't. In that case add one rewrite per page above `/*`, for example `/work/applictus` to `/work/applictus/index.html`.

Because of the `/*` rule, unknown addresses show the 404 page but are sent with status 200 and marked `noindex`. For a real 404 status, replace the rule with rewrites for the old addresses only.

## Caching (recommended)

File names under `assets/` change whenever their content does, so browsers can keep them for good. Render's default makes browsers ask again on every visit. Under **Headers**, add:

| Path        | Name            | Value                                 |
| ----------- | --------------- | ------------------------------------- |
| `/assets/*` | `Cache-Control` | `public, max-age=31536000, immutable` |

The résumé is the exception: it is always at `/jason-conklin-resume.pdf`, so that links to it and tabs left open keep working after an update. It is outside `assets/`, so the rule above doesn't touch it. After a deploy, check that it arrives as a PDF and not as the home page:

```bash
curl -sI https://jasonconklin.dev/jason-conklin-resume.pdf | grep -i content-type
```
