import { expect, test, type Page } from "@playwright/test";

const deferred = [
  { name: "chart", path: "/work/statestats", chunk: "IndexedChart", selector: ".demo" },
  { name: "map", path: "/", chunk: "StateMap", selector: ".states" },
];
// Text wraps in different places at each of these, 1366 included, where the chart once moved.
const widths = [320, 390, 540, 768, 1024, 1100, 1280, 1366, 1440, 1700, 1920];

const heights = async (page: Page, selector: string) => {
  const found: number[] = [];
  for (const width of widths) {
    await page.setViewportSize({ width, height: 800 });
    const box = await page.locator(selector).boundingBox();
    found.push(box!.height);
  }
  return found;
};

for (const { name, path, chunk, selector } of deferred) {
  test(`the ${name} arrives in a frame of its own size`, async ({ page }) => {
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route(new RegExp(`assets/${chunk}-.*\\.js`), async (route) => {
      await held;
      await route.continue();
    });
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator(`${selector}:has([aria-hidden="true"])`)).toBeVisible();
    const before = await heights(page, selector);

    release();
    await page.locator(selector).scrollIntoViewIfNeeded();
    await expect(page.locator(".demo-pending")).toHaveCount(0);
    const after = await heights(page, selector);
    const moved = after.map((height, i) => Math.abs(height - before[i]));
    expect(Math.max(...moved), `${before} and then ${after}`).toBeLessThan(1);
  });

  test(`a missing ${name} says so and keeps its place`, async ({ page }) => {
    await page.goto(path);
    const before = (await page.locator(selector).boundingBox())!.height;
    await page.route(new RegExp(`assets/${chunk}-.*\\.js`), (route) => route.abort());
    await page.reload();
    await page.locator(selector).scrollIntoViewIfNeeded();
    await expect(page.getByText("The interactive part didn’t load")).toBeVisible();
    const after = (await page.locator(selector).boundingBox())!.height;
    expect(Math.abs(after - before)).toBeLessThan(1);
    // The frame is only there for its size. Nothing in it can be reached or read out.
    await expect(page.locator(selector).getByRole("slider")).toHaveCount(0);
  });
}

test("headings keep their lines when the fonts arrive late", async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(/\.woff2/, async (route) => {
    await held;
    await route.continue();
  });
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const title = page.locator("h1");
  await expect(title).toBeVisible();
  const before = (await title.boundingBox())!.height;
  release();
  await page.evaluate(() => document.fonts.load('500 40px "Instrument Sans"'));
  await page.evaluate(() => document.fonts.ready);
  expect(Math.abs((await title.boundingBox())!.height - before)).toBeLessThan(5);
});
