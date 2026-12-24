# Phase 2: visual redesign

Everything is local and uncommitted. Screenshots: [before](before/) is the end of Phase 1, [after](after/) is the final build, under the same file names, so they compare one to one. The background has its own document: [BACKGROUND.md](BACKGROUND.md).

## Direction

I looked at 22 sites, among them Linear, Vercel, Raycast, Supabase, Stripe, PlanetScale, Railway, Clerk, Attio and Liveblocks. Three things separated them from the Phase 1 site: headlines of 40 to 64 px instead of oversized type, many surface levels close to each other in tone, and line work that frames or connects something. Nothing was copied from them.

I built three directions as pages and compared them in the browser ([concepts](concepts/)):

- **A, the board.** The site as a circuit board. **Chosen**: it is specific to an engineer, it ties the monogram, background and projects into one idea, and it works in light and dark.
- **B, the studio.** Calm and image-led. Handsome, but it could belong to anyone.
- **C, the field.** A generative line field. It moved well but had no reason to be there.

## What changed

| Area | Now |
| --- | --- |
| Hero | "Engineering software. Designing experiences." at up to 58 px, beside a stack of three real product windows. The monogram is wired to the window |
| Project selector | Logo tabs under the window. Arrow keys, Home and End work, clicking a window behind selects it, nothing moves by itself and the layout doesn't shift |
| Monogram | Drawn by the board's own lines in the hero and contact sections, small and solid in the header, footer and browser tab |
| Type | Instrument Sans, with Martian Mono for short labels only. Both open source, 51 KB together |
| Featured projects | Each on its own board: Applictus blue with the reasoning panel over the dashboard, GiftPerch green and gold with its tour and phone view, StateStats teal with the interactive map on a projected grid |
| More projects | A gallery of seven cards in uneven rows, and compact rows on phones |
| Experience | A timeline that the board's rail runs through. The employer reads VirtusHQ |
| Expertise | Choose a tool and lines run to every job and project that used it. No ratings |
| About | Portrait first, with the two personal photos small beneath the text |
| Contact | One panel: email, copy button, résumé, profiles |
| Other pages | All ten project pages, the résumé (screen and print) and the 404 page use the same system |

Hero copy: "Full-stack software engineer building web and mobile applications, with a focus on thoughtful interfaces and reliable systems."

**Motion.** The gold lines draw in once, signals travel along the lanes, the light leans toward a mouse, windows change places in the hero, and a project's window carries over to its page where the browser supports it. No scroll hijacking and no uniform fade-ins. Reduced motion turns all of it off, also when switched on mid-visit.

**Phones.** The hero, menu, project cards and expertise picker have their own layouts. Checked from 320 to 2560 px wide, and in landscape.

## Reviews and what they changed

Three independent reviewers looked at the running site.

- **Art direction, 12 findings.** Blurry crops, an empty Road Segmentation page, light traces that vanished on diagonals, uneven galleries, plain project pages, a hero that repeated the first project. All addressed; the hero now opens on StateStats.
- **Usability and accessibility, 10 findings.** The most serious: "Skip to content" printed over the résumé, and choosing a tool on a phone made the page jump away from your finger. All fixed. I also shortened the phone project list, which they suggested.
- **Engineering, 12 findings.** The most serious: with exactly seven lines only one ever lit up, late fonts could restore an old wiring plan, and the pointer light was expensive. All fixed, with new tests for the first two and for the motion setting. A window dragged between screens of different density may still blur slightly.

My own final checks found two more: reserved space for the interactive parts was wrong on wide screens, which broke the position after Back, and hidden hero windows slowed the first load on phones. Both are fixed.

## Tests and measurements

- **89 browser tests pass, 3 are skipped** because they apply only to the phone run, where they pass. They cover routes, navigation, Back and Forward, theme, all interactive parts, keyboard use, reduced motion, accessibility rules, contact links, search metadata and the background. Type check, lint, formatting and the production build pass.
- **Browsers.** Tested in Chrome only. Firefox and WebKit are not installed here, and I didn't download them. No real phone and no real screen reader was used.

Lighthouse on this machine (simulated phone, median of three for the home page). Lab results, not real-world Core Web Vitals:

| Page | Performance | Largest paint | Layout shift | Transfer |
| --- | --- | --- | --- | --- |
| Home, phone, Phase 1 | 97 | 2.4 to 2.5 s | 0 | 289 KiB |
| Home, phone | 93 | 3.0 s | 0 | 358 KiB |
| Home, desktop | 100 | 0.7 s | 0 | 384 KiB |
| Applictus, phone | 95 | 2.4 s | 0 | 237 KiB |
| GiftPerch, phone | 96 | 2.6 s | 0 | 282 KiB |
| Résumé, phone | 99 | 2.0 s | 0 | 170 KiB |

Accessibility, best practices and SEO are 100 on all of them. The home page is a little slower on phones than after Phase 1, because a real product window now sits in the first view. After these runs I changed only the spoken name of the hero links.

## Limits

- Several older project screenshots are small originals. They are shown near their real size to stay sharp.
- GiftPerch's calendar and chat screens come from an earlier release and are labeled so. Two of its other screenshots contain personal photos, so I left them out.

## For you to decide

1. **The résumé PDF.** It says "Virtus" where the site says VirtusHQ, lists React and Next.js for Applictus (the code is vanilla JavaScript), and shows your phone number. I didn't change it.
2. **Found in your other projects, not changed.** SentinelAuth logs passwords in plain text and has `web/.env.local` committed. StateStats labels income as inflation-adjusted, though the data isn't; this site doesn't repeat that claim. In Applictus, interview emails score 88 and can't replace "Applied" at 90.
3. **StateStats opens the hero** because a map reads at a glance. The order is one line in `src/sections/Hero.tsx`.

## Opening it again

```powershell
npm run preview
```

This serves the finished build at http://localhost:4173. Stop it before you run `npm run build` or `npm test`: on Windows it can hold files the build needs to replace.
