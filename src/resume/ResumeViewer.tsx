import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import PdfWorker from "pdfjs-dist/legacy/build/pdf.worker.mjs?worker";

import { Icon } from "@/components/Icon";

import type { drawPage, layText, PdfPage } from "./pdf";
import { PdfPageView } from "./PdfPageView";

const LEVELS = [1, 1.25, 1.5, 2, 2.5, 3];
const WIDEST = 2000; // CSS pixels. Past this a page is only bigger, not easier to read.

type Status = "loading" | "ready" | "failed";
interface Opened {
  pages: readonly PdfPage[];
  draw: typeof drawPage;
  lay: typeof layText;
}

async function fetchPdf(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`The résumé answered with ${response.status}`);
  return response.arrayBuffer();
}

const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Shows the PDF itself. The page's own scrolling does the reading; only a page that has been
 * enlarged past its frame scrolls inside it, and only sideways.
 */
export function ResumeViewer({ url, fileName }: { url: string; fileName: string }) {
  const scroller = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [opened, setOpened] = useState<Opened>();
  const [zoom, setZoom] = useState(1);
  const [most, setMost] = useState(LEVELS[LEVELS.length - 1]);
  /** The point of the document that stays put while its size changes. */
  const held = useRef<{ x: number; y: number; at: number }>();

  useEffect(() => {
    let current = true;
    let close = () => port.terminate();
    const fail = () => {
      if (!current) return;
      setStatus("failed");
      setOpened(undefined);
    };
    // All three start together: the file, the worker and the code between them.
    const port = new PdfWorker();
    const broken = new Promise<never>((_, reject) => {
      port.addEventListener("error", () => reject(new Error("The PDF worker failed")));
    });
    const data = fetchPdf(url);
    data.catch(() => {}); // Handled below, once there is code to hand it to.
    const open = async () => {
      const { openPdf, drawPage: draw, layText: lay } = await import("./pdf");
      if (!current) return;
      const file = openPdf(data, port);
      close = file.close;
      const pages = await Promise.race([file.pages, broken]);
      if (current) setOpened({ pages, draw, lay });
    };
    Promise.race([open(), broken]).catch(fail);
    return () => {
      current = false;
      close();
    };
  }, [url]);

  const onDrawn = useCallback(() => setStatus("ready"), []);
  const onFail = useCallback(() => setStatus("failed"), []);

  useEffect(() => {
    const element = scroller.current;
    if (!element) return;
    const observer = new ResizeObserver(([{ contentRect }]) => {
      const limit = WIDEST / contentRect.width;
      setMost(LEVELS.filter((level) => level <= limit).at(-1) ?? 1);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [status]);

  const shown = Math.min(zoom, most);

  const zoomTo = (next: number) => {
    const page = scroller.current?.firstElementChild?.getBoundingClientRect();
    const frame = scroller.current?.getBoundingClientRect();
    if (page && frame) {
      const top = bar.current?.getBoundingClientRect().bottom ?? 0;
      // From the top while the top is in view, otherwise from the middle of the screen.
      const at = page.top >= top - 1 ? page.top : (top + window.innerHeight) / 2;
      held.current = {
        // Where the lines begin stays in view until someone moves sideways.
        x:
          scroller.current!.scrollLeft < 1
            ? 0
            : (frame.left + frame.width / 2 - page.left) / page.width,
        y: (Math.min(at, page.bottom) - page.top) / page.height,
        at: Math.min(at, page.bottom),
      };
    }
    setZoom(next);
  };

  useBeforePaint(() => {
    const point = held.current;
    const page = scroller.current?.firstElementChild?.getBoundingClientRect();
    if (!point || !page || !scroller.current) return;
    held.current = undefined;
    scroller.current.scrollLeft = point.x * page.width - scroller.current.clientWidth / 2;
    const now = scroller.current.firstElementChild!.getBoundingClientRect();
    window.scrollBy({
      top: now.top + point.y * now.height - point.at,
      behavior: "instant",
    });
  }, [shown]);

  const larger = LEVELS.find((level) => level > shown && level <= most);
  const smaller = [...LEVELS].reverse().find((level) => level < shown);
  const percent = `${Math.round(shown * 100)}%`;
  const count = opened?.pages.length;

  if (status === "failed") {
    return (
      <div className="viewer viewer--failed" role="alert">
        <h2 className="text-h4">The résumé can&rsquo;t be shown here</h2>
        <p className="text-soft">
          The buttons above still open and download the PDF. You can also try again.
        </p>
        {/* All of it, as browsers remember code that failed to load. */}
        <button type="button" className="action" onClick={() => window.location.reload()}>
          Try again
        </button>
      </div>
    );
  }

  return (
    <section
      className="viewer"
      aria-label="Résumé document"
      aria-busy={status === "loading"}
      data-status={status}
      data-anchor="window"
    >
      <div ref={bar} className="viewer-bar">
        <p className="label viewer-name">
          <span>{fileName}</span>
          <span className="viewer-count">
            {count ? `${count} ${count === 1 ? "page" : "pages"}` : "Loading"}
          </span>
        </p>
        <div role="group" aria-label="Zoom" className="viewer-zoom">
          <button
            type="button"
            className="icon-button"
            aria-label="Zoom out"
            aria-disabled={!smaller}
            onClick={() => smaller && zoomTo(smaller)}
          >
            <Icon name="minus" size={16} />
          </button>
          <button
            type="button"
            className="viewer-percent label"
            aria-label={`${percent}, fit to width`}
            aria-disabled={shown === 1}
            onClick={() => shown !== 1 && zoomTo(1)}
          >
            {percent}
          </button>
          <button
            type="button"
            className="icon-button"
            aria-label="Zoom in"
            aria-disabled={!larger}
            onClick={() => larger && zoomTo(larger)}
          >
            <Icon name="plus" size={16} />
          </button>
        </div>
        <span role="status" className="sr-only">
          {status === "loading" ? "Loading the résumé" : `Résumé at ${percent}`}
        </span>
      </div>

      <div
        ref={scroller}
        className="viewer-scroll"
        {...(shown > 1
          ? {
              tabIndex: 0,
              role: "region",
              "aria-label": "Enlarged résumé, scrolls sideways",
            }
          : {})}
      >
        <div className="viewer-pages" style={{ width: `${shown * 100}%` }}>
          {opened ? (
            opened.pages.map((page, index) => (
              <PdfPageView
                key={index}
                page={page}
                draw={opened.draw}
                lay={opened.lay}
                onDrawn={onDrawn}
                onFail={onFail}
              />
            ))
          ) : (
            // Holds the place of a US Letter page.
            <div className="pdf-page" style={{ aspectRatio: "612 / 792" }}>
              <noscript>
                <p className="viewer-note">
                  Showing the résumé here needs JavaScript. The buttons above open and
                  download the PDF without it.
                </p>
              </noscript>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
