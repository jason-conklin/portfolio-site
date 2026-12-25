import { readFileSync } from "node:fs";

import { expect, test, type Page } from "@playwright/test";

const source = readFileSync("src/assets/jason-conklin-resume.pdf");
const PDF = /\/jason-conklin-resume\.pdf$/;
const PDF_CODE = /\/assets\/pdf[-.][^/]*\.js$|\.pdf$/;

const viewer = (page: Page) => page.locator(".viewer");
const paper = (page: Page) => page.locator(".pdf-paper canvas");
const zoom = (page: Page, name: string) =>
  page.getByRole("group", { name: "Zoom" }).getByRole("button", { name });
const mainNav = (page: Page) => page.getByRole("navigation", { name: "Main" });

async function openResume(page: Page) {
  await page.goto("/resume");
  await expect(viewer(page)).toHaveAttribute("data-status", "ready", { timeout: 15_000 });
}

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

/** Playwright's own click scrolls the page for anything in a sticky header. People's don't. */
const press = (page: Page, selector: string) =>
  page
    .locator(selector)
    .locator("visible=true")
    .first()
    .evaluate((node: HTMLElement) => node.click());

test("the page shows the PDF itself @all", async ({ page }) => {
  await openResume(page);
  await expect(page.locator("h1")).toHaveText("Résumé");
  await expect(page.locator(".pdf-page")).toHaveCount(1);
  await expect(viewer(page)).toContainText("1 page");

  // Its words, in place over its picture.
  const words = page.locator(".textLayer");
  for (const heading of ["Summary", "Experience", "Education", "Technical Skills"]) {
    await expect(words.getByText(heading, { exact: true })).toBeAttached();
  }
  const drawn = await paper(page).evaluate((canvas: HTMLCanvasElement) => {
    const { width, height } = canvas;
    const { data } = canvas.getContext("2d")!.getImageData(0, 0, width, height);
    let dark = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i] < 90) dark += 1;
    return { ratio: width / height, dark: dark / (width * height) };
  });
  expect(drawn.ratio).toBeCloseTo(8.5 / 11, 2);
  expect(drawn.dark).toBeGreaterThan(0.01);
  expect(drawn.dark).toBeLessThan(0.3);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test("the words lie on the picture, so selecting them works", async ({ page }) => {
  await openResume(page);
  const title = page.locator(".textLayer").getByText("Technical Skills", { exact: true });
  const box = (await title.boundingBox())!;
  // The heading's ink is inside its box. Just above it there is next to none.
  const dark = await paper(page).evaluate((canvas: HTMLCanvasElement, at) => {
    const frame = canvas.getBoundingClientRect();
    const scale = canvas.width / frame.width;
    const count = (top: number) => {
      const { data } = canvas
        .getContext("2d")!
        .getImageData(
          (at.x - frame.left) * scale,
          (top - frame.top) * scale,
          at.width * scale,
          at.height * scale,
        );
      return data.filter((value, i) => i % 4 === 0 && value < 90).length;
    };
    return { on: count(at.y), above: count(at.y - at.height * 1.05) };
  }, box);
  expect(dark.on).toBeGreaterThan(100);
  expect(dark.above).toBeLessThan(dark.on / 20);

  await title.dblclick();
  expect(await page.evaluate(() => String(getSelection()).trim())).toMatch(
    /Technical|Skills/,
  );
});

test("every address of the PDF gives the original file", async ({ page, request }) => {
  const shown = page.waitForResponse(PDF);
  await openResume(page);
  expect((await shown).headers()["content-type"]).toContain("application/pdf");

  const open = page.getByRole("link", { name: /Open PDF/ });
  await expect(open).toHaveAttribute("target", "_blank");
  await expect(open).toHaveAttribute("rel", /noreferrer/);
  const download = page.getByRole("link", { name: "Download PDF" });
  const address = await download.getAttribute("href");
  expect(await open.getAttribute("href")).toBe(address);
  expect((await shown).url()).toBe(new URL(address!, page.url()).href);
  // Not a name that changes with every version, or tabs left open would lose the file.
  expect(address).toBe("/jason-conklin-resume.pdf");

  const file = await request.get(address!);
  expect(file.status()).toBe(200);
  expect(file.headers()["content-type"]).toContain("application/pdf");
  expect(Buffer.compare(await file.body(), source)).toBe(0);
});

