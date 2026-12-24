import type { ReactNode } from "react";

import { Board } from "@/board/Board";
import { timelinePlan } from "@/board/plans";
import { AppLink } from "@/components/AppLink";
import { ExternalLink } from "@/components/ExternalLink";
import { Icon } from "@/components/Icon";
import { OrgLogo } from "@/components/OrgLogo";
import { education, jobs, type Job, type OrgId } from "@/content/experience";
import { toolNames } from "@/content/tools";

interface EntryHeadProps {
  org: OrgId;
  title: string;
  name: ReactNode;
  dates: ReactNode;
  place?: string;
}

/** Who on the left, when and where on the right. */
function EntryHead({ org, title, name, dates, place }: EntryHeadProps) {
  return (
    <div className="entry-head">
      <OrgLogo org={org} />
      <h3 className="text-h4">{title}</h3>
      <p className="entry-org text-small text-soft">{name}</p>
      <p className="label entry-dates">{dates}</p>
      {place && <p className="entry-place text-small text-soft">{place}</p>}
    </div>
  );
}

function jobDates({ startIso, start, endIso, end }: Job) {
  return (
    <>
      <time dateTime={startIso}>{start}</time> to{" "}
      {endIso ? <time dateTime={endIso}>{end}</time> : "present"}
    </>
  );
}

export function Experience() {
  return (
    <section
      id="experience"
      aria-labelledby="experience-title"
      className="on-board py-section"
    >
      <Board plan={timelinePlan} light={[0.35, 0.3]} every={2000} />
      <div className="page">
        <div className="timeline" data-anchor="column">
          <div className="timeline-head">
            <h2 id="experience-title" className="text-h2">
              Experience
            </h2>
            <p className="mt-4 max-w-[24rem] text-soft">
              Mobile and backend work today, frontend before that, and a computer science
              degree underneath.
            </p>
            <AppLink to="/resume" className="action mt-6">
              Full résumé
              <Icon name="right" size={16} />
            </AppLink>
          </div>

          <span className="timeline-spine" data-anchor="spine" aria-hidden="true" />

          <div className="timeline-entries">
            {jobs.map((job, i) => (
              <article key={job.id} className="entry" data-current={i === 0 || undefined}>
                <EntryHead
                  org={job.id}
                  title={job.role}
                  name={
                    job.href ? (
                      <ExternalLink href={job.href}>{job.company}</ExternalLink>
                    ) : (
                      job.company
                    )
                  }
                  dates={jobDates(job)}
                  place={job.place}
                />
                <ul className="mt-5 grid gap-3 text-[1rem]">
                  {job.points.slice(0, 2).map((point) => (
                    <li key={point} className="entry-point">
                      {point}
                    </li>
                  ))}
                </ul>
                <p className="entry-tools text-small text-soft">
                  {toolNames(job.uses).join(", ")}
                </p>
                {job.project && (
                  <AppLink
                    to={`/work/${job.project.slug}`}
                    className="link mt-2 inline-block py-2 text-small"
                  >
                    {job.project.label}
                  </AppLink>
                )}
              </article>
            ))}

            <article className="entry">
              <EntryHead
                org={education.id}
                title={education.degree}
                name={
                  <ExternalLink href={education.href}>{education.school}</ExternalLink>
                }
                dates={<time dateTime={education.dateIso}>{education.date}</time>}
              />
              <dl className="mt-5 grid gap-x-8 gap-y-4 text-small sm:grid-cols-2">
                {education.activities.map(({ title, term, text }) => (
                  <div key={title}>
                    <dt className="font-[550]">
                      {title}, {term}
                    </dt>
                    <dd className="mt-1 text-soft">{text}</dd>
                  </div>
                ))}
              </dl>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}
