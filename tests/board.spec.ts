import { expect, test, type Page } from "@playwright/test";

/** The drawn background: see src/board. */
const routed = (page: Page) =>
  expect(page.locator("#home .board .trace-body").first()).toBeAttached();

/** Counts what is drawn on each section's signal layer, from before the page's own scripts run. */
const countStrokes = (page: Page) =>
  page.addInitScript(() => {
    const strokes: Record<string, number> = {};
    Object.assign(window, { strokes });
    const { stroke } = CanvasRenderingContext2D.prototype;
    CanvasRenderingContext2D.prototype.stroke = function (
      this: CanvasRenderingContext2D,
    ) {
      const id = this.canvas.closest("section")?.id ?? "";
      strokes[id] = (strokes[id] ?? 0) + 1;
      Reflect.apply(stroke, this, []);
    };
  });

/** Strokes drawn in a section during the next half second. */
async function strokesIn(page: Page, section: string) {
  const read = () =>
    page.evaluate(
      (id) => (window as unknown as { strokes: Record<string, number> }).strokes[id] ?? 0,
      section,
    );
  const before = await read();
  await page.waitForTimeout(500);
  return (await read()) - before;
}

test("the background is hidden from assistive technology and takes no clicks @all", async ({
  page,
}) => {
  await page.goto("/");
  await routed(page);
  const boards = await page.locator(".board").evaluateAll((nodes) =>
    nodes.map((node) => ({
      hidden: node.getAttribute("aria-hidden"),
      events: getComputedStyle(node).pointerEvents,
      focusable: node.querySelectorAll("a, button, [tabindex]").length,
    })),
  );
  expect(boards.length).toBeGreaterThan(5);
  for (const board of boards) {
    expect(board).toEqual({ hidden: "true", events: "none", focusable: 0 });
  }
});

test("the background doesn't move the layout @all", async ({ page }) => {
  await page.goto("/");
  await routed(page);
  await page.waitForTimeout(1500);
  const shift = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        new PerformanceObserver((list) => {
          resolve(
            (list.getEntries() as (PerformanceEntry & { value: number })[]).reduce(
              (sum, entry) => sum + entry.value,
              0,
            ),
          );
        }).observe({ type: "layout-shift", buffered: true });
        setTimeout(() => resolve(0), 500);
      }),
  );
  expect(shift).toBeLessThan(0.02);
});

test("signals run on screen and stop off screen", async ({ page }) => {
  await countStrokes(page);
  await page.goto("/");
  await routed(page);
  await expect
    .poll(() => strokesIn(page, "home"), { timeout: 10_000 })
    .toBeGreaterThan(0);
  await page.locator("#contact-title").scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  expect(await strokesIn(page, "home")).toBe(0);
});

test("signals follow the motion setting while the page is open", async ({ page }) => {
  await countStrokes(page);
  await page.goto("/");
  await expect
    .poll(() => strokesIn(page, "home"), { timeout: 10_000 })
    .toBeGreaterThan(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForTimeout(200);
  expect(await strokesIn(page, "home")).toBe(0);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect
    .poll(() => strokesIn(page, "home"), { timeout: 10_000 })
    .toBeGreaterThan(0);
});

test("signals reach every line, whatever their number", async ({ page }) => {
  test.slow();
  // TypeScript is used in seven places, and its lines end at seven different heights.
  await page.addInitScript(() => {
    const ends = new Set<number>();
    Object.assign(window, { ends });
    const { lineTo } = CanvasRenderingContext2D.prototype;
    CanvasRenderingContext2D.prototype.lineTo = function (x, y) {
      const width = this.canvas.clientWidth;
      const panel = document.querySelector(".patch-places")?.clientWidth ?? 0;
      if (this.canvas.closest(".patch") && x > width - panel - 12)
        ends.add(Math.round(y));
      lineTo.call(this, x, y);
    };
  });
  await page.goto("/#tools");
  await expect
    .poll(
      () => page.evaluate(() => (window as unknown as { ends: Set<number> }).ends.size),
      { timeout: 45_000 }, // WebKit draws about half as many frames without a screen.
    )
    .toBe(7);
});

test("lines belong to the chosen tool, even if fonts arrive late", async ({ page }) => {
  let release = () => {};
  const fonts = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/*.woff2", async (route) => {
    await fonts;
    await route.continue();
  });
  await page.goto("/", { waitUntil: "commit" });
  const lines = async () =>
    (await page.locator(".patch .trace-body").getAttribute("d"))?.match(/M/g)?.length;
  await expect.poll(lines).toBe(7);
  await page.getByRole("button", { name: "Redis", exact: true }).click();
  await expect.poll(lines).toBe(2);
  release();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  expect(await lines()).toBe(2);
});

test("with reduced motion the background is still, and complete @all", async ({
  page,
}) => {
  await countStrokes(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await routed(page);
  await page.waitForTimeout(700);
  expect(await strokesIn(page, "home")).toBe(0);
  const running = await page.evaluate(
    () =>
      document.getAnimations().filter(
        (a) =>
          a.playState === "running" &&
          a.timeline instanceof DocumentTimeline &&
          // The hundredth of a millisecond that base.css leaves is over at once.
          Number(a.effect!.getTiming().duration) > 1,
      ).length,
  );
  expect(running).toBe(0);
  await page.getByRole("tab", { name: "Applictus" }).click();
  await expect(page.locator(".stage-card:has(#stage-applictus)")).toHaveAttribute(
    "data-depth",
    "0",
  );
});

test("the page works without canvas, and its traces stay", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("/");
  await expect(page.locator("h1")).toBeVisible();
  await routed(page);
  await page.getByRole("tab", { name: "GiftPerch" }).click();
  await expect(page.locator("#stage-giftperch")).toBeVisible();
  await page.locator("#contact-title").scrollIntoViewIfNeeded();
  await expect(page.locator("#contact-title")).toBeVisible();
  expect(errors).toEqual([]);
});
