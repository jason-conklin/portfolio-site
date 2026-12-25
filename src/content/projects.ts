import type { MediaName } from "./media";
import type { ToolId } from "./tools";

/** Interactive pieces a case study section can embed. See src/demos. */
export type DemoName = "confidence-gate" | "top-up-loop" | "indexed-chart";

export interface Shot {
  media: MediaName;
  alt: string;
  caption: string;
  phone?: boolean;
  /** The part to keep in view when the image is cropped, as an object-position. */
  focus?: string;
  /** Readable uncropped on a phone. */
  whole?: boolean;
  /** The proportions of the part a phone shows, when a square would cut off what matters. */
  crop?: number;
  /** A lead that is never cropped on wider screens, however low the window is. */
  full?: boolean;
}

export interface CaseSection {
  heading: string;
  body: readonly string[];
  demo?: DemoName;
  /** Screens that show what the text describes. */
  figures?: readonly Shot[];
}

export interface Project {
  slug: string;
  /** Slugs this project used on the previous site. They redirect here. */
  aliases?: readonly string[];
  /** What kind of thing it is, in two or three words. */
  category: string;
  name: string;
  tagline: string;
  summary: string;
  year: string;
  role: string;
  status: string;
  liveUrl?: string;
  repoUrl?: string;
  repoNote?: string;
  /** The hue of the project's board, and its accent on dark and on light (4.5:1 or better). */
  color: { mask: string; dark: string; light: string };
  uses: readonly ToolId[];
  stack: string;
  lead: Shot;
  /** The picture on the project's card, when the lead is too detailed at that size. */
  preview?: MediaName;
  sections: readonly CaseSection[];
  highlights?: readonly string[];
  limits?: readonly string[];
  gallery: readonly Shot[];
}

const repo = (name: string) => `https://github.com/jason-conklin/${name}`;