test("the document's links work, one stop each", async ({ page }) => {
  await openResume(page);
  const links = page.locator(".pdf-page a");
  await expect(links).toHaveCount(7);
  const applictus = page.getByRole("link", { name: "Applictus (opens in a new tab)" });
  await expect(applictus).toHaveAttribute("href", "https://www.applictus.com/");
  await expect(applictus).toHaveAttribute("rel", "noopener noreferrer");
  await expect(applictus).toHaveAttribute("target", "_blank");
  await expect(
    page.locator(".pdf-page").getByRole("link", { name: "jasonconklin.dev@gmail.com" }),
  ).toHaveAttribute("href", "mailto:jasonconklin.dev@gmail.com");
});

test("zooming enlarges the document and never the page @all", async ({ page }) => {
  await openResume(page);
  const width = () =>
    page.locator(".pdf-page").evaluate((node) => node.getBoundingClientRect().width);
  const fit = await width();
  await expect(zoom(page, "Zoom out")).toHaveAttribute("aria-disabled", "true");

  await zoom(page, "Zoom in").click();
  await expect(zoom(page, "fit to width")).toHaveText("125%");
  expect((await width()) / fit).toBeCloseTo(1.25, 1);
  await zoom(page, "Zoom in").click();
  await expect(zoom(page, "fit to width")).toHaveText("150%");
  expect(await overflow(page)).toBeLessThanOrEqual(0);

  // The lines still begin in view.
  await expect
    .poll(() => page.locator(".viewer-scroll").evaluate((node) => node.scrollLeft))
    .toBe(0);

  // It is drawn again for its new size, not stretched.
  const sharp = () =>
    paper(page).evaluate(
      (canvas: HTMLCanvasElement) =>
        canvas.width / canvas.getBoundingClientRect().width / devicePixelRatio,
    );
  await expect.poll(sharp).toBeGreaterThan(0.98);

  await zoom(page, "Zoom out").click();
  await expect(zoom(page, "fit to width")).toHaveText("125%");
  await zoom(page, "fit to width").click();
  await expect(zoom(page, "fit to width")).toHaveText("100%");
  expect(await width()).toBeCloseTo(fit, 0);
});

test("zoom works from the keyboard, and so does the enlarged page", async ({ page }) => {
  await openResume(page);
  await zoom(page, "Zoom in").focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await expect(viewer(page).getByRole("status")).toHaveText("Résumé at 150%");
  const area = page.getByRole("region", { name: /Enlarged résumé/ });
  await area.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => area.evaluate((node) => node.scrollLeft)).toBeGreaterThan(0);
});

test("changing the theme leaves the document alone", async ({ page }) => {
  let fetched = 0;
  page.on("request", (request) => {
    if (PDF.test(request.url())) fetched += 1;
  });
  await openResume(page);
  const drawn = () =>
    page.locator(".pdf-paper canvas").evaluate((node: HTMLCanvasElement) => node.width);
  const small = await drawn();
  await zoom(page, "Zoom in").click();
  await expect.poll(drawn).toBeGreaterThan(small);
  await page.evaluate(() => window.scrollTo({ top: 500, behavior: "instant" }));
  const look = () =>
    page.evaluate(() => {
      const canvas = document.querySelector<HTMLCanvasElement>(".pdf-paper canvas")!;
      const filters: string[] = [];
      for (let node: Element | null = canvas; node; node = node.parentElement) {
        filters.push(getComputedStyle(node).filter);
      }
      return {
        same: (canvas.dataset.seen ??= "yes"),
        picture: canvas.toDataURL().length,
        paper: getComputedStyle(canvas.closest(".pdf-page")!).backgroundColor,
        filters: filters.filter((filter) => filter !== "none"),
        zoom: document.querySelector(".viewer-percent")!.textContent,
        top: window.scrollY,
      };
    });
  const before = await look();
  const theme = await page.locator("html").getAttribute("data-theme");
  await press(page, '.site-header button[aria-label^="Use "]');
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", theme!);
  await page.waitForTimeout(300);
  await expect(page.locator(".pdf-paper canvas[data-seen]")).toHaveCount(1);
  expect(await look()).toEqual(before);
  expect(before.filters).toEqual([]);
  expect(before.paper).toBe("rgb(255, 255, 255)");
  expect(fetched).toBe(1);
});

