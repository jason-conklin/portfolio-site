import { Board } from "@/board/Board";
import { heroPlan } from "@/board/plans";
import { AppLink } from "@/components/AppLink";
import { Window } from "@/components/Window";

export default function NotFoundPage() {
  return (
    <section aria-labelledby="missing" className="on-board">
      <Board plan={heroPlan} light={[0.3, 0.7]} every={1100} drawIn />
      <div className="page">
        <div className="hero-grid" data-anchor="column">
          <div className="hero-copy">
            <h1 id="missing" tabIndex={-1} className="hero-title">
              This page isn&rsquo;t connected
            </h1>
            <p className="mt-5 max-w-[28rem] text-lead text-soft">
              It may have moved, or the address may be mistyped. Everything else still
              works.
            </p>
            <p className="mt-7 flex flex-wrap gap-2.5">
              <AppLink to="/#works" className="action action--solid">
                See selected work
              </AppLink>
              <AppLink to="/" className="action">
                Go home
              </AppLink>
            </p>
          </div>
          <div className="hero-mark">
            <div data-anchor="mark" />
          </div>
          <div className="stage" aria-hidden="true">
            <div data-anchor="window">
              <Window label="404" detail="No such page">
                <div className="stage-screen grid place-items-center">
                  <span className="label text-[clamp(3rem,9vw,7rem)] text-[color:var(--line-strong)]">
                    404
                  </span>
                </div>
              </Window>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