export const flagships = [
  {
    slug: "applictus",
    category: "Productivity",
    name: "Applictus",
    tagline: "A job application tracker that fills itself in from your email.",
    summary:
      "Forward your job mail and Applictus sorts confirmations, interviews, offers and rejections into one dashboard, with the reasoning behind every status.",
    year: "2026 to present",
    role: "Solo: design, frontend, backend, deployment",
    status: "Live",
    liveUrl: "https://applictus.com",
    repoUrl: repo("applictus"),
    color: { mask: "#2f5fd0", dark: "#8fb0ff", light: "#234fa8" },
    uses: [
      "javascript",
      "sql",
      "node",
      "express",
      "postgres",
      "supabase",
      "tests",
      "vercel",
    ],
    stack:
      "Node.js, Express, PostgreSQL (Supabase), Google sign-in, Postmark inbound email, Vercel",
    lead: {
      media: "applictus-dashboard",
      alt: "Applictus dashboard: counts for tracked, applied, interviews, offers and rejected, above a table of applications with a status on each row.",
      caption:
        "The dashboard, running locally. The emails are made up; the app’s own parser read them and filled in the table.",
    },
    sections: [
      {
        heading: "The problem",
        body: [
          "Every application produces a trail of email: a confirmation, maybe an interview request, often a rejection weeks later. A spreadsheet can hold all that, but only if you keep filling it in.",
          "Applictus reads the trail instead. Each message is classified, matched to an application, and turned into a status with a timeline behind it.",
        ],
      },
      {
        heading: "Deciding when to be sure",
        body: [
          "The hard part isn’t reading an email. It’s deciding what to do when the classifier is only fairly sure. Quietly marking someone rejected on a guess is worse than doing nothing.",
          "So every inference carries a confidence score, and the status engine lets the score decide who acts. At 0.90 or above Applictus applies the status itself. From 0.70 it only suggests, and the person confirms. Below that, the status stays put. A rejection is locked once set, and an offer can only be replaced by an equally confident rejection. The user can override either.",
          "I built that engine for the first version, which read Gmail directly. Forwarded mail follows a simpler rule: a new status replaces an old one only if the parser is surer of it.",
        ],
        demo: "confidence-gate",
      },
      {
        heading: "Asking for less access",
        body: [
          "The first version connected to Gmail through OAuth and scanned the inbox. For the people who use it, the current one doesn’t touch it. Each user gets a private forwarding address, mail arrives through a Postmark webhook, and Google is used only for sign-in: identity scopes, nothing from the mailbox.",
          "For them, Applictus only sees the mail they choose to forward.",
        ],
      },
      {
        heading: "Keeping the awkward cases visible",
        body: [
          "Mail that can’t be matched with confidence isn’t forced into the nearest application. It’s kept aside as unsorted instead of changing a status. Applications can also be added, edited and archived by hand.",
          "The status engine also notices silence. After 21 quiet days it suggests marking an application as ghosted, and it only ever suggests.",
        ],
      },
    ],
    limits: [
      "Conservative filtering can miss some job-related email.",
      "Setup still depends on how each mailbox provider handles forwarding.",
    ],
    gallery: [
      {
        media: "applictus-detail",
        focus: "right top",
        alt: "Side panel for one application showing its details, status reasoning, and a timeline of detected emails with the phrase that triggered each one.",
        caption:
          "An application’s timeline lists each detected email, with the phrase that triggered it.",
      },
      {
        media: "applictus-phone",
        alt: "Applictus on a phone: the same counts, with applications as stacked cards.",
        caption: "On a phone the table becomes cards.",
        phone: true,
      },
    ],
  },
  {
    slug: "giftperch",
    aliases: ["giftperch-recipient-profiles"],
    category: "Consumer AI",
    name: "GiftPerch",
    tagline: "An AI gifting workspace that remembers the people you buy for.",
    summary:
      "Keep a profile for each person, with interests, budget, past gifts and things to avoid. PerchPal, the built-in assistant, suggests gifts from it and explains each pick.",
    year: "2025 to present",
    role: "Solo: design, frontend, backend, deployment",
    status: "Live",
    liveUrl: "https://giftperch.com",
    repoUrl: repo("giftperch"),
    color: { mask: "#1f7f5f", dark: "#e2b965", light: "#74540f" },
    uses: [
      "typescript",
      "sql",
      "react",
      "nextjs",
      "tailwind",
      "postgres",
      "supabase",
      "openai",
      "tests",
      "github-actions",
      "vercel",
    ],
    stack:
      "Next.js (App Router), React, TypeScript, Tailwind CSS, Supabase (Postgres, Auth, Storage, RLS), OpenAI API, Vercel",
    lead: {
      media: "giftperch-dashboard",
      alt: "GiftPerch dashboard: a welcome banner, counts of recipients, gift idea runs and saved gifts, the next occasion, a list of upcoming birthdays and holidays, and recent gift ideas with prices.",
      caption:
        "The dashboard: the people on the list, the next occasions and recent gift ideas.",
      focus: "31% 0",
    },
    sections: [
      {
        heading: "The problem",
        body: [
          "A generic gift generator knows nothing about your sister. You describe her, get ten ideas, and next year you describe her again.",
          "GiftPerch keeps that context. A recipient profile holds interests, budget, relationship, past gifts and the things they definitely don’t want, and every suggestion starts from there.",
        ],
      },
      {
        heading: "Stopping the model from repeating itself",
        body: [
          "Ask a language model for gift ideas twice and it will happily give you the same candle. Telling it not to helps, but it isn’t a guarantee, so GiftPerch checks the answer instead of trusting the prompt.",
          "Each idea is reduced to a canonical key and compared with what that person has been shown in the last 90 days or has saved. Repeats are thrown out. If that leaves the list short, the app asks again for the missing number plus two spares, up to three extra times.",
        ],
        demo: "top-up-loop",
      },
      {
        heading: "Constraints, not hints",
        body: [
          "Things to avoid can’t be treated like interests with a minus sign. They’re passed to the model separately, as hard limits that rule out close substitutes too.",
          "Suggestions come back as structured data, with a tier, a reason it fits and a price range when one is known, so the interface can show the reasoning next to the product. Row-level security in Postgres keeps each account’s profiles private.",
        ],
      },
      {
        heading: "Around the core",
        body: [
          "An occasion calendar tracks birthdays and holidays. Gift history records what was given, with notes. People can fill in and share their own profile, so the information comes from the source.",
        ],
      },
    ],
    gallery: [
      {
        media: "giftperch-home",
        alt: "GiftPerch landing page: the bird mascot beside a wrapped gift, above a mountain lake at sunset.",
        caption:
          "The landing page. The bird is PerchPal, and it flies while suggestions load.",
      },
      {
        media: "giftperch-occasions",
        alt: "Monthly occasion calendar with Halloween and Thanksgiving marked.",
        caption: "The occasion calendar, from an earlier release.",
      },
      {
        media: "giftperch-chat",
        alt: "Chat with PerchPal answering a request for a birthday gift for a friend who likes football and video games.",
        caption:
          "PerchPal’s chat answers one-off questions, with a price range and a reason for each idea. Earlier release.",
      },
      {
        media: "giftperch-ideas",
        alt: "Gift Ideas page on a narrow screen: a form to choose the recipient, occasion and number of ideas, above fishing products suggested for Dad, each with a price and a link to the shop.",
        caption: "Gift ideas for one person, matched with products to buy.",
        phone: true,
      },
    ],
  },
  {
    slug: "statestats",
    aliases: ["statestats-data-explorer"],
    category: "Data exploration",
    name: "StateStats",
    tagline: "Twenty years of public data on every U.S. state, on one map.",
    summary:
      "Pick a metric, drag through the years, and compare states side by side. The app lists the agency behind every metric.",
    year: "2025 to present",
    role: "Solo: design, frontend, data pipeline, deployment",
    status: "Live",
    liveUrl: "https://statestats.us",
    repoUrl: repo("state-stats"),
    color: { mask: "#2590a3", dark: "#84d3d6", light: "#0b6070" },
    uses: [
      "typescript",
      "sql",
      "react",
      "nextjs",
      "tailwind",
      "d3",
      "postgres",
      "supabase",
      "prisma",
      "vercel",
    ],
    stack:
      "Next.js, React, TypeScript, Prisma, PostgreSQL (Supabase), D3.js, Tailwind CSS, Vercel",
    lead: {
      media: "statestats-map",
      alt: "StateStats map view: the United States shaded by median household income, with a metric picker and a year slider above. A tooltip on Colorado reads $97,113, rank 8 of 50.",
      caption: "Median household income, 2024.",
      focus: "14% 0",
      full: true,
    },
    sections: [
      {
        heading: "The problem",
        body: [
          "The Census Bureau, the Bureau of Labor Statistics and other agencies publish excellent data, each in its own format, on its own site. Answering a simple question like “how has income in Texas moved against California?” takes an afternoon.",
          "StateStats pulls those sources into one schema and puts a map and a chart on top.",
        ],
      },
      {
        heading: "Making states comparable",
        body: [
          "Raw values answer “who has more?” They hide “who grew faster?”, because a high-income state sits at the top of the chart no matter what it does.",
          "The compare view can index every state to 100 at the start of the range, so the lines show change instead of size. Try it here with the same data the app uses.",
        ],
        demo: "indexed-chart",
      },
      {
        heading: "Knowing where a number came from",
        body: [
          "Each metric has its own ingestion script, and each completed run writes a record with its status, row counts and any warnings. The latest successful run is shown in the app, and a Data Sources page lists the origin of every metric.",
          "If a Census or BLS key is missing, or a request fails, the pipeline falls back to synthetic data and labels it as synthetic in the database, so test values can’t pass for real ones.",
        ],
      },
      {
        heading: "Color that survives outliers",
        body: [
          "A linear color scale lets one extreme state flatten the other forty-nine into the same shade. The map uses a power scale by default, trims outliers for temperature and uses a log scale for earthquakes. A data table sits beside the map for anyone who’d rather read than hover.",
        ],
      },
    ],
    gallery: [
      {
        media: "statestats-compare",
        alt: "Compare view: line chart of the unemployment rate in Michigan, Minnesota, Nebraska and Nevada from 2000 to 2025, with peaks around 2009 and in 2020. Beside it, controls for metric, states, year range and normalization.",
        caption:
          "The compare view: unemployment in four states, 2000 to 2025. Data from the Bureau of Labor Statistics.",
        // The chart, from its title to the names of the states, without the controls.
        crop: 1.05,
        focus: "93.9% 0",
      },
      {
        media: "statestats-phone",
        alt: "StateStats map on a phone, with the metric picker and year slider stacked above the map. A card below it shows Colorado, pinned: $97,113, rank 8 of 50.",
        caption: "The map on a phone.",
        phone: true,
      },
    ],
  },
] as const satisfies readonly Project[];

