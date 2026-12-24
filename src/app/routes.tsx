import { Route, Routes, useParams } from "react-router";

import { lazyPage } from "@/app/lazy-page";
import { findProject } from "@/content/projects";

const HomePage = lazyPage(() => import("@/pages/Home"));
const ProjectPage = lazyPage(() => import("@/pages/Project"));
const ResumePage = lazyPage(() => import("@/pages/Resume"));
const NotFoundPage = lazyPage(() => import("@/pages/NotFound"));

/** Loads the code for a path ahead of rendering it. */
export function preloadPath(path: string): Promise<void> {
  if (path === "/") return HomePage.preload();
  if (path === "/resume") return ResumePage.preload();
  if (path.startsWith("/work/") && findProject(path.slice(6)))
    return ProjectPage.preload();
  return NotFoundPage.preload();
}

export const preloadAll = () =>
  Promise.all(
    [HomePage, ProjectPage, ResumePage, NotFoundPage].map((page) => page.preload()),
  );

function ProjectRoute() {
  const { slug = "" } = useParams();
  const project = findProject(slug);
  return project ? (
    <ProjectPage key={project.slug} project={project} />
  ) : (
    <NotFoundPage />
  );
}

// Addresses from the previous site never get here: see address.ts.
export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/work/:slug" element={<ProjectRoute />} />
      <Route path="/resume" element={<ResumePage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
