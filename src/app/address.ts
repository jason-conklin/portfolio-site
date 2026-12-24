import { findProject } from "@/content/projects";

/** Addresses of the previous site that are sections of the home page now. */
const movedToHome: Record<string, string> = {
  "/projects": "works",
  "/work": "works",
  "/about": "about",
  "/skills": "tools",
  "/contact": "contact",
};

export const normalizePath = (pathname: string) =>
  pathname.replace(/\/(index\.html|\/*)$/, "") || "/";

/**
 * Today's address for a URL. Handles trailing slashes and everything the previous site linked
 * to: its section pages, /projects#slug, /?project=slug and older project slugs.
 */
export function currentAddress({
  pathname,
  search,
  hash,
}: Pick<Location, "pathname" | "search" | "hash">): string {
  const path = normalizePath(pathname);

  let slug: string | null = null;
  if (path === "/") slug = new URLSearchParams(search).get("project");
  else if (path === "/projects") slug = hash.slice(1);
  else if (path.startsWith("/work/")) slug = path.slice(6);

  const project = slug ? findProject(slug) : undefined;
  if (project) return `/work/${project.slug}`;
  if (path in movedToHome) return `/#${movedToHome[path]}`;
  return path + search + hash;
}
