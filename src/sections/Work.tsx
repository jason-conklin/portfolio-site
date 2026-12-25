import type { ReactNode } from "react";

import { Board, type Plan } from "@/board/Board";
import { bayPlan, mapPlan, railPlan, rowPlan } from "@/board/plans";
import { AppLink } from "@/components/AppLink";
import { ExternalLink } from "@/components/ExternalLink";
import { Icon } from "@/components/Icon";
import { Picture } from "@/components/Picture";
import { Phone, Window } from "@/components/Window";
import { projectColors } from "@/content/color";
import { flagships, otherProjects, type Project } from "@/content/projects";
import { toolNames } from "@/content/tools";
import { LazyMap } from "@/demos/LazyMap";

const [applictus, giftperch, statestats] = flagships;

function ProductText({ project, built }: { project: Project; built: string }) {
  return (
    <div className="bay-text" data-anchor="text">
      <p className="label text-accent">
        {project.category}, {project.year}
      </p>
      <h3 id={`work-${project.slug}`} className="mt-3 text-h3">
        {project.name}
      </h3>
      <p className="mt-3 text-h4 font-medium tracking-[-0.01em]">{project.tagline}</p>
      <p className="mt-3 text-small text-soft">{project.summary}</p>
      <p className="mt-4 text-small">{built}</p>
      <p className="mt-6 flex flex-wrap gap-2.5">
        <AppLink to={`/work/${project.slug}`} className="action action--solid">
          Case study
          <span className="sr-only">: {project.name}</span>
          <Icon name="right" size={16} />
        </AppLink>
        {project.liveUrl && (
          <ExternalLink href={project.liveUrl} className="action">
            {project.liveUrl.replace("https://", "")}
          </ExternalLink>
        )}
      </p>
    </div>
  );
}

/** One product on its own board, plugged into the page's rail. */
function Bay({
  project,
  plan,
  light,
  className,
  children,
}: {
  project: Project;
  plan: Plan;
  light: readonly [number, number];
  className: string;
  children: ReactNode;
}) {
  return (
    <div className="on-board bay-row">
      <Board plan={rowPlan} light={[0.9, 0.5]} every={3400} />
      <div className="page">
        <div data-anchor="column">
          <article
            data-anchor="bay"
            data-project
            className={`bay finish on-board ${className}`}
            style={projectColors(project)}
            aria-labelledby={`work-${project.slug}`}
          >
            <Board plan={plan} light={light} every={2300} />
            {children}
          </article>
        </div>
      </div>
    </div>
  );
}

function Flagships() {
  return (
    <>
      {/* Applictus: one row of the dashboard, wired to the panel that explains it. */}
      <Bay
        project={applictus}
        plan={bayPlan}
        light={[0.62, 0.4]}
        className="bay--applictus"
      >
        <ProductText
          project={applictus}
          built="Node.js, Express, PostgreSQL, vanilla JavaScript"
        />
        <div className="why" data-anchor="window">
          <Window label="Dashboard" className="why-list">
            <div data-shot className="relative">
              <Picture
                media="applictus-dashboard"
                alt={applictus.lead.alt}
                sizes="(min-width: 1024px) 660px, 92vw"
                className="why-dashboard"
              />
              <span className="why-trace" aria-hidden="true" />
            </div>
          </Window>
          <div className="why-phone">
            <Phone
              media="applictus-phone"
              alt="Applictus on a phone: the same counts, with applications as cards."
              sizes="240px"
            />
          </div>
          <div className="why-panel">
            <Window label="Why it says Rejected">
              <Picture
                media="applictus-reasoning"
                alt="Panel for one application: marked as rejected based on a rejection email, with the phrase that triggered it, above a timeline of both emails received."
                sizes="(min-width: 1024px) 370px, 80vw"
                className="why-reason"
              />
            </Window>
          </div>
        </div>
      </Bay>

      {/* GiftPerch: the dashboard, and gift ideas for one person on a narrow screen. */}
      <Bay
        project={giftperch}
        plan={bayPlan}
        light={[0.35, 0.45]}
        className="bay--giftperch"
      >
        <ProductText
          project={giftperch}
          built="Next.js, TypeScript, Supabase, OpenAI API"
        />
        <div className="gift" data-anchor="window">
          <Window label="Occasions and gift ideas" className="gift-window">
            <div data-shot>
              <Picture
                media="giftperch-dashboard"
                alt="The GiftPerch dashboard: counts of recipients and gift idea runs, the next occasion, a list of upcoming birthdays and holidays, and recent gift ideas."
                sizes="(min-width: 1536px) 1080px, (min-width: 1024px) 70vw, 102vw"
                className="gift-screen"
              />
            </div>
          </Window>
          <div className="gift-phone">
            <Phone
              media="giftperch-ideas"
              alt="The Gift Ideas page on a narrow screen: a form to choose a person and an occasion, above fishing gifts suggested for Dad."
              sizes="(min-width: 640px) 220px, 26vw"
            />
          </div>
        </div>
      </Bay>

      {/* StateStats: not a picture of the map, the map. */}
      <Bay
        project={statestats}
        plan={mapPlan}
        light={[0.68, 0.45]}
        className="bay--statestats"
      >
        <ProductText
          project={statestats}
          built="Next.js, TypeScript, D3.js, Prisma, PostgreSQL"
        />
        <LazyMap />
      </Bay>
    </>
  );
}

