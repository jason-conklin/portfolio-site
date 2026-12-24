import { Board } from "@/board/Board";
import { heroPlan } from "@/board/plans";
import { AppLink } from "@/components/AppLink";
import { Icon } from "@/components/Icon";
import { jobs } from "@/content/experience";
import { site } from "@/content/site";
import { Stage } from "@/stage/Stage";

export function Hero() {
  return (
    <section id="home" aria-labelledby="intro" className="on-board">
      <Board plan={heroPlan} light={[0.3, 0.72]} every={1000} drawIn />
      <div className="page">
        <div className="hero-grid" data-anchor="column">
          <div className="hero-copy">
            <p className="label uppercase tracking-[0.04em] text-[color:var(--gold-text)]">
              {site.name} / {site.role}
            </p>
            <h1 id="intro" tabIndex={-1} className="hero-title mt-5">
              Engineering software. <br className="[@media(max-width:19rem)]:hidden" />
              Designing experiences.
            </h1>
            <p className="mt-5 max-w-[29rem] text-lead text-soft">
              Full-stack software engineer building web and mobile applications, with a
              focus on thoughtful interfaces and reliable systems.
            </p>
            <p className="mt-7 flex flex-wrap gap-2.5">
              <AppLink to="/#works" className="action action--solid">
                See selected work
              </AppLink>
              <AppLink to="/resume" className="action">
                Read my résumé
                <Icon name="right" size={16} />
              </AppLink>
            </p>
            <p className="mt-7 flex items-center gap-3 text-small text-soft">
              <span className="contact-point" />
              <span>
                Software engineer at{" "}
                <AppLink to="/#experience" className="link text-ink">
                  {jobs[0].company}
                </AppLink>
              </span>
            </p>
          </div>
          <div className="hero-mark">
            <div data-anchor="mark" />
          </div>
          <Stage />
        </div>
      </div>
    </section>
  );
}
