import { expect, test, type Page } from "@playwright/test";

/** Opens a page and waits until the app has taken over from the static HTML. */
const open = async (page: Page, path: string) => {
  await page.goto(path);
  await page.waitForFunction(() => history.scrollRestoration === "manual");
};
const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));
const scrollTo = async (page: Page, top: number) => {
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), top);
  await expect.poll(() => scrollY(page)).toBe(top);
  await page.waitForTimeout(150); // Let the scroll event record the position.
};
const near = (page: Page, top: number) =>
  expect
    .poll(async () => Math.abs((await scrollY(page)) - top), { timeout: 8000 })
    .toBeLessThan(5);
const click = (page: Page, selector: string) =>
  page.evaluate((s) => document.querySelector<HTMLElement>(s)?.click(), selector);
const mainNav = (page: Page) => page.getByRole("navigation", { name: "Main" });

for (const reducedMotion of ["reduce", "no-preference"] as const) {
  test(`back returns to the same place, motion ${reducedMotion}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await open(page, "/");
    const row = page.locator('a.tile[href="/work/kanji-gator"]');
    await row.scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    const before = await scrollY(page);
    expect(before).toBeGreaterThan(1000);
    await row.click();
    await expect(page.locator("h1")).toHaveText("Kanji Gator");
    await near(page, 0);
    await page.goBack();
    await expect(page.locator("#home")).toBeAttached();
    await near(page, before);
  });

  test(`a page whose code is missing reloads once, motion ${reducedMotion}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    let requests = 0;
    await page.route(/assets\/Resume-.*\.js/, (route) => {
      requests += 1;
      return route.abort();
    });
    await open(page, "/");
    await mainNav(page).getByRole("link", { name: "Résumé" }).click();
    await expect(page).toHaveURL(/\/resume/);
    await expect(page.locator("h1")).toHaveText("This page didn’t load");
    // The preload, the click, the page load and its one reload, plus preloads in between.
    expect(requests).toBeLessThan(8);

    await page.unroute(/assets\/Resume-.*\.js/);
    const retry = page.getByRole("button", { name: "try again" });
    await retry.click();
    await expect(page.locator("h1")).toHaveText("Résumé");
  });
}

test("the view transition ends on the new page", async ({ page }) => {
  await open(page, "/");
  await page.evaluate(() => {
    const start = document.startViewTransition.bind(document);
    document.startViewTransition = ((update: () => void) =>
      start(() => {
        update();
        document.documentElement.dataset.seen =
          document.querySelector("h1")?.textContent ?? "";
      })) as typeof document.startViewTransition;
  });
  await click(page, 'a.tile[href="/work/kanji-gator"]');
  await expect(page.locator("html")).toHaveAttribute("data-seen", "Kanji Gator");
});

test("reloading keeps the reader's place, also under a hash", async ({ page }) => {
  await open(page, "/#contact");
  await page.waitForTimeout(500);
  await scrollTo(page, 1500);
  await page.reload();
  await page.waitForTimeout(500);
  await near(page, 1500);
});

test("back still works after a reload", async ({ page }) => {
  await open(page, "/");
  await scrollTo(page, 3000);
  await click(page, 'a.tile[href="/work/flowguard"]');
  await expect(page.locator("h1")).toHaveText("FlowGuard");
  await page.reload();
  await page.goBack();
  await expect(page.locator("#home")).toBeAttached();
  await near(page, 3000);
});

test("opening the same address afresh starts at the top", async ({ page }) => {
  await open(page, "/");
  await scrollTo(page, 2000);
  await open(page, "/resume");
  await open(page, "/");
  await page.waitForTimeout(400);
  expect(await scrollY(page)).toBe(0);
});

test("a slow page can't replace a later choice", async ({ page }) => {
  await page.route(/assets\/Resume-.*\.js/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1200));
    await route.continue();
  });
  await open(page, "/");
  await click(page, 'nav a[href="/resume"]');
  await click(page, 'a.tile[href="/work/flowguard"]');
  await expect(page).toHaveURL("/work/flowguard");
  await page.waitForTimeout(1800);
  await expect(page).toHaveURL("/work/flowguard");
});

test("a double click adds one history entry and no errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await open(page, "/");
  const before = await page.evaluate(() => history.length);
  await mainNav(page).getByRole("link", { name: "Résumé" }).dblclick();
  await expect(page.locator("h1")).toHaveText("Résumé");
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => history.length)).toBe(before + 1);
  expect(errors).toEqual([]);
});

test("a malformed hash doesn't break the page", async ({ page }) => {
  await open(page, "/#100%");
  await page.waitForTimeout(400);
  await expect(page.locator("h1")).toBeVisible();
});

test("section links take keyboard focus along", async ({ page, browserName }) => {
  await open(page, "/resume");
  await mainNav(page).getByRole("link", { name: "Contact" }).press("Enter");
  await expect(page.locator("#contact-title")).toBeFocused();
  await page.keyboard.press("Tab");
  // Safari's Tab key passes over links, unless its settings say otherwise.
  const next = browserName === "webkit" ? "button" : 'a[href^="mailto:"]';
  await expect(page.locator(`#contact ${next}`).first()).toBeFocused();
});

test("the skip link goes to the content of this page", async ({ page }) => {
  await open(page, "/");
  await scrollTo(page, 3000);
  await click(page, 'a.tile[href="/work/flowguard"]');
  await expect(page.locator("h1")).toHaveText("FlowGuard");
  await scrollTo(page, 900);
  await page.locator(".skip-link").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#main")).toBeFocused();
  expect(await scrollY(page)).toBeLessThan(80);
});

