import type { ToolId } from "./tools";

/** Drawn by OrgLogo. */
export type OrgId = "virtus" | "micobyte" | "njit";

/** Mirrors src/assets/jason-conklin-resume.pdf. Update both together. */
export interface Job {
  id: OrgId;
  company: string;
  href?: string;
  role: string;
  start: string;
  end: string;
  startIso: string;
  endIso?: string;
  place: string;
  points: readonly string[];
  uses: readonly ToolId[];
  project?: { label: string; slug: string };
}

export const summary =
  "Software engineer with professional experience building and shipping full-stack and mobile applications using React, React Native, TypeScript, Node.js and PostgreSQL. Experienced across frontend development, backend APIs, database design, authentication, third-party integrations, automated testing and CI/CD. B.S. in Computer Science from NJIT.";

export const jobs: readonly Job[] = [
  {
    id: "virtus",
    company: "VirtusHQ",
    href: "https://virtus-hq.com/",
    role: "Software Engineer",
    start: "July 2026",
    end: "Present",
    startIso: "2026-07",
    place: "Remote",
    points: [
      "Develop and ship features across a production athlete networking platform using React Native, TypeScript, Node.js, Express and PostgreSQL.",
      "Build mobile and backend functionality spanning athlete and coach workflows, messaging, bookings, authentication, onboarding, profile management and data-driven features.",
      "Collaborate across engineering and product through code review, automated testing, CI/CD, manual QA, debugging and iterative feature development.",
      "Implement and validate platform integrations and infrastructure for monitoring, analytics, email delivery, deployment environments and production reliability.",
    ],
    uses: ["typescript", "sql", "react-native", "node", "express", "postgres", "tests"],
  },
  {
    id: "micobyte",
    company: "MicoByte Software",
    role: "Frontend Developer",
    start: "January 2025",
    end: "May 2025",
    startIso: "2025-01",
    endIso: "2025-05",
    place: "Newark, NJ",
    points: [
      "Developed responsive React and Tailwind CSS features integrated with Flask APIs for real-time progress tracking and user workflows.",
      "Collaborated in an 11-person Agile team across frontend and backend development, API integration, state synchronization, debugging and performance improvements.",
    ],
    uses: ["typescript", "python", "react", "tailwind", "flask"],
    project: { label: "See Kanji Gator, the product we built", slug: "kanji-gator" },
  },
];

export const education = {
  id: "njit",
  school: "New Jersey Institute of Technology",
  href: "https://www.njit.edu",
  degree: "B.S., Computer Science",
  date: "May 2025",
  dateIso: "2025-05",
  place: "Newark, NJ",
  activities: [
    {
      title: "Volunteer tutor, NJIT Coding & Tech Tutoring",
      term: "Spring 2023",
      text: "Tutored students in Python, Java and C++, with an emphasis on debugging, algorithms and software design fundamentals.",
    },
    {
      title: "Member, NJIT Information & Cybersecurity Club",
      term: "2022–2023",
      text: "Completed applied security labs and CTF challenges focused on network defense and vulnerability testing.",
    },
  ],
} as const;

/** Skills exactly as grouped on the PDF résumé. */
export const resumeSkills = [
  { label: "Languages", items: "TypeScript, JavaScript, Python, SQL, Java, C++" },
  {
    label: "Frontend",
    items: "React, React Native, Next.js, Expo, Tailwind CSS, HTML/CSS",
  },
  {
    label: "Backend and data",
    items: "Node.js, Express, PostgreSQL, Supabase, REST APIs, OAuth",
  },
  {
    label: "Tools and platforms",
    items: "Git, GitHub Actions, Docker, Railway, Vercel, Sentry, PostHog, OpenAI API",
  },
] as const;
