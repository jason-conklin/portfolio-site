import { useState, type CSSProperties } from "react";

import { Board } from "@/board/Board";
import { caseRailPlan, projectPlan, railPlan } from "@/board/plans";
import { AppLink } from "@/components/AppLink";
import { ExternalLink } from "@/components/ExternalLink";
import { Icon } from "@/components/Icon";
import { Lightbox } from "@/components/Lightbox";
import { Picture } from "@/components/Picture";
import { Window } from "@/components/Window";
import { projectColors } from "@/content/color";
import { getMedia } from "@/content/media";
import { flagships, projects, type Project, type Shot } from "@/content/projects";
import { CaseDemo } from "@/demos/CaseDemo";

function Facts({ project }: { project: Project }) {
  const facts = [
    ["When", project.year],
    ["Status", project.status],
    ["My role", project.role],
    ["Built with", project.stack],
  ];
  return (
    <dl className="facts">
      {facts.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function ShotButton({
  shot,
  label,
  detail,
  sizes,
  onOpen,
  priority,
  className = "",
}: {
  shot: Shot;
  label: string;
  detail?: string;
  sizes: string;
  onOpen: () => void;
  priority?: boolean;
  className?: string;
}) {
  const style = { "--focus": shot.focus, "--crop": shot.crop } as CSSProperties;
  const picture = (
    <Picture media={shot.media} alt={shot.alt} sizes={sizes} priority={priority} />
  );
  return (
    <figure className={className}>
      <button
        type="button"
        className={`shot ${priority ? "shot--lead" : ""} ${shot.phone || shot.whole ? "shot--whole" : ""} ${shot.full ? "shot--full" : ""}`}
        style={style}
        onClick={(event) => {
          // Safari doesn't focus a clicked button, and closing the viewer returns the focus.
          event.currentTarget.focus();
          onOpen();
        }}
      >
        <span className="sr-only">Enlarge: </span>
        {shot.phone ? (
          <div className="phone">{picture}</div>
        ) : (
          <Window label={label} detail={detail}>
            {picture}
          </Window>
        )}
      </button>
      <figcaption className="mt-3 max-w-prose text-small text-soft">
        {shot.caption}
      </figcaption>
    </figure>
  );
}

/**
 * A cropped picture is drawn wider than its frame, and has to be as sharp. A tenth less than its
 * real width keeps the densest screens from loading a size that looks the same.
 */
function phoneWidth({ media, crop }: Shot) {
  if (!crop) return "92vw";
  const { width, height } = getMedia(media);
  return `${Math.round((80 * width) / height / crop)}vw`;
}

/** Two side by side share the flatter picture's proportions, so that their captions line up. */
function Figures({
  shots,
  label,
  sizes,
  onOpen,
}: {
  shots: readonly Shot[];
  label: string;
  sizes: string;
  onOpen: (shot: Shot) => () => void;
}) {
  const pair = shots
    .slice(0, shots.length - (shots.length % 2))
    .map(({ media }) => getMedia(media));
  const ratio = Math.max(1, ...pair.map(({ width, height }) => width / height));
  return (
    <div className="figures" style={{ "--ratio": ratio.toFixed(3) } as CSSProperties}>
      {shots.map((shot) => (
        <ShotButton
          key={shot.media}
          shot={shot}
          label={label}
          sizes={sizes}
          onOpen={onOpen(shot)}
        />
      ))}
    </div>
  );
}

function PlainList({ title, items }: { title: string; items: readonly string[] }) {
  return (
    <section className="case-row">
      <h2 className="text-h4">{title}</h2>
      <ul className="grid max-w-[42rem] gap-3">
        {items.map((item) => (
          <li key={item} className="entry-point">
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The neighbors in the list, each on its own board. */
function MoreProjects({ project }: { project: Project }) {
  const index = projects.indexOf(project);
  const neighbors = [
    ["Previous", projects[(index - 1 + projects.length) % projects.length]],
    ["Next", projects[(index + 1) % projects.length]],
  ] as const;
  return (
    <nav aria-label="More projects" className="on-board border-t border-line py-section">
      <Board plan={railPlan} light={[0.6, 0.5]} every={3000} />
      <div className="page">
        <div data-anchor="column">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-h3">More projects</h2>
            <AppLink to="/#projects" className="action">
              All projects
            </AppLink>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {neighbors.map(([label, { slug, name, tagline, color }]) => (
              <AppLink
                key={label}
                to={`/work/${slug}`}
                className="neighbor finish"
                style={projectColors({ color })}
              >
                <span className="label text-accent">{label}</span>
                <span className="mt-2 block text-h3 font-medium tracking-[-0.02em]">
                  {name}
                </span>
                <span className="mt-1.5 block text-small text-soft">{tagline}</span>
              </AppLink>
            ))}
          </div>
        </div>
      </div>
    </nav>
  );
}

export default function ProjectPage({ project }: { project: Project }) {
  const [openShot, setOpenShot] = useState<number | null>(null);
  const shots = [
    project.lead,
    ...project.sections.flatMap(({ figures = [] }) => figures),
    ...project.gallery,
  ];
  const open = (shot: Shot) => () => setOpenShot(shots.indexOf(shot));
  const small = project.slug === "road-segmentation";
  const address = project.liveUrl?.replace("https://", "");
  const phone = project.gallery.find((shot) => shot.phone);
  const [first, ...rest] = project.gallery.filter((shot) => !shot.phone);
  // The three products open on a full-width screen. The other projects have smaller captures,
  // which stay sharp beside the text.
  const compact = !flagships.some(({ slug }) => slug === project.slug);

  return (
    <article className="tint" style={projectColors(project)}>
      <header
        className={`finish on-board case-header ${compact ? "case-header--compact" : ""}`}
      >
        <Board plan={projectPlan} light={[0.72, 0.45]} every={1500} />
        <div className="page">
          <div data-anchor="column">
            <p>
              <AppLink to="/#works" className="case-back">
                <Icon name="left" size={16} />
                Work
              </AppLink>
            </p>
            <div className="case-top">
              <div className="case-intro" data-anchor="text">
                <div>
                  <p className="label text-accent">{project.category}</p>
                  <h1 tabIndex={-1} className="mt-3 text-h1 [overflow-wrap:anywhere]">
                    {project.name}
                  </h1>
                  <p className="mt-4 max-w-[30ch] text-h4 font-medium tracking-[-0.01em]">
                    {project.tagline}
                  </p>
                </div>
                <div>
                  <p className="max-w-[36rem] text-soft">{project.summary}</p>
                  <p className="mt-6 flex flex-wrap items-center gap-2.5">
                    {project.liveUrl && (
                      <ExternalLink
                        href={project.liveUrl}
                        className="action action--solid"
                      >
                        Visit {address}
                      </ExternalLink>
                    )}
                    {project.repoUrl && (
                      <ExternalLink
                        href={project.repoUrl}
                        className={project.liveUrl ? "action" : "action action--solid"}
                      >
                        Code on GitHub
                      </ExternalLink>
                    )}
                    {project.repoNote && (
                      <span className="text-small text-soft">{project.repoNote}</span>
                    )}
                  </p>
                </div>
              </div>

              <div data-anchor="lead" className="case-lead">
                {small ? (
                  <div className="grid grid-cols-2 gap-4">
                    {shots.map((shot) => (
                      <figure key={shot.media}>
                        <Picture
                          media={shot.media}
                          alt={shot.alt}
                          sizes="400px"
                          className="photo w-full [image-rendering:pixelated]"
                        />
                        <figcaption className="mt-3 text-small text-soft">
                          {shot.caption}
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                ) : (
                  <ShotButton
                    shot={project.lead}
                    label={project.name}
                    detail={address}
                    sizes={
                      compact
                        ? "(min-width: 1024px) 780px, 92vw"
                        : "(min-width: 1480px) 1320px, 92vw"
                    }
                    priority
                    onOpen={open(project.lead)}
                  />
                )}
              </div>
            </div>
            <Facts project={project} />
          </div>
        </div>
      </header>

      <div className="case-body on-board">
        <Board plan={caseRailPlan} light={[0.6, 0.2]} every={3400} />
        <div className="page py-[clamp(2rem,5vw,4.5rem)]">
          <div data-anchor="column">
            {project.sections.map((section) => (
              <section key={section.heading} className="case-row">
                <h2 className="max-w-[22ch] text-h4">{section.heading}</h2>
                <div>
                  <div className="grid max-w-[42rem] gap-4">
                    {section.body.map((paragraph) => (
                      <p key={paragraph}>{paragraph}</p>
                    ))}
                  </div>
                  {section.figures && (
                    <Figures
                      shots={section.figures}
                      label={project.name}
                      sizes="(min-width: 1024px) 960px, 92vw"
                      onOpen={open}
                    />
                  )}
                  {section.demo && (
                    <div className="mt-8">
                      <CaseDemo name={section.demo} />
                    </div>
                  )}
                </div>
              </section>
            ))}
            {project.highlights && (
              <PlainList title="Worth noting" items={project.highlights} />
            )}
            {project.limits && <PlainList title="Known limits" items={project.limits} />}

            {!small && first && (
              <section className="case-gallery" aria-labelledby="screens">
                <h2 id="screens" className="mb-6 text-h3">
                  Screens
                </h2>
                <div className={phone ? "gallery gallery--phone" : "gallery"}>
                  <ShotButton
                    shot={first}
                    label={project.name}
                    onOpen={open(first)}
                    sizes={`(min-width: 1024px) 950px, (min-width: 768px) 92vw, ${phoneWidth(first)}`}
                  />
                  {phone && (
                    <ShotButton
                      shot={phone}
                      label={project.name}
                      onOpen={open(phone)}
                      sizes="18rem"
                      className="w-[min(18rem,75vw)]"
                    />
                  )}
                </div>
                {rest.length > 0 && (
                  <Figures
                    shots={rest}
                    label={project.name}
                    sizes="(min-width: 1024px) 650px, 92vw"
                    onOpen={open}
                  />
                )}
              </section>
            )}
          </div>
        </div>
      </div>

      <Lightbox shots={shots} index={openShot} onChange={setOpenShot} />
      <MoreProjects project={project} />
    </article>
  );
}
