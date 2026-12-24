/**
 * Tools are listed once here. Projects and jobs declare which ones they used (`uses`),
 * and the expertise section on the home page is derived from those declarations.
 */
export const toolGroups = [
  {
    label: "Languages",
    tools: {
      typescript: "TypeScript",
      javascript: "JavaScript",
      python: "Python",
      sql: "SQL",
    },
  },
  {
    label: "Frontend and mobile",
    tools: {
      react: "React",
      "react-native": "React Native",
      nextjs: "Next.js",
      tailwind: "Tailwind CSS",
      d3: "D3.js",
      chartjs: "Chart.js",
    },
  },
  {
    label: "Backend",
    tools: {
      node: "Node.js",
      express: "Express",
      fastapi: "FastAPI",
      flask: "Flask",
      websockets: "WebSockets",
      celery: "Celery",
    },
  },
  {
    label: "Databases",
    tools: {
      postgres: "PostgreSQL",
      supabase: "Supabase",
      prisma: "Prisma",
      sqlalchemy: "SQLAlchemy",
      redis: "Redis",
    },
  },
  {
    label: "AI and ML",
    tools: { openai: "OpenAI API", sklearn: "scikit-learn", pytorch: "PyTorch" },
  },
  {
    label: "Testing and delivery",
    tools: {
      tests: "Automated tests",
      docker: "Docker",
      "github-actions": "GitHub Actions",
      vercel: "Vercel",
      vite: "Vite",
    },
  },
] as const;

type KeysOfUnion<T> = T extends unknown ? keyof T : never;
export type ToolId = KeysOfUnion<(typeof toolGroups)[number]["tools"]>;

const names = Object.fromEntries(
  toolGroups.flatMap(({ tools }) => Object.entries(tools)),
) as Record<ToolId, string>;

export const toolNames = (ids: readonly ToolId[]) => ids.map((id) => names[id]);

/** On the résumé, but not tied to a single project above. */
export const otherTools =
  "Also on my résumé: Java and C++, which I tutored at NJIT, plus HTML and CSS, Git, REST APIs, OAuth, Expo, Railway, Sentry and PostHog.";
