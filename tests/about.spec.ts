import { expect, test, type Page } from "@playwright/test";

async function open(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.goto("/");
  await page.locator("#about").scrollIntoViewIfNeeded();
  await page.evaluate(() => document.fonts.ready);
}

const boxOf = async (page: Page, selector: string) => {
  const box = await page.locator(selector).first().boundingBox();
  if (!box) throw new Error(`${selector} isn't rendered`);
  return { ...box, right: box.x + box.width, bottom: box.y + box.height };
};

test("the about photos are described, captioned and loaded @all", async ({ page }) => {
  await page.goto("/");
  const photos = page.locator("#about img");
  await expect(photos).toHaveCount(3);
  for (const photo of await photos.all()) {
    await photo.scrollIntoViewIfNeeded();
    await expect(photo).toHaveAttribute("alt", /Jason/);
    await expect
      .poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
  }
  await expect(page.locator("#about figcaption")).toHaveText([
    "Where it all started.",
    "NJIT · Class of 2025",
  ]);
});

test("the biography reads as written @all", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#about-title")).toHaveText(
    "The whole stack, with an eye for the interface",
  );
  await expect(page.locator("#about .about-body p")).toHaveText([
    "I’m a full-stack software engineer with a passion for building intuitive, thoughtfully designed digital experiences.",
    "I care about the details that make a product feel intentional — from layout, hierarchy, and motion to the way people interact with it.",
    "That same attention extends beyond the interface, into the APIs, data, authentication, and architecture that make a product work reliably.",
  ]);
  await expect(page.locator("#about dd")).toHaveText([
    "New Jersey, open to remote (US)",
    "B.S., Computer Science, NJIT, 2025",
  ]);
});

for (const [width, height] of [
  [1024, 768],
  [1280, 800],
  [1440, 900],
  [1920, 1080],
  [2560, 1440],
]) {
  test(`the about section is one balanced composition at ${width}px`, async ({
    page,
  }) => {
    await open(page, width, height);
    const portrait = await boxOf(page, ".about-portrait");
    const pair = await boxOf(page, ".about-pair");
    const heading = await boxOf(page, ".about-head");
    const body = await boxOf(page, ".about-body");
    const facts = await boxOf(page, ".about-facts");

    // The two older photos sit under the portrait and span its width.
    expect(pair.y).toBeGreaterThan(portrait.bottom);
    expect(pair.y - portrait.bottom).toBeLessThan(24);
    expect(Math.abs(pair.x - portrait.x)).toBeLessThan(1);
    expect(Math.abs(pair.right - portrait.right)).toBeLessThan(1);

    // The columns start together, and what the text says ends near the foot of the photos.
    const graduation = await boxOf(page, ".about-pair figure:last-child img");
    const studied = await boxOf(page, ".about-facts div:last-child dd");
    expect(Math.abs(heading.y - portrait.y)).toBeLessThan(2);
    expect(Math.abs(studied.bottom - graduation.bottom)).toBeLessThan(height * 0.08);

    // The biography and its divider reach the edge of the page's content.
    const edge = await page
      .locator("#tools .section-head")
      .evaluate((node) => node.getBoundingClientRect().right);
    expect(Math.abs(body.right - edge)).toBeLessThan(1);
    expect(Math.abs(facts.right - edge)).toBeLessThan(1);

    // Nothing is stretched apart to get there, and the lines stay readable.
    const text = await boxOf(page, ".about-text");
    expect(facts.y - text.bottom).toBeLessThan(height * 0.08);
    const size = await page
      .locator(".about-text p")
      .first()
      .evaluate((node) => parseFloat(getComputedStyle(node).fontSize));
    expect(text.width / size).toBeLessThan(38);
  });
}

test("the older photos have the same size at every width", async ({ page }) => {
  for (const width of [320, 390, 600, 768, 1024, 1440]) {
    await open(page, width, 900);
    const [first, second] = await page.locator(".about-pair img").evaluateAll((images) =>
      images.map((img) => {
        const { width, height, top } = img.getBoundingClientRect();
        return [width, height, top].map(Math.round);
      }),
    );
    expect(first, `at ${width}px`).toEqual(second);
  }
});

test("the portrait leaves room on a phone @all", async ({ page }) => {
  await open(page, 390, 844);
  const portrait = await boxOf(page, ".about-portrait");
  expect(portrait.height).toBeLessThan(844 / 3);
  expect(portrait.right).toBeLessThanOrEqual(390);
});

test("contact follows the about section without a gap in the background", async ({
  page,
}) => {
  await open(page, 1440, 900);
  const about = await boxOf(page, "#about");
  const contact = await boxOf(page, "#contact");
  const photos = await boxOf(page, ".about-pair");
  const title = await boxOf(page, "#contact-title");
  expect(Math.abs(contact.y - about.bottom)).toBeLessThan(1);
  expect(title.y - photos.bottom).toBeLessThan(200);
  expect(title.y - photos.bottom).toBeGreaterThan(100);
});

test("about follows expertise as closely as contact follows about", async ({ page }) => {
  for (const [width, most] of [
    [390, 115],
    [1024, 130],
    [1440, 175],
  ]) {
    await open(page, width, 900);
    const note = await boxOf(page, "#tools .page > div > p:last-child");
    const about = await boxOf(page, ".about");
    const title = await boxOf(page, "#contact-title");
    const above = about.y - note.bottom;
    expect(above, `at ${width}px`).toBeLessThan(most);
    expect(above, `at ${width}px`).toBeGreaterThan(80);
    expect(Math.abs(title.y - about.bottom - above)).toBeLessThan(20);
  }
});

test("the traces pass beside the about text, never behind it", async ({ page }) => {
  for (const width of [1024, 1440, 1920]) {
    await open(page, width, 900);
    await expect(page.locator("#about .board .trace-body").first()).toBeAttached();
    const hits = await page.evaluate(() => {
      const range = document.createRange();
      const lines = [
        ...document.querySelectorAll("#about :is(p, h2, dt, dd, figcaption)"),
      ].flatMap((node) => {
        range.selectNodeContents(node);
        return [...range.getClientRects()];
      });
      let count = 0;
      const paths = document.querySelectorAll<SVGPathElement>("#about .trace-body");
      for (const path of paths) {
        const matrix = path.getScreenCTM();
        if (!matrix) continue;
        const length = path.getTotalLength();
        for (let at = 0; at <= length; at += 6) {
          const { x, y } = path.getPointAtLength(at).matrixTransform(matrix);
          if (lines.some((r) => x > r.left && x < r.right && y > r.top && y < r.bottom)) {
            count += 1;
          }
        }
      }
      return { count, paths: paths.length };
    });
    expect(hits.paths).toBeGreaterThan(0);
    expect(hits.count, `at ${width}px`).toBe(0);
  }
});
