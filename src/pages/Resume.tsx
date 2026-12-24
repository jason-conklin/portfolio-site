import pdf from "@/assets/jason-conklin-resume.pdf";
import { Board } from "@/board/Board";
import { documentPlan } from "@/board/plans";
import { ExternalLink } from "@/components/ExternalLink";
import { Icon } from "@/components/Icon";
import { site } from "@/content/site";
import { ResumeViewer } from "@/resume/ResumeViewer";

const FILE_NAME = "jason-conklin-resume.pdf";

/** The PDF is the résumé. Nothing on this page repeats it, so nothing can fall behind it. */
export default function ResumePage() {
  return (
    <div className="on-board resume">
      <Board plan={documentPlan} light={[0.5, 0.15]} every={3200} />
      <div className="page">
        <div className="resume-column" data-anchor="column">
          <header className="resume-head">
            <div>
              <p className="label mb-2 uppercase tracking-[0.04em] text-[color:var(--gold-text)]">
                Professional background
              </p>
              <h1 tabIndex={-1} className="text-h2">
                Résumé
              </h1>
              <p className="mt-1.5 text-soft">
                {site.name} &middot; {site.role}
              </p>
            </div>
            <p className="resume-actions">
              <a href={pdf} download={FILE_NAME} className="action action--solid">
                Download PDF
                <Icon name="down" size={18} />
              </a>
              <ExternalLink href={pdf} className="action">
                Open PDF
              </ExternalLink>
            </p>
          </header>
          <ResumeViewer url={pdf} fileName={FILE_NAME} />
        </div>
      </div>
    </div>
  );
}
