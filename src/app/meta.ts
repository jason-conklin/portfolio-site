import { normalizePath } from "@/app/address";
import { jobs } from "@/content/experience";
import { findProject, projects } from "@/content/projects";
import { site } from "@/content/site";

export interface PageMeta {
  path: string;
  title: string;
  description: string;
  noindex?: boolean;
  jsonLd?: object;
}

const person = {
  "@type": "Person",
  "@id": `${site.url}/#person`,
  name: site.name,
  url: site.url,
  jobTitle: jobs[0].role,
  worksFor: { "@type": "Organization", name: jobs[0].company },
  alumniOf: {
    "@type": "CollegeOrUniversity",
    name: "New Jersey Institute of Technology",
  },
  sameAs: site.profiles.slice(0, 2).map((profile) => profile.href),
};

/** Pages that are prerendered and listed in the sitemap. */
export const indexedPaths = ["/", ...projects.map((p) => `/work/${p.slug}`), "/resume"];

/**
 * A page's public address. It ends in a slash because that is where the host finds the page's
 * own HTML. Without the slash it answers with the home page's (see DEPLOY.md).
 */
export const pageUrl = (path: string) => site.url + path.replace(/\/?$/, "/");

export function getMeta(pathname: string): PageMeta {
  const path = normalizePath(pathname);

  if (path === "/") {
    return {
      path,
      title: "Jason Conklin, Software Engineer",
      description:
        "Jason Conklin is a full-stack and mobile software engineer in New Jersey. See Applictus, GiftPerch and StateStats, three live products designed, built and run solo.",
      jsonLd: {
        "@context": "https://schema.org",
        "@graph": [
          person,
          {
            "@type": "WebSite",
            "@id": `${site.url}/#website`,
            url: site.url,
            name: site.name,
            author: { "@id": `${site.url}/#person` },
          },
        ],
      },
    };
  }

  if (path === "/resume") {
    return {
      path,
      title: "Résumé – Jason Conklin, Software Engineer",
      description:
        "Résumé of Jason Conklin: software engineer at VirtusHQ, B.S. in Computer Science from NJIT. Read it on the page or download the PDF.",
    };
  }

  const project = path.startsWith("/work/") ? findProject(path.slice(6)) : undefined;
  if (project) {
    return {
      path: `/work/${project.slug}`,
      title: `${project.name} – Jason Conklin`,
      description: `${project.tagline} ${project.summary}`.slice(0, 300),
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "CreativeWork",
        name: project.name,
        description: project.summary,
        url: pageUrl(`/work/${project.slug}`),
        author: person,
        ...(project.liveUrl ? { sameAs: project.liveUrl } : {}),
      },
    };
  }

  return {
    path,
    title: "Page not found – Jason Conklin",
    description: "This page doesn’t exist. The work is one click away.",
    noindex: true,
  };
}

const ogImage = `${site.url}/og-image.png`;

type Tag = readonly [name: "meta" | "link", attributes: Record<string, string>];

/** One list of tags, used both by the prerenderer and on client-side navigation. */
export function getHeadTags(meta: PageMeta): Tag[] {
  const url = pageUrl(meta.path);
  return [
    ["meta", { name: "description", content: meta.description }],
    ...(meta.noindex
      ? ([["meta", { name: "robots", content: "noindex" }]] as const)
      : ([
          ["link", { rel: "canonical", href: url }],
          ["meta", { property: "og:url", content: url }],
        ] as const)),
    ["meta", { property: "og:type", content: "website" }],
    ["meta", { property: "og:site_name", content: site.name }],
    ["meta", { property: "og:title", content: meta.title }],
    ["meta", { property: "og:description", content: meta.description }],
    ["meta", { property: "og:image", content: ogImage }],
    ["meta", { property: "og:image:width", content: "1200" }],
    ["meta", { property: "og:image:height", content: "630" }],
    [
      "meta",
      {
        property: "og:image:alt",
        content:
          "Engineering software. Designing experiences. Jason Conklin, software engineer.",
      },
    ],
    ["meta", { name: "twitter:card", content: "summary_large_image" }],
  ];
}

const escape = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

export function renderHead(meta: PageMeta): string {
  const tags = getHeadTags(meta).map(
    ([name, attributes]) =>
      `<${name} data-page ${Object.entries(attributes)
        .map(([key, value]) => `${key}="${escape(value)}"`)
        .join(" ")} />`,
  );
  const jsonLd = meta.jsonLd
    ? `<script data-page type="application/ld+json">${JSON.stringify(meta.jsonLd).replace(/</g, "\\u003c")}</script>`
    : "";
  return [`<title>${escape(meta.title)}</title>`, ...tags, jsonLd]
    .filter(Boolean)
    .join("\n    ");
}

/** Replaces the page-specific head tags after a client-side navigation. */
export function applyHead(meta: PageMeta) {
  document.title = meta.title;
  document.head.querySelectorAll("[data-page]").forEach((node) => node.remove());
  for (const [name, attributes] of getHeadTags(meta)) {
    const element = document.createElement(name);
    element.setAttribute("data-page", "");
    for (const [key, value] of Object.entries(attributes))
      element.setAttribute(key, value);
    document.head.append(element);
  }
  if (meta.jsonLd) {
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.setAttribute("data-page", "");
    script.textContent = JSON.stringify(meta.jsonLd);
    document.head.append(script);
  }
}