test("while it loads, its place is kept", async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(PDF, async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/resume");
  await expect(viewer(page)).toHaveAttribute("aria-busy", "true");
  await expect(viewer(page).getByRole("status")).toHaveText("Loading the résumé");
  await expect(viewer(page).getByText("Loading", { exact: true })).toBeVisible();
  const height = () => viewer(page).evaluate((node) => node.clientHeight);
  const before = await height();
  release();
  await expect(viewer(page)).toHaveAttribute("aria-busy", "false");
  expect(Math.abs((await height()) - before)).toBeLessThanOrEqual(1);
});

const page404 = { status: 200, contentType: "text/html", body: "<!doctype html>" };
for (const { what, where, answer } of [
  { what: "the PDF is missing", where: PDF, answer: { status: 404, body: "" } },
  { what: "a page comes back instead of the PDF", where: PDF, answer: page404 },
  { what: "the worker is missing", where: /pdf\.worker-.*\.js$/, answer: page404 },
  { what: "the viewer's code is missing", where: /assets\/pdf-.*\.js$/, answer: page404 },
]) {
  test(`if ${what}, the page says so and still offers the file`, async ({
    page,
    context,
  }) => {
    // On the context, which also sees what a worker asks for.
    await context.route(where, (route) => route.fulfill(answer));
    await page.goto("/resume");
    await expect(page.getByRole("alert")).toContainText("can’t be shown here");
    await expect(page.getByRole("link", { name: "Download PDF" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Open PDF/ })).toBeVisible();

    await context.unroute(where);
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(viewer(page)).toHaveAttribute("data-status", "ready");
  });
}

test("the home page asks for none of it", async ({ page }) => {
  const asked: string[] = [];
  page.on("request", (request) => {
    if (PDF_CODE.test(request.url())) asked.push(request.url());
  });
  const preload = page.waitForResponse(/assets\/Resume-.*\.js/);
  await page.goto("/");
  await preload; // The page's own small code does come early, so that it opens at once.
  await page.waitForTimeout(500);
  expect(asked).toEqual([]);
});

test("leaving the page stops the worker", async ({ page }) => {
  await openResume(page);
  await expect.poll(() => page.workers().length).toBe(1);
  await press(page, '.site-header a[href="/"]');
  await expect(page.locator("#home")).toBeAttached();
  await expect.poll(() => page.workers().length).toBe(0);
  await page.goBack();
  await expect(viewer(page)).toHaveAttribute("data-status", "ready");
  await expect(paper(page)).toHaveCount(1);
});

test("the résumé prints as its one page, sharp enough for paper", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Only Chromium can print to a file here");
  await openResume(page);
  await expect(page.locator(".pdf-print")).toBeAttached({ timeout: 15_000 });
  const printed = (await page.pdf({ preferCSSPageSize: true })).toString("latin1");
  expect(printed.match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
  expect(printed).toContain("/Width 2550");
});

