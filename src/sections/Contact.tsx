import { useEffect, useState } from "react";

import { Board } from "@/board/Board";
import { contactPlan } from "@/board/plans";
import { AppLink } from "@/components/AppLink";
import { Icon } from "@/components/Icon";
import { site } from "@/content/site";

function CopyEmail() {
  const [result, setResult] = useState<"copied" | "failed">();

  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(undefined), 4000);
    return () => clearTimeout(timer);
  }, [result]);

  const copy = () =>
    navigator.clipboard.writeText(site.email).then(
      () => setResult("copied"),
      () => setResult("failed"),
    );

  return (
    <>
      <button type="button" className="action" onClick={() => void copy()}>
        <Icon name={result === "copied" ? "check" : "copy"} size={18} />
        {result === "copied" ? "Copied" : "Copy address"}
      </button>
      <span role="status" className={result === "failed" ? "self-center" : "sr-only"}>
        {result === "copied" && "Email address copied"}
        {result === "failed" &&
          "Copying is blocked here. Select the address above instead."}
      </span>
    </>
  );
}

export function Contact() {
  return (
    <section id="contact" aria-labelledby="contact-title" className="on-board py-section">
      <Board plan={contactPlan} light={[0.72, 0.5]} every={900} />
      <div className="page">
        <div className="contact" data-anchor="column">
          <div>
            <h2 id="contact-title" className="text-h2">
              Let&rsquo;s talk
            </h2>
            <p className="mt-4 max-w-[28rem] text-lead text-soft">
              About a role, a project, or anything on this page. Email comes straight to
              me.
            </p>
            <div className="contact-panel">
              <p className="text-h4 font-medium [overflow-wrap:anywhere]">{site.email}</p>
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <a href={`mailto:${site.email}`} className="action action--solid">
                  <Icon name="mail" size={18} />
                  Write an email
                </a>
                <CopyEmail />
              </div>
              <ul className="contact-links">
                <li>
                  <AppLink to="/resume">
                    Résumé
                    <Icon name="right" size={16} />
                  </AppLink>
                </li>
                {site.profiles.map(({ label, href }) => (
                  <li key={label}>
                    <a href={href} target="_blank" rel="noreferrer">
                      {label}
                      <span className="sr-only"> (opens in a new tab)</span>
                      <Icon name="external" size={16} />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="contact-mark">
            <div data-anchor="mark" />
          </div>
        </div>
      </div>
    </section>
  );
}