function TilePicture({ project }: { project: Project }) {
  if (project.slug === "road-segmentation") {
    // The model's input and output are 256 pixels square, so show both, side by side.
    return (
      <div className="tile-pair">
        {[project.lead, ...project.gallery].map(({ media }) => (
          <Picture key={media} media={media} alt="" sizes="256px" />
        ))}
      </div>
    );
  }
  return (
    <Window label={project.name} className="tile-window">
      <div data-shot>
        <Picture
          media={project.preview ?? project.lead.media}
          alt=""
          sizes="(min-width: 1024px) 640px, 92vw"
          className="tile-screen"
        />
      </div>
    </Window>
  );
}

function MoreProjects() {
  return (
    <div id="projects" className="on-board pt-[clamp(3.5rem,6vw,5.5rem)]">
      <Board plan={railPlan} light={[0.4, 0.3]} every={3000} />
      <div className="page">
        <div data-anchor="column">
          <div className="section-head">
            <h2 className="text-h2">More projects</h2>
            <p className="max-w-[30rem] text-soft">
              Services, prototypes, research and team projects. Each has its own page.
            </p>
          </div>
          <ul className="tiles">
            {otherProjects.map((project: Project) => (
              <li key={project.slug} className="tile-place">
                <AppLink
                  to={`/work/${project.slug}`}
                  className="tile tint"
                  style={projectColors(project)}
                  data-project
                >
                  <span className="tile-picture finish" aria-hidden="true">
                    <TilePicture project={project} />
                  </span>
                  <span className="tile-text">
                    <span className="label flex justify-between gap-4 text-accent">
                      <span>{project.category}</span>
                      <span className="text-soft">{project.year}</span>
                    </span>
                    <span className="mt-2.5 block text-h4 font-medium tracking-[-0.015em]">
                      {project.name}
                    </span>
                    <span className="mt-1.5 block text-small text-soft">
                      {project.tagline}
                    </span>
                    <span className="mt-auto block pt-4 text-small">
                      {toolNames(project.uses.slice(0, 4)).join(", ")}
                    </span>
                  </span>
                </AppLink>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function Work() {
  return (
    <section id="works" aria-labelledby="works-title">
      <div className="on-board">
        <Board plan={railPlan} light={[0.2, 0.6]} />
        <div className="page pb-8 pt-[clamp(3.5rem,6vw,5.5rem)]">
          <div className="section-head !mb-0" data-anchor="column">
            <h2 id="works-title" className="text-h2">
              Selected work
            </h2>
            <p className="max-w-[30rem] text-soft">
              Three products I designed, built and run myself, from the database to the
              last pixel.
            </p>
          </div>
        </div>
      </div>
      <Flagships />
      <MoreProjects />
    </section>
  );
}
