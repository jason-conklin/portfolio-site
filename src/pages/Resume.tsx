import type { ReactNode } from "react";

import pdf from "@/assets/jason-conklin-resume.pdf";
import { Board } from "@/board/Board";
import { railPlan } from "@/board/plans";
import { AppLink } from "@/components/AppLink";
import { ExternalLink } from "@/components/ExternalLink";
import { Icon } from "@/components/Icon";
import { education, jobs, resumeSkills, summary } from "@/content/experience";
import { flagships } from "@/content/projects";
import { site } from "@/content/site";

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="sheet-block">
      <h2 className="text-h4">{title}</h2>
      <div className="grid gap-8">{children}</div>
    </section>
  );
}

function EntryHeading({ title, detail }: { title: ReactNode; detail: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-6">
      <h3 className="text-[1.0625rem] font-semibold tracking-normal">{title}</h3>
      <p className="text-small text-soft">{detail}</p>
    </div>
  );
}

export default function ResumePage() {
  return (
    <div className="on-board py-[clamp(1.25rem,4vw,3.5rem)]">
      <Board plan={railPlan} light={[0.5, 0.15]} every={3200} />
      <div className="page">
        <div className="sheet" data-anchor="column">
          <div className="mb-8 grid gap-x-10 gap-y-6 lg:grid-cols-[1fr_auto] lg:items-start">
            <div>
              <h1 tabIndex={-1} className="text-h2">
                {site.name}
              </h1>
              <p className="mt-2 text-lead text-soft">
                {site.role}. {site.location}.
              </p>
              <p className="sheet-profiles mt-3 flex flex-wrap gap-x-7">
                <a
                  href={`mailto:${site.email}`}
                  className="link inline-block min-w-0 py-2 [overflow-wrap:anywhere]"
                >
                  {site.email}
                </a>
                {site.profiles.slice(0, 2).map(({ label, href }) => (
                  <ExternalLink
                    key={label}
                    href={href}
                    className="link inline-block py-2"
                  >
                    {label}
                  </ExternalLink>
                ))}
              </p>
            </div>
            <div className="no-print flex flex-wrap gap-3">
              <a
                href={pdf}
                download="Jason-Conklin-Resume.pdf"
                className="action action--solid"
              >
                Download PDF
                <Icon name="down" size={18} />
              </a>
              <ExternalLink href={pdf} className="action">
                Open PDF
              </ExternalLink>
            </div>
          </div>

          <Block title="Summary">
            <p>{summary}</p>
          </Block>

          <Block title="Experience">
            {jobs.map((job) => (
              <article key={job.id}>
                <EntryHeading
                  title={`${job.role}, ${job.company}`}
                  detail={`${job.start} to ${job.end.toLowerCase() === "present" ? "present" : job.end}. ${job.place}.`}
                />
                <ul className="mt-4 grid gap-2.5">
                  {job.points.map((point) => (
                    <li key={point} className="entry-point">
                      {point}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </Block>

          <Block title="Products">
            {flagships.map((project) => (
              <article key={project.slug}>
                <EntryHeading
                  title={
                    <AppLink to={`/work/${project.slug}`} className="link">
                      {project.name}
                    </AppLink>
                  }
                  detail={project.year}
                />
                <p className="mt-3">{project.summary}</p>
                <p className="mt-2 text-small text-soft">{project.stack}</p>
              </article>
            ))}
          </Block>

          <Block title="Skills">
            <dl className="grid gap-4">
              {resumeSkills.map(({ label, items }) => (
                <div key={label} className="grid gap-x-8 sm:grid-cols-[12rem_1fr]">
                  <dt className="font-medium">{label}</dt>
                  <dd>{items}</dd>
                </div>
              ))}
            </dl>
          </Block>

          <Block title="Education">
            <EntryHeading
              title={`${education.degree}, ${education.school}`}
              detail={`${education.date}. ${education.place}.`}
            />
          </Block>
        </div>
      </div>
    </div>
  );
}