for (const width of [1920, 1440, 1280, 1024, 768, 430, 390, 320]) {
  test(`the résumé fits a screen ${width} wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openResume(page);
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    const [frame, sheet] = await Promise.all(
      [".viewer", ".pdf-page"].map((name) =>
        page.locator(name).evaluate((node) => {
          const { left, right } = node.getBoundingClientRect();
          return { left, right };
        }),
      ),
    );
    expect(sheet.left).toBeGreaterThanOrEqual(frame.left);
    expect(sheet.right).toBeLessThanOrEqual(frame.right);
    for (const button of await viewer(page).getByRole("button").all()) {
      const box = (await button.boundingBox())!;
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(43.9);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
    }
  });
}

/** Which link is current, and which one the line is really under. */
const current = (page: Page) =>
  // Through the locator, which waits for the line: right after a reload it isn't there yet.
  page.locator(".nav-signal").evaluate((signal) => {
    const nav = document.querySelector('nav[aria-label="Main"]')!;
    const line = signal.getBoundingClientRect();
    const middle = line.left + line.width / 2;
    const under = [...nav.querySelectorAll("a")].find((link) => {
      const { left, right } = link.getBoundingClientRect();
      return middle > left && middle < right;
    });
    return {
      current: [...nav.querySelectorAll("[aria-current]")].map((n) => n.textContent),
      line: under?.textContent,
    };
  });

const only = (name: string) => ({ current: [name], line: name });

test("coming from any section, only Résumé is marked", async ({ page }) => {
  await page.goto("/");
  for (const name of ["Work", "Experience", "Expertise", "About", "Contact"]) {
    const link = mainNav(page).getByRole("link", { name });
    await link.evaluate((node: HTMLElement) => node.click());
    await expect.poll(() => current(page)).toEqual(only(name));
    await press(page, 'nav[aria-label="Main"] a[href="/resume"]');
    await expect(page.locator("h1")).toHaveText("Résumé");
    await expect.poll(() => current(page)).toEqual(only("Résumé"));
  }
  await expect(mainNav(page).getByRole("link", { name: "Résumé" })).toHaveAttribute(
    "aria-current",
    "page",
  );
});

test("back, forward and a reload mark the right link", async ({ page }) => {
  await page.goto("/");
  await press(page, 'nav[aria-label="Main"] a[href="/#experience"]');
  await expect.poll(() => current(page)).toEqual(only("Experience"));
  await press(page, 'nav[aria-label="Main"] a[href="/resume"]');
  await expect.poll(() => current(page)).toEqual(only("Résumé"));
  await page.goBack();
  await expect.poll(() => current(page)).toEqual(only("Experience"));
  await page.goForward();
  await expect.poll(() => current(page)).toEqual(only("Résumé"));
  await page.reload();
  await expect.poll(() => current(page)).toEqual(only("Résumé"));
  // And the home page still follows the reader afterwards.
  await press(page, '.site-header a[href="/"]');
  await expect(page.locator("#home")).toBeAttached();
  await expect.poll(async () => (await current(page)).current).toEqual([]);
  await page.locator("#about").evaluate((node) => node.scrollIntoView());
  await expect.poll(() => current(page)).toEqual(only("About"));
});

test("a direct visit never marks another link on the way", async ({ page }) => {
  await page.addInitScript(() => {
    const seen = ((window as unknown as { seen: string[] }).seen = []) as string[];
    const watch = () => {
      const line = document.querySelector(".nav-signal[data-on]");
      if (line) {
        const { left, width } = line.getBoundingClientRect();
        for (const link of document.querySelectorAll('nav[aria-label="Main"] a')) {
          const box = link.getBoundingClientRect();
          const middle = left + width / 2;
          if (middle > box.left && middle < box.right) seen.push(link.textContent!);
        }
      }
      requestAnimationFrame(watch);
    };
    requestAnimationFrame(watch);
  });
  await openResume(page);
  await page.waitForTimeout(700);
  const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen);
  expect([...new Set(seen)]).toEqual(["Résumé"]);
});

test("a case study marks no link, and the résumé after it only its own", async ({
  page,
}) => {
  await page.goto("/work/applictus");
  await expect(mainNav(page).locator("[aria-current]")).toHaveCount(0);
  await press(page, 'nav[aria-label="Main"] a[href="/resume"]');
  await expect.poll(() => current(page)).toEqual(only("Résumé"));
});

test("the phone menu marks only the résumé @phone", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) > 900, "Small screens only");
  await openResume(page);
  await page.getByRole("button", { name: "Open menu" }).click();
  const marked = page.locator("dialog.menu [aria-current]");
  await expect(marked).toHaveCount(1);
  await expect(marked).toHaveText("Résumé");
  await expect(marked).toHaveAttribute("aria-current", "page");
});