export const otherProjects = [
  {
    slug: "sentinelauth",
    aliases: ["sentinelauth-access-control"],
    category: "Security service",
    name: "SentinelAuth",
    tagline: "Authentication, role-based access and an audit trail, as one service.",
    summary:
      "A FastAPI service that handles login, token rotation and permissions, and records what happened. A React console shows users, sessions and audit events.",
    year: "2025",
    role: "Solo",
    status: "Code on GitHub",
    repoUrl: repo("sentinelauth-access-control"),
    color: { mask: "#9a7a1c", dark: "#ecca62", light: "#705300" },
    uses: [
      "python",
      "typescript",
      "react",
      "tailwind",
      "vite",
      "fastapi",
      "postgres",
      "sqlalchemy",
      "redis",
      "tests",
      "docker",
    ],
    stack:
      "Python, FastAPI, SQLAlchemy, PostgreSQL, Redis, React, TypeScript, Vite, Tailwind CSS, Docker Compose",
    preview: "sentinel-overview",
    lead: {
      media: "sentinel-audit",
      alt: "Audit log table with event names, user ids, IP addresses and timestamps, plus filters.",
      caption: "The audit log, filterable by time and event.",
    },
    sections: [
      {
        heading: "What it does",
        body: [
          "Passwords are hashed with bcrypt. Access and refresh tokens are JWTs, and refresh tokens rotate on use. Redis backs the rate limits. Admin, moderator and user roles are enforced at the API, not just hidden in the interface.",
          "Registrations, logins, token refreshes, logouts and admin changes are written to an audit table. A login whose IP or browser differs from the last one is flagged and can raise a Slack or email alert.",
        ],
        figures: [
          {
            media: "sentinel-overview",
            alt: "SentinelAuth admin overview with totals for users, active sessions and audit events.",
            caption: "What an admin sees.",
          },
          {
            media: "sentinel-limited",
            alt: "The same overview for a regular user, with each total replaced by a note about the role it requires.",
            caption:
              "The same page for a regular user. Restricted totals say which role they need.",
          },
          {
            media: "sentinel-sessions",
            alt: "Table of sessions with user, IP address and device.",
            caption: "Sessions, active and ended.",
          },
        ],
      },
      {
        heading: "Failing in the right direction",
        body: [
          "If Redis goes down in development, the service warns and carries on. In production, token rotation returns a 503 instead. An outage is better than silently accepting a reused refresh token.",
        ],
      },
    ],
    highlights: [
      "Test suite covers auth flows, permissions, rate limits and auditing",
      "Sessions record a device fingerprint and last-seen time",
      "Docker Compose setup for the API, Redis, Postgres and the console",
    ],
    gallery: [],
  },
  {
    slug: "flowguard",
    aliases: ["flowguard-monitor"],
    category: "Observability",
    name: "FlowGuard",
    tagline: "Collects logs and metrics from services and flags what looks wrong.",
    summary:
      "A log and metrics aggregator. Ingestion runs through a queue, anomalies are detected with an isolation forest, and a dashboard shows error rate, p95 latency and throughput.",
    year: "2025",
    role: "Solo",
    status: "Code on GitHub",
    repoUrl: repo("flowguard-monitor"),
    color: { mask: "#5250c8", dark: "#adadff", light: "#4341b0" },
    uses: [
      "python",
      "react",
      "vite",
      "chartjs",
      "flask",
      "celery",
      "redis",
      "sqlalchemy",
      "sklearn",
      "docker",
    ],
    stack:
      "Python, Flask, Celery, Redis, SQLAlchemy, scikit-learn, React, Vite, Chart.js, Docker Compose",
    lead: {
      media: "flowguard-dashboard",
      alt: "FlowGuard dashboard with error rate, p95 latency and throughput, each with a chart beneath.",
      caption: "The dashboard, fed by the synthetic data generator.",
    },
    sections: [
      {
        heading: "Accept first, process later",
        body: [
          "Services post batches of logs and metrics to a Flask API, which hands them straight to Celery so a burst of traffic doesn’t block ingestion.",
          "Workers store the logs, compute metrics over a rolling window, and check them against set thresholds and a scikit-learn IsolationForest.",
        ],
        figures: [
          {
            media: "flowguard-explore",
            alt: "Rows from the log explorer, each with a color-coded level, service, latency and time.",
            caption:
              "The log explorer. The table is virtualized to stay quick with a lot of rows.",
          },
          {
            media: "flowguard-settings",
            alt: "Settings page listing runtime configuration with a button to send a test alert.",
            caption: "Runtime configuration, with a test alert button.",
          },
        ],
      },
      {
        heading: "Alerts, and something to alert on",
        body: [
          "Spikes in error rate or latency go out by Slack or email. A generator streams synthetic traffic, so the whole system can be run and demonstrated on one machine.",
        ],
      },
    ],
    gallery: [],
  },
  {
    slug: "autoscale-cirm",
    category: "Cloud monitoring",
    name: "AutoScale CIRM",
    tagline: "Watches cloud servers and forecasts when they’ll run out of room.",
    summary:
      "A monitor for CPU, memory and network across AWS, GCP or a local machine. It forecasts when CPU or memory will cross a threshold and warns before it happens.",
    year: "2025",
    role: "Solo",
    status: "Prototype, code on GitHub",
    repoUrl: repo("autoscale-cirm"),
    color: { mask: "#bd6428", dark: "#f4a86e", light: "#93450d" },
    uses: [
      "python",
      "react",
      "vite",
      "chartjs",
      "flask",
      "sqlalchemy",
      "sklearn",
      "docker",
    ],
    stack:
      "Python, Flask, APScheduler, SQLAlchemy, scikit-learn, React, Vite, Chart.js, Docker",
    lead: {
      media: "autoscale-forecast",
      alt: "Charts for CPU, memory and network above a banner reading All clear.",
      caption:
        "Recent readings, and a forecast with no breach predicted inside the window.",
    },
    sections: [
      {
        heading: "Warning before the limit",
        body: [
          "Linear regression over recent CPU and memory samples estimates when each will cross its limit, and an alert goes out with the estimated time.",
        ],
      },
      {
        heading: "Readings from anywhere",
        body: [
          "A scheduled job polls CloudWatch, Cloud Monitoring, or a local simulator if there are no cloud credentials. Collectors are pluggable, so the dashboard and forecasting don’t care where the numbers come from.",
        ],
        figures: [
          {
            media: "autoscale-settings",
            alt: "Settings page showing provider, thresholds and alert channels.",
            caption: "Active configuration.",
          },
        ],
      },
    ],
    highlights: [
      "Configurable thresholds and lookahead window",
      "Slack and email alerts, de-duplicated and kept in a history",
      "Polling loop keeps running when a provider call fails",
    ],
    gallery: [],
  },
  {
    slug: "ai-interview-coach",
    category: "AI practice tool",
    name: "AI Interview Coach",
    tagline: "Mock interviews with scored, specific feedback.",
    summary:
      "Pick a role and level, answer behavioral and technical questions with a timer running, and get a rubric score with next steps after each one.",
    year: "2025",
    role: "Solo",
    status: "In progress, code on GitHub",
    repoUrl: repo("ai-interview-coach"),
    color: { mask: "#2c4fb0", dark: "#9ab3ff", light: "#2a479f" },
    uses: [
      "typescript",
      "python",
      "react",
      "tailwind",
      "vite",
      "fastapi",
      "sqlalchemy",
      "openai",
      "tests",
      "docker",
      "github-actions",
    ],
    stack:
      "React, TypeScript, Vite, Tailwind CSS, FastAPI, SQLAlchemy, OpenAI API, Docker",
    lead: {
      media: "coach-behavioral",
      alt: "A behavioral question, the written answer, and a score of 7 out of 10 with next steps.",
      caption: "A behavioral answer, scored with next steps.",
    },
    sections: [
      {
        heading: "What it does",
        body: [
          "Questions come from a seeded bank for four roles, from software developer to cyber analyst. Answers are graded by an OpenAI-compatible model, which can be a local one through LM Studio or Ollama.",
        ],
        figures: [
          {
            media: "coach-home",
            alt: "Start screen with a level selector and a card for each role.",
            caption: "Choosing a role and level.",
          },
          {
            media: "coach-recap",
            alt: "Recap after four questions, with an average score, a readiness tier, a score for each question and ways to improve.",
            caption: "The recap at the end of a session.",
          },
        ],
      },
      {
        heading: "Working without a model",
        body: [
          "Without a model, a deterministic scorer takes over, so the app works offline and costs stay predictable. A diagnostics endpoint reports which of the two graded an answer.",
        ],
      },
    ],
    highlights: [
      "Separate rubrics for behavioral and technical questions",
      "GitHub Actions workflows for linting and tests, plus a frontend build",
      "States plainly that feedback is for practice and may be imperfect",
    ],
    gallery: [],
  },
  {
    slug: "kanji-gator",
    category: "Language learning",
    name: "Kanji Gator",
    tagline: "A Japanese learning platform where you practice by drawing.",
    summary:
      "Built at MicoByte with an 11-person team. I led the frontend of the practice experience: the drawing canvas, feedback and study flow.",
    year: "2025",
    role: "Frontend lead for practice, team of 11",
    status: "Team project",
    repoNote: "Private repository.",
    color: { mask: "#b05c3a", dark: "#f0a784", light: "#94401d" },
    uses: ["typescript", "python", "react", "tailwind", "flask"],
    stack: "React, TypeScript, Tailwind CSS, Flask, Python",
    lead: {
      media: "kanji-practice",
      whole: true,
      alt: "Practice screen: the kanji for wind beside a square where the second character has been drawn by hand.",
      caption: "Draw the missing character. The strokes are sent off to be evaluated.",
    },
    sections: [
      {
        heading: "My part",
        body: [
          "I led the frontend for practice: animations, responsive layout and the flow through a session. That meant wiring React to the Flask endpoints that run sessions and store progress.",
          "I also worked with the machine learning and backend groups to agree on the handwriting evaluation API, and built the tools for browsing kanji by JLPT and Jōyō level and for managing custom study sets.",
        ],
        figures: [
          {
            media: "kanji-set",
            alt: "Grid of kanji from the JLPT N5 set.",
            caption: "Browsing the JLPT N5 set.",
          },
          {
            media: "kanji-results",
            whole: true,
            alt: "Results screen with a bonsai illustration, 8 right and 2 wrong.",
            caption: "End of a session.",
          },
          {
            media: "kanji-modes",
            whole: true,
            alt: "Mode selection with illustrated cards for JLPT N5 to N1, grades 1 to 6 and Jōyō kanji.",
            caption: "Choosing a study track.",
          },
        ],
      },
    ],
    gallery: [],
  },
  {
    slug: "coveytown-poker",
    category: "Multiplayer game",
    name: "CoveyTown Poker",
    tagline: "Multiplayer Texas Hold’em inside a virtual meeting space.",
    summary:
      "I led a team of four adding a poker table to Covey.Town, the open-source 2D town where you video chat with whoever is standing nearby.",
    year: "2025",
    role: "Team lead, team of 4",
    status: "Code on GitHub",
    repoUrl: repo("CoveyTown-Poker"),
    color: { mask: "#2f8049", dark: "#93d3a2", light: "#24693a" },
    uses: ["typescript", "react", "node", "websockets", "tests"],
    stack: "TypeScript, React, Phaser, Node.js, WebSockets, Twilio Video",
    lead: {
      media: "covey-table",
      focus: "center",
      alt: "A poker table with six players mid-hand, showing cards, chips and betting controls.",
      caption: "A hand in progress with six players.",
    },
    sections: [
      {
        heading: "What we built",
        body: [
          "Three to six people join at the table, and the first player starts the game.",
        ],
        figures: [
          {
            media: "covey-town",
            focus: "center",
            alt: "The pixel-art town with players gathered at a green poker table.",
            caption: "Players gathering at the table.",
          },
        ],
      },
      {
        heading: "One owner for the game state",
        body: [
          "The town server owns the game state and pushes it to every player over sockets, so cards, bets and the pot stay in sync.",
          "Adding it meant moving part of the architecture toward events: controllers on the client emit actions, the town service applies them, and both sides share one set of TypeScript types for the poker state.",
        ],
      },
    ],
    gallery: [],
  },
  {
    slug: "road-segmentation",
    aliases: ["road-segmentation-sam"],
    category: "Computer vision",
    name: "Road Segmentation",
    tagline: "Finds the roads in a satellite image.",
    summary:
      "A research project that runs Meta’s Segment Anything Model on satellite tiles, then cleans the result into continuous roads.",
    year: "2024",
    role: "Solo",
    status: "Code on GitHub",
    repoUrl: repo("road-segmentation-sam"),
    color: { mask: "#6d7f60", dark: "#bacaaa", light: "#4d5f3b" },
    uses: ["python", "pytorch"],
    stack: "Python, PyTorch, Segment Anything, Shiny for Python",
    lead: {
      media: "road-tile",
      alt: "Satellite tile of a suburban neighborhood with a road crossing diagonally.",
      caption: "The input: one satellite tile, 256 pixels square.",
    },
    sections: [
      {
        heading: "Shapes aren’t roads",
        body: [
          "Segment Anything finds shapes, not roads. The work is in what comes after: closing small gaps so asphalt joins up, removing specks left by roofs and trees, and keeping only regions that are long and thin.",
          "The same pipeline runs from a command line, a notebook or a small web demo, and everything is driven by one config file.",
        ],
      },
    ],
    limits: [
      "The heuristics are deliberately simple and may need tuning for each region.",
      "The model checkpoint is a 2.6 GB download, and inference is slow without a GPU.",
    ],
    gallery: [
      {
        media: "road-mask",
        alt: "Black and white mask of the same tile with the roads in white.",
        caption: "A road mask for the same tile.",
      },
    ],
  },
] as const satisfies readonly Project[];

export const projects: readonly Project[] = [...flagships, ...otherProjects];

export type FlagshipSlug = (typeof flagships)[number]["slug"];

/** Finds a project by its current slug or one it used before. */
export function findProject(slug: string): Project | undefined {
  return projects.find(
    (project) => project.slug === slug || project.aliases?.includes(slug),
  );
}
