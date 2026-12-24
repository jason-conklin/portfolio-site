# Portfolio redesign: report

Everything here is local. Nothing was committed, pushed or deployed.

- [At a glance](#at-a-glance)
- [Audit of the previous site](#audit-of-the-previous-site)
- [Research](#research)
- [Concepts](#concepts)
- [Design](#design)
- [What changed, section by section](#what-changed-section-by-section)
- [Motion](#motion)
- [Engineering](#engineering)
- [Assets](#assets)
- [Accessibility](#accessibility)
- [Performance](#performance)
- [SEO](#seo)
- [Independent reviews](#independent-reviews)
- [Testing](#testing)
- [Limitations](#limitations)
- [Decisions for you](#decisions-for-you)
- [Git summary](#git-summary)

## At a glance

| | Before | After |
| --- | --- | --- |
| Lighthouse, mobile (performance / accessibility / best practices / SEO) | 58 / 99 / 100 / 100 | 97 / 100 / 100 / 100 |
| Lighthouse, desktop | 91 / 99 / 100 / 100 | 100 / 100 / 100 / 100 |
| Largest paint, mobile | 28.1 s | 2.5 s |
| First load, mobile | 5,626 KiB | 289 KiB |
| Main JavaScript | 528 kB (167.6 kB gzipped) | 221 kB (74.7 kB gzipped) |
| CSS | 90.6 kB (16.8 kB gzipped) | 31.6 kB (8.4 kB gzipped) |
| Pages with their own address and metadata | 1 | 12, plus a 404 |
| Automated tests | none | 74 |

These are lab results from one machine. They don't predict your real-world Core Web Vitals.

Screenshots: [before/](before/) and [after/](after/). To look at the site itself, run `npm run preview` after `npm run build` and open http://localhost:4173.

## Audit of the previous site

Measured on a local production build of commit `433ec56`. The live site served the same asset files.

| Problem | Why it mattered |
| --- | --- |
| Your current job at Virtus was missing | The most important line for a recruiter was only in the PDF |
| Project details opened in modals | No address to share, nothing for search engines, awkward on phones |
| The three live products appeared twice, in different sections | Repetition without new information |
| Mobile LCP of 28.1 s, 5.6 MB transferred | A 3.9 MB photo and full-size PNGs were sent to phones |
| Canonical links and sitemap pointed at a placeholder domain | Search engines were told the real pages lived elsewhere |
| The social preview image returned 404 | Shared links had no picture |
| Unknown addresses returned the home page | No 404 |
| An artificial loading screen, sections invisible until animated | Content waited for decoration |
| Glass cards, orange glow, small low-contrast capitals | It looked like many other templates |
| A 58 KB project card component, unused EmailJS and UI libraries | Hard to change, heavier than needed |

## Research

I looked at these sites for how they handle hierarchy, type, project presentation and motion. No code or assets were taken from any of them.

- Product companies: [Linear](https://linear.app), [Vercel](https://vercel.com), [Raycast](https://www.raycast.com), [Stripe](https://stripe.com), [Framer](https://www.framer.com), [Apple](https://www.apple.com), [Family](https://family.co), [Teenage Engineering](https://teenage.engineering)
- People: [Brittany Chiang](https://brittanychiang.com), [Rauno Freiberg](https://rauno.me), [Paco Coursey](https://paco.me), [Emil Kowalski](https://emilkowal.ski), [Lee Robinson](https://leerob.com), [Josh Comeau](https://www.joshwcomeau.com), [Jhey Tompkins](https://jhey.dev), [Anthony Fu](https://antfu.me)
- Galleries: [Mobbin](https://mobbin.com), [Awwwards](https://www.awwwards.com), [Siteinspire](https://www.siteinspire.com), [Godly](https://godly.website), [Minimal Gallery](https://minimal.gallery)
- What recruiters look for: [Underdog.io](https://underdog.io/blog/software-engineer-portfolio), [Intuit](https://www.intuit.com/blog/global-stories/software-engineer-portfolio/), [Dice](https://www.dice.com/career-advice/how-to-create-a-project-portfolio-that-will-actually-land-you-a-job)
- Browser support for the motion used: [Chrome on scroll-triggered animations](https://developer.chrome.com/blog/scroll-triggered-animations), [Firefox 159 scroll animations](https://infoq.com/news/2026/12/firefox-159-scroll-animations), [Interop 2026](https://webkit.org/blog/17818/announcing-interop-2026), [web.dev platform news](https://web.dev/blog/web-platform-03-2026)

Resend's site timed out and Lapa Ninja refused automated visits, so neither was used.

What I took from it:

- The best sites have one idea you remember, and everything else stays quiet.
- They show the real product, large, instead of describing it.
- Engineers' sites that hold attention let you try something.
- Recruiters want name, role, current job and proof within seconds, and a résumé one click away.

## Concepts

Four prototypes were built and compared at desktop and phone sizes. Pictures are in [concepts/](concepts/).

| Concept | Idea | Verdict |
| --- | --- | --- |
| A. Instrument | The page as a precise measuring tool | Clear, but close to many developer sites |
| B. Broadsheet | Large type, newspaper columns | Strong type, but the products came second |
| **C. Between the letters** | The J and C of your monogram are doors that part to show the work | **Chosen** |
| D. Studio bands | Full-width bands in each product's color | Best use of color, but no identity of its own |

C won because the memorable part is already yours. The logo becomes the way in, and what stands between the letters is always real work. It borrows D's rule that color belongs to the products, and B's discipline with type.

## Design

- **Color.** The interface is ink on cool grey (`#0c1a2b` on `#e9ecee`), or pale ink on deep navy (`#e6ebef` on `#0b1420`). Every other color belongs to a project and appears only with it.
- **Type.** One family, JC Sans, at two widths: slightly wide for headings, normal for text. It is a 42 KB subset of Mona Sans, renamed as its license requires.
- **Shape.** Square corners and solid blocks, taken from the letters. The slider handle is a small door.
- **Layout.** A 12-column feel without a visible grid. Three products get full-width chapters, each composed differently. The seven others are a list.
- **Tokens.** Color, type, spacing and timing live in `src/styles/tokens.css`. Tailwind reads them, so there is one source.

## What changed, section by section

| Section | Now |
| --- | --- |
| First screen | Name, role, current job, résumé and email, then the three products behind the doors. Tabs above the stage switch between them |
| Applictus, GiftPerch, StateStats | A chapter each, in its own color. StateStats is a working map, not a picture |
| Other projects | A compact list with previews on hover. Each has its own page |
| Project pages | Ten pages with their own address: facts, a large screenshot, the decisions behind it, known limits, more screens, next project |
| Demos | Applictus's confidence thresholds, GiftPerch's top-up loop and a StateStats chart, each driven by the rules in the public code |
| Experience | Virtus, MicoByte and NJIT, using your résumé's wording |
| Tools | What you used and where, instead of skill bars |
| About | Your own words, shortened, with two of your photos |
| Contact | The address in large type, a copy button, profiles. No form, so no service to maintain |
| Résumé | A readable, printable page beside the PDF |
| Footer | The letters close as you reach the end |
| 404 | "There's nothing behind this one", between the open letters |

**On phones** the first screen shrinks the letters until both still read as J and C. Screenshots are cropped to a readable part and pan in the viewer, the tools list folds away, and the menu is a full-screen dialog that also fits a phone on its side.

## Motion

| Moment | What moves | Why |
| --- | --- | --- |
| Opening | The letters part once, 0.7 s | Introduces the idea. The headline is readable from the first frame |
| Changing product | Doors shut, picture changes, doors open | Hides the swap, and waits for the image to be ready |
| Changing page | The new page opens from the middle | Same gesture, one meaning |
| Project images | Open from the center as they scroll in | Tied to scrolling, never blocks it |
| End of page | The letters close | Ending |

Only `transform` and `clip-path` move. With reduced motion everything appears in place. If scripts or a feature are missing, content is simply visible.

## Engineering

- **Prerendering.** `npm run build` writes 13 HTML pages, a sitemap and robots.txt. Pages can be read without JavaScript, and React takes over from the same markup.
- **Navigation.** The next page's code loads before the page changes. Back returns to the same scroll position and the same link. Old addresses (`/projects#slug`, `/?project=slug`, `/about` and so on) are rewritten once, before React starts.
- **Failure handling.** If a deploy has replaced files that an open tab still needs, the page reloads once, then explains itself.
- **Structure.** Content lives in `src/content`, one file per kind. Sections, pages, demos and shared components are separate. The README has a map.
- **Images.** `npm run media` builds every size from `media/source`. Deploys don't need it.

**Dependencies removed:** EmailJS (2 packages), framer-motion, Radix (4), class-variance-authority, clsx, tailwind-merge, lucide-react, react-helmet-async, tailwindcss-animate, ts-node, tsx and react-router-dom. Each was unused, or replaced by a few lines or a browser feature.

**Added:** react-router 7 (version 6 had security advisories). For development only: sharp (images), Playwright and axe-core (tests).

`npm audit` reports no vulnerabilities in what ships. The development tools have 10 (9 moderate, 1 critical), mainly in Vite 5's dev server. Fixing them means major upgrades to Vite and typescript-eslint, so I left that for a separate change.

## Assets

| Asset | Source |
| --- | --- |
| StateStats and GiftPerch screenshots | Captured from the live public sites. The GiftPerch calendar and chat are your older images |
| Applictus screenshots | Your public repository, run locally. I sent 16 made-up emails to its own inbound route and photographed what the parser produced. Nothing was edited |
| Other project images, photos | Already in your repository, cropped and compressed |
| Letters, icons, social image | Drawn for this site |
| JC Sans | Subset of [Mona Sans](https://github.com/github/mona-sans), SIL Open Font License 1.1 |
| Income data | U.S. Census Bureau ACS 1-year estimates, through StateStats |
| State outlines | [us-atlas](https://github.com/topojson/us-atlas) |

Shipped images went from about 24 MB to 5.5 MB across all sizes. A visitor downloads only the sizes their screen needs. Originals are in `media/source`, unused ones in `media/unused`.

## Accessibility

Target: WCAG 2.2 AA. Every page passes axe in both themes, at desktop and phone size. Checked by hand with real key presses:

- Focus order, visible focus on every background, focus after page changes and after Back
- Hero tabs, phone menu, image viewer and all four demos by keyboard, with spoken updates that wait until a slider settles
- 320 px width, 200% text, increased text spacing, reduced motion, high contrast in light and dark, JavaScript off
- The opening letters: CSS only, never trap focus, never hide text, and stay open with reduced motion

Not tested: real screen readers.

## Performance

Final build, Lighthouse on this machine:

| Page | Performance | FCP | LCP | TBT | CLS | Transfer |
| --- | --- | --- | --- | --- | --- | --- |
| Home, mobile | 97 | 1.5 s | 2.5 s | 10 ms | 0 | 289 KiB |
| Home, desktop | 100 | 0.4 s | 0.6 s | 0 ms | 0 | 398 KiB |
| Applictus, mobile | 98 | 1.5 s | 2.2 s | 0 ms | 0 | 173 KiB |
| Applictus, desktop | 100 | 0.4 s | 0.5 s | 0 ms | 0 | 237 KiB |
| Résumé, mobile | 99 | 1.4 s | 2.0 s | 0 ms | 0 | 147 KiB |

Accessibility, best practices and SEO are 100 on all five. After these runs I changed only the size of one button on the 404 page.

The font is one 42 KB file with matched fallback metrics, so text doesn't jump. No image is downloaded in two sizes. The other pages' code (about 5 KB) loads after the first page has settled. With the processor slowed four times, the opening kept every frame under 18 ms.

## SEO

Each page has its own title, description, canonical address, social tags and structured data. The sitemap lists the real addresses. The 404 page is marked `noindex`.

Two things depend on Render, and [DEPLOY.md](../DEPLOY.md) explains both: whether `/work/applictus` without a trailing slash gets its own HTML, and the 200 status on unknown addresses.

## Independent reviews

Two rounds. Reviewers saw the running site and the code but could not change anything. Fixes were checked by test, measurement or screenshot.

### Round 1

| Review | Findings | Outcome |
| --- | --- | --- |
| Visual and mobile | 14 | All applied, except that the Experience text is still résumé wording |
| Facts (about 250 statements) | 14 wrong, several overstated | Corrected in the copy. Open questions are listed below |
| Engineering | 15 | 13 fixed, two are hosting or repository choices |
| Accessibility | 14 | All fixed |

### Round 2, new reviewers

| Finding | Severity | Resolution |
| --- | --- | --- |
| On phones the J lost its hook and read as a 7 | High | Letters are sized from the screen width, so both stay whole |
| Applictus screenshots said "Not connected" under a pitch about email | High | Recaptured with a working inbox |
| The closing animation never ran | High | A clipping rule had made the footer its own scroll area. Fixed, with a test |
| The stage floated in the middle on short laptops | High | It now reaches the page margins |
| Headline broke after "a", taglines left single words | Medium | Fixed line breaks |
| The same Applictus screen appeared twice in a row | Medium | The chapter now leads with the reasoning behind one status |
| New Jersey's outline was invisible on the map | Medium | Double outline |
| Crops cut through headings | Medium | Recropped GiftPerch and Kanji Gator |
| Holes in project galleries | Medium | One phone now stands beside all wide screens |
| After Back, Tab jumped to the top | Medium | Focus returns to the link you left by. Tested |
| Missing page code on a full load left the site dead | Medium | Reloads once, then explains. Tested |
| StateStats page overflowed when its table opened on a phone | Medium | Fixed and tested |
| Map slider vanished in dark high contrast | Medium | Fixed, checked by screenshot |
| Applictus copy described screens users can't reach | Medium | Rewritten |
| Wrong or loose alt text on three images | Low | Rewritten |
| Case-study header order, uneven list rows, straight apostrophes, label baseline | Low | Fixed |
| "Try again" did nothing under a `#`, highlight lost after a slow load, double history entry, scroll handling after the browser's page cache | Low | Fixed |
| Font includes weights that aren't used | Low | Left. It costs little and rebuilding it adds risk |

While fixing these I found two more. Leaving a page while it was still gliding opened the next one partway down (fixed and tested). And the Applictus page overstated its confidence rules: the 0.90 and 0.70 thresholds belong to the Gmail version's status engine, while forwarded mail follows a simpler rule. The page now says so.

## Testing

- 74 Playwright tests against the production build, on desktop and phone: all pages in both themes, old addresses, navigation, demos, viewer, menu, no-JavaScript, reduced motion
- 17 screen sizes from 320 to 2560 px, plus landscape: no sideways scrolling
- Type check, ESLint and Prettier clean
- A clean `npm ci` and build in an empty folder produces the same set of files
- External links answer, except LinkedIn, which blocks automated checks

## Limitations

- **Chrome only.** Firefox and Safari engines aren't installed here and I didn't download them. The newer CSS has fallbacks, but please look at the site in Safari.
- Chrome's phone emulation is not a real phone.
- `design-review/concepts` shows prototypes, not the final design.

## Decisions for you

**Before publishing**

1. Are you happy to name Virtus and describe that work? The wording comes from your résumé.
2. Are the lead roles right? "Frontend lead" (Kanji Gator) and "team lead" (CoveyTown) come only from your old site.
3. Does production GiftPerch still run the repeat-checking loop? Its code calls that path legacy when `GIFTPERCH_CATALOG_FIRST_RECOMMENDATIONS` is on.
4. Is the road mask your pipeline's output? It matches a file that may be the dataset's reference label, so the caption is now neutral.
5. Your résumé PDF says Applictus uses React and Next.js, but the repository has plain HTML, CSS and JavaScript. The PDF also shows your phone number and town.

**When you have time**

6. The Experience section needs two or three concrete things you built at Virtus and MicoByte.
7. IncidentTracker and your portrait photo are left out. The Instagram link stays.
8. `.env` is tracked in Git and no longer used. Consider `git rm --cached .env`, and disabling the EmailJS template.
9. `media/` (about 21 MB) and `design-review/` (about 36 MB) aren't ignored. Decide whether to commit them.

**Noticed in your other projects (nothing was changed there)**

- **Applictus:** an ordinary interview invitation scores 88 and can't replace an "Applied" status scored 90, so the dashboard stays on "Applied". The one offer email I tried was read as a confirmation.
- **Applictus:** four email addresses are hard-coded in `server/src/app.js`, line 297.
- **SentinelAuth:** `update_user` writes new passwords in plain text to the audit log, and `web/.env.local` is committed.
- **StateStats:** income is labelled as adjusted for inflation, but it isn't.

## Git summary

- Branch `main`, still at `433ec56`, level with `origin/main`. No commits, stashes or staged changes.
- 116 tracked files changed or removed: 2,375 lines added, 11,169 removed. The new files are not in that count.
- **New:** `src/app`, `src/components`, `src/content`, `src/demos`, `src/sections` and `src/styles` (new files in each), `src/entry-server.tsx`, `scripts/build-media.mjs`, `scripts/prerender.mjs`, `tests/`, icons and social image in `public/`.
- **Rewritten:** `src/App.tsx`, `src/main.tsx`, `src/pages`, `index.html`, `README.md`, `DEPLOY.md`, build configuration.
- **Removed:** old components, `src/data`, original images in `src/assets` (moved to `media/`), `scripts/generate-static-assets.ts`.
- **Generated:** `src/assets/media` and `src/content/media.json`, from `npm run media`.
- A copy of the work from before the last round is outside the project, in `C:\Users\jason\portfolio-snapshots`.
