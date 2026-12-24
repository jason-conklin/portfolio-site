import {
  getDocument,
  PDFWorker,
  TextLayer,
  type PDFDocumentProxy,
  type PDFPageProxy,
} from "pdfjs-dist/legacy/build/pdf.mjs";

/*
 * The part that needs PDF.js. Only the résumé loads it, and only in the browser. It is the
 * build for older browsers, which is what makes it work in Safari.
 */

export interface PageLink {
  url: string;
  name: string;
  /** Fractions of the page. */
  box: { left: number; top: number; width: number; height: number };
}

export interface PdfPage {
  /** In CSS pixels at 100%. */
  width: number;
  height: number;
  links: readonly PageLink[];
  proxy: PDFPageProxy;
}

type Rect = [left: number, top: number, right: number, bottom: number];

const touches = (a: Rect, b: Rect) =>
  a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

async function readLinks(page: PDFPageProxy): Promise<PageLink[]> {
  const viewport = page.getViewport({ scale: 1 });
  const { width, height } = viewport;
  const [annotations, text] = await Promise.all([
    page.getAnnotations(),
    page.getTextContent(),
  ]);

  // Files often stack several areas for one link. Together they are one stop for the keyboard.
  const links: { url: string; rect: Rect }[] = [];
  for (const { subtype, url, rect } of annotations) {
    if (subtype !== "Link" || !url) continue;
    const [x1, y1] = viewport.convertToViewportPoint(rect[0], rect[1]);
    const [x2, y2] = viewport.convertToViewportPoint(rect[2], rect[3]);
    const box: Rect = [
      Math.min(x1, x2),
      Math.min(y1, y2),
      Math.max(x1, x2),
      Math.max(y1, y2),
    ];
    const same = links.find((link) => link.url === url && touches(link.rect, box));
    if (same) {
      const [left, top, right, bottom] = same.rect;
      same.rect = [
        Math.min(left, box[0]),
        Math.min(top, box[1]),
        Math.max(right, box[2]),
        Math.max(bottom, box[3]),
      ];
    } else links.push({ url: String(url), rect: box });
  }

  return links.map(({ url, rect: [left, top, right, bottom] }) => {
    const words = text.items.flatMap((item) => {
      if (!("str" in item)) return [];
      const [x, y] = viewport.convertToViewportPoint(
        Number(item.transform[4]),
        Number(item.transform[5]),
      );
      const middle = x + item.width / 2;
      return middle > left && middle < right && y > top && y <= bottom ? [item.str] : [];
    });
    return {
      url,
      name: words.join("").trim() || url.replace(/^(https?:\/\/(www\.)?|\w+:)/, ""),
      box: {
        left: left / width,
        top: top / height,
        width: (right - left) / width,
        height: (bottom - top) / height,
      },
    };
  });
}

/** Opens a document with a worker of its own. `close` gives back everything it holds. */
export function openPdf(data: Promise<ArrayBuffer>, port: Worker) {
  const worker = PDFWorker.create({ port });
  let document: PDFDocumentProxy | undefined;
  let closed = false;

  const pages = async (): Promise<PdfPage[]> => {
    const task = getDocument({ data: new Uint8Array(await data), worker });
    document = await task.promise;
    if (closed) void task.destroy();
    return Promise.all(
      Array.from({ length: document.numPages }, async (_, index) => {
        const proxy = await document!.getPage(index + 1);
        const { width, height } = proxy.getViewport({ scale: 1 });
        return { width, height, proxy, links: await readLinks(proxy) };
      }),
    );
  };

  const close = () => {
    closed = true;
    void Promise.resolve(document?.loadingTask.destroy()).finally(() => {
      worker.destroy();
      port.terminate();
    });
  };

  return { pages: pages(), close };
}

/** Draws a page `width` device pixels wide. Cancel it when the size changes meanwhile. */
export function drawPage({ proxy, width: pageWidth }: PdfPage, width: number) {
  const viewport = proxy.getViewport({ scale: width / pageWidth });
  const canvas = document.createElement("canvas");
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);
  const task = proxy.render({ canvas, viewport });
  return { canvas, done: task.promise, cancel: () => task.cancel() };
}

/** Fills `container` with the page's words, invisible and in place, to be read and selected. */
export function layText({ proxy }: PdfPage, container: HTMLElement) {
  const layer = new TextLayer({
    textContentSource: proxy.streamTextContent({ includeMarkedContent: true }),
    container,
    viewport: proxy.getViewport({ scale: 1 }),
  });
  return { done: layer.render(), cancel: () => layer.cancel() };
}
