import { useEffect, useRef, useState } from "react";

import type { drawPage, layText, PdfPage } from "./pdf";

const MOST_PIXELS = 16_000_000; // What iOS allows one canvas.
const LEAST_WIDTH = 2000; // On touch screens, so that a pinched page stays sharp.
const PRINT_WIDTH = 2550; // 300 dots an inch on US Letter.
const PRINT_AFTER_MS = 1500;
const SETTLE_MS = 140; // Until a size that is being changed counts.

function pixelWidth(cssWidth: number, ratio: number) {
  const touch = window.matchMedia("(pointer: coarse)").matches;
  const wanted = Math.max(cssWidth * window.devicePixelRatio, touch ? LEAST_WIDTH : 0);
  return Math.round(Math.min(wanted, Math.sqrt(MOST_PIXELS * ratio)));
}

interface PdfPageViewProps {
  page: PdfPage;
  draw: typeof drawPage;
  lay: typeof layText;
  onDrawn: () => void;
  onFail: () => void;
}

/** One page: its picture, its words on top of that, and its links on top of those. */
export function PdfPageView({ page, draw, lay, onDrawn, onFail }: PdfPageViewProps) {
  const root = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const [cssWidth, setCssWidth] = useState(0);
  const [pixels, setPixels] = useState(0);
  const [print, setPrint] = useState<string>();
  const { width, height } = page;

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let timer = 0;
    const measure = () => {
      const next = element.getBoundingClientRect().width;
      if (!next) return;
      setCssWidth(next);
      window.clearTimeout(timer);
      // The first drawing doesn't wait. Later ones replace a picture that is already there.
      timer = window.setTimeout(
        () => setPixels(pixelWidth(next, width / height)),
        paper.current?.firstChild ? SETTLE_MS : 0,
      );
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    window.addEventListener("resize", measure); // Also when the browser's own zoom changes.
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [width, height]);

  useEffect(() => {
    if (!pixels) return;
    let current = true;
    const { canvas, done, cancel } = draw(page, pixels);
    done.then(
      () => {
        if (!current) return;
        const old = paper.current?.querySelector("canvas");
        paper.current?.replaceChildren(canvas);
        if (old) {
          old.width = 0; // Safari holds on to the memory otherwise.
          paper.current?.setAttribute("data-again", ""); // Only the first one fades in.
        }
        onDrawn();
      },
      () => current && onFail(),
    );
    return () => {
      current = false;
      cancel();
    };
  }, [page, pixels, draw, onDrawn, onFail]);

  // Printing can't wait for a drawing, so a finer one is made ahead, once nothing else is due.
  const drawn = pixels > 0 && pixels < PRINT_WIDTH;
  useEffect(() => {
    if (!drawn || window.matchMedia("(pointer: coarse)").matches) return;
    let current = true;
    let cancel = () => {};
    let address = "";
    const timer = window.setTimeout(() => {
      const drawing = draw(page, PRINT_WIDTH);
      cancel = drawing.cancel;
      drawing.done.then(
        () =>
          drawing.canvas.toBlob((blob) => {
            drawing.canvas.width = 0;
            if (!blob || !current) return;
            address = URL.createObjectURL(blob);
            setPrint(address);
          }),
        () => {}, // Then the one on screen is printed.
      );
    }, PRINT_AFTER_MS);
    return () => {
      current = false;
      window.clearTimeout(timer);
      cancel();
      URL.revokeObjectURL(address);
    };
  }, [page, draw, drawn]);

  useEffect(() => {
    const container = words.current;
    if (!container) return;
    const { done, cancel } = lay(page, container);
    done.catch(() => {}); // Without it the page can still be read, and opened as a file.
    return () => {
      cancel();
      container.replaceChildren();
    };
  }, [page, lay]);

  useEffect(() => {
    const element = paper.current;
    return () => {
      const canvas = element?.querySelector("canvas");
      if (canvas) canvas.width = 0;
    };
  }, []);

  return (
    <div
      ref={root}
      className="pdf-page"
      style={
        {
          aspectRatio: `${width} / ${height}`,
          "--total-scale-factor": cssWidth / width,
        } as React.CSSProperties
      }
    >
      <div ref={paper} className="pdf-paper" aria-hidden="true" />
      {print && <img src={print} alt="" className="pdf-print" />}
      <div ref={words} className="textLayer" />
      {page.links.map(({ url, name, box }) => {
        const outside = /^https?:/.test(url);
        return (
          <a
            key={`${url} ${box.top} ${box.left}`}
            href={url}
            className="pdf-link"
            aria-label={outside ? `${name} (opens in a new tab)` : name}
            style={{
              left: `${box.left * 100}%`,
              top: `${(box.top + box.height / 2) * 100}%`,
              width: `${box.width * 100}%`,
              height: `${box.height * 100}%`,
            }}
            {...(outside ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          />
        );
      })}
    </div>
  );
}