test("the résumé link is current only on the résumé", async ({ page }) => {
  await open(page, "/resume/");
  const link = mainNav(page).getByRole("link", { name: "Résumé" });
  await expect(link).toHaveAttribute("aria-current", "page");
  await page.getByRole("link", { name: "Jason Conklin, home" }).first().click();
  await expect(page.locator("#home")).toBeAttached();
  await expect(link).not.toHaveAttribute("aria-current");
});

test("back closes the phone menu @phone", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) > 900, "Small screens only");
  await open(page, "/");
  await click(page, '#home a[href="/resume"]');
  await expect(page.locator("h1")).toHaveText("Résumé");
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.goBack();
  await expect(page.locator("#home")).toBeAttached();
  await expect(page.locator("dialog.menu")).toBeHidden();
});

test("a wide image pans with the arrow keys on a phone @phone", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) > 900, "Small screens only");
  await open(page, "/work/sentinelauth");
  await page
    .getByRole("button", { name: /Enlarge/ })
    .first()
    .click();
  const viewer = page.getByRole("dialog", { name: "Image viewer" });
  const image = viewer.getByRole("group", { name: /Image/ });
  await image.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => image.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  await expect(viewer).toContainText("1 of 4");
  await viewer.getByRole("button", { name: "Next image" }).click();
  await expect(viewer).toContainText("2 of 4");
  expect(await image.evaluate((el) => el.scrollLeft)).toBe(0);
});

test("a demo that can't load says so", async ({ page }) => {
  await page.route(/assets\/IndexedChart-.*\.js/, (route) => route.abort());
  await open(page, "/work/statestats");
  await page
    .getByRole("heading", { name: "Making states comparable" })
    .scrollIntoViewIfNeeded();
  await expect(page.getByText("The interactive part didn’t load")).toBeVisible();
});

test("the chart's year can be set by keyboard", async ({ page }) => {
  await open(page, "/work/statestats");
  await page
    .getByRole("heading", { name: "Making states comparable" })
    .scrollIntoViewIfNeeded();
  const year = page.getByRole("slider", { name: "Year" });
  await year.focus();
  await page.keyboard.press("Home");
  await expect(page.locator(".demo")).toContainText(
    "In 2005, the median household in Texas",
  );
});

test("text spacing overrides don't cut anything off @all", async ({ page }) => {
  await open(page, "/");
  await page.addStyleTag({
    content:
      "* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important }",
  });
  await page.waitForTimeout(300);
  const cut = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("h1, h2, h3, p, a, button, label")]
      .filter((el) => el.checkVisibility() && !el.closest(".sr-only, .stage, dialog"))
      .filter((el) => el.getBoundingClientRect().right > window.innerWidth + 1)
      .map((el) => el.textContent?.slice(0, 40)),
  );
  expect(cut).toEqual([]);
});

test("back returns keyboard focus to the link that was followed", async ({ page }) => {
  await open(page, "/");
  const row = page.locator('a.tile[href="/work/flowguard"]');
  await row.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("h1")).toHaveText(/FlowGuard/);
  await page.goBack();
  await expect(row).toBeFocused();

  // From the top of the page, where the windows further back also link to GiftPerch.
  await scrollTo(page, 0);
  await click(page, '#stage-giftperch a[href="/work/giftperch"]');
  await expect(page.locator("h1")).toHaveText("GiftPerch");
  await page.goBack();
  await expect(page.locator("#home")).toBeAttached();
  await expect
    .poll(() => page.evaluate(() => document.activeElement !== document.body))
    .toBe(true);
});

test("back to top returns to the start, also for the keyboard @all", async ({ page }) => {
  await open(page, "/");
  await scrollTo(page, 3000);
  await page.getByRole("button", { name: "Back to top" }).click();
  await near(page, 0);
  await expect(page.locator("#main")).toBeFocused();
});

test("the chart's table scrolls inside the page @all", async ({ page }) => {
  await open(page, "/work/statestats");
  await page
    .getByRole("heading", { name: "Making states comparable" })
    .scrollIntoViewIfNeeded();
  await page.getByText("Show the numbers").click();
  await expect(page.locator("table")).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("leaving while a section link still glides starts at the top", async ({ page }) => {
  await open(page, "/");
  await click(page, 'nav a[href="/#contact"]');
  await expect.poll(() => scrollY(page)).toBeGreaterThan(50);
  await click(page, 'nav a[href="/resume"]');
  await expect(page.locator("h1")).toHaveText("Résumé");
  await page.waitForTimeout(800);
  expect(await scrollY(page)).toBe(0);
});

test("a Safari from 2023 can go back, and blurs what is behind the header", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(Element.prototype, "checkVisibility");
    Reflect.deleteProperty(Document.prototype, "startViewTransition");
  });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await open(page, "/");
  await scrollTo(page, 3000);
  await click(page, 'a.tile[href="/work/flowguard"]');
  await expect(page.locator("h1")).toHaveText("FlowGuard");
  await page.goBack();
  await expect(page.locator("#home")).toBeAttached();
  await near(page, 3000);
  expect(errors).toEqual([]);

  const styles = await page.locator('link[rel="stylesheet"]').getAttribute("href");
  const css = await (await page.request.get(styles!)).text();
  expect(css).toMatch(/\.site-header\{[^}]*-webkit-backdrop-filter:blur/);
});
