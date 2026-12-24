import { Board } from "@/board/Board";
import { aboutPlan } from "@/board/plans";
import { Picture } from "@/components/Picture";
import { education } from "@/content/experience";
import { site } from "@/content/site";

export function About() {
  return (
    <section id="about" aria-labelledby="about-title" className="on-board about-section">
      <Board plan={aboutPlan} light={[0.25, 0.4]} every={3600} />
      <div className="page">
        <div className="about" data-anchor="column">
          <div className="about-head">
            <p className="label uppercase tracking-[0.04em] text-[color:var(--gold-text)]">
              About me
            </p>
            <h2 id="about-title" className="about-title">
              The whole stack, with an eye for the interface
            </h2>
          </div>

          {/* Childhood, degree, today: the board wires the three together in that order. */}
          <div className="about-photos">
            <figure className="about-portrait" data-anchor="portrait">
              <Picture
                media="jason-portrait"
                alt="Portrait of Jason Conklin in a dark suit and tie."
                sizes="(min-width: 1024px) 360px, (min-width: 576px) 36vw, 272px"
                className="photo aspect-square w-full"
              />
            </figure>
            <div className="about-pair">
              <figure>
                <div data-anchor="childhood">
                  <Picture
                    media="jason-childhood"
                    alt="Jason as a small child in a red sweater, one hand on a mouse, grinning beside a laptop."
                    sizes="(min-width: 1024px) 175px, (min-width: 576px) 29vw, 46vw"
                    className="photo aspect-[4/5] w-full object-cover object-[40%_50%]"
                  />
                </div>
                <figcaption>Where it all started.</figcaption>
              </figure>
              <figure>
                <div data-anchor="graduation">
                  <Picture
                    media="jason-graduation"
                    alt="Jason in cap and gown on the NJIT campus, holding a diploma cover."
                    sizes="(min-width: 1024px) 175px, (min-width: 576px) 29vw, 46vw"
                    className="photo aspect-[4/5] w-full object-cover object-bottom"
                  />
                </div>
                <figcaption>
                  NJIT &middot; Class of {education.date.split(" ")[1]}
                </figcaption>
              </figure>
            </div>
          </div>

          <div className="about-body">
            <p className="about-lead">
              I&rsquo;m a full-stack software engineer with a passion for building
              intuitive, thoughtfully designed digital&nbsp;experiences.
            </p>
            <div className="about-text">
              <p>
                I care about the details that make a product feel intentional &mdash; from
                layout, hierarchy, and motion to the way people
                interact&nbsp;with&nbsp;it.
              </p>
              <p>
                That same attention extends beyond the interface, into the APIs, data,
                authentication, and architecture that make a product work reliably.
              </p>
            </div>
            <dl className="about-facts">
              <div>
                <dt>Based in</dt>
                <dd>{site.location}</dd>
              </div>
              <div>
                <dt>Studied</dt>
                <dd>
                  {education.degree}, NJIT, {education.date.split(" ")[1]}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
