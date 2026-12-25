import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { projects } from "../src/content/projects";
import { pageUrl } from "../src/app/meta";
import { site } from "../src/content/site";

const paths = ["/", ...projects.map((p) => `/work/${p.slug}`), "/resume"];

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

/** Visits the whole page so that lazy images and demos load. */
async function scrollThrough(page: Page) {
  const step = page.viewportSize()?.height ?? 800;
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y <= height; y += step) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
    await page.waitForTimeout(60);
  }
}

test.describe("pages", () => {
  for (const path of paths) {
    test(`${path} renders, fits and passes axe @all`, async ({ page }) => {
      const errors = collectErrors(page);
      // With the trailing slash the preview server sends the prerendered file, as a host does.
      await page.goto(path === "/" ? path : `${path}/`);
      await expect(page.locator("h1")).toHaveCount(1);
      await scrollThrough(page);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);

      const broken = await page.evaluate(() =>
        [...document.images]
          .filter((img) => img.checkVisibility() && img.complete && !img.naturalWidth)
          .map((img) => img.src),
      );
      expect(broken).toEqual([]);

      for (const scheme of ["light", "dark"] as const) {
        await page.evaluate((theme) => {
          document.documentElement.dataset.theme = theme;
        }, scheme);
        await page.waitForTimeout(400);
        const { violations } = await new AxeBuilder({ page })
          .withTags([
            "wcag2a",
            "wcag2aa",
            "wcag21a",
            "wcag21aa",
            "wcag22aa",
            "best-practice",
          ])
          .analyze();
        expect(
          violations.map(
            (v) => `${scheme} ${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`,
          ),
        ).toEqual([]);
      }
      expect(errors).toEqual([]);
    });
  }
});

test.describe("addresses", () => {
  const redirects = [
    ["/projects", "/#works"],
    ["/projects#giftperch-recipient-profiles", "/work/giftperch"],
    ["/?project=statestats-data-explorer", "/work/statestats"],
    ["/?project=applictus#works", "/work/applictus"],
    ["/work/road-segmentation-sam", "/work/road-segmentation"],
    ["/about", "/#about"],
    ["/skills", "/#tools"],
    ["/contact", "/#contact"],
  ];
  for (const [from, to] of redirects) {
    test(`${from} leads to ${to}`, async ({ page }) => {
      const errors = collectErrors(page);
      await page.goto(from);
      await expect(page).toHaveURL(to);
      await expect(page.locator("h1")).toBeVisible();
      if (to.includes("#")) await expect(page.locator(to.slice(1))).toBeInViewport();
      expect(errors).toEqual([]);
    });
  }

  test("unknown pages say so and stay out of search results", async ({ page }) => {
    await page.goto("/work/nothing-here");
    await expect(page.locator("h1")).toHaveText(/isn’t connected/);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex",
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });

  test("every page is served as HTML with its own metadata", async ({ request }) => {
    const titles = new Set<string>();
    for (const path of paths) {
      const html = await (await request.get(path === "/" ? path : `${path}/`)).text();
      titles.add(/<title>(.*?)<\/title>/.exec(html)?.[1] ?? "");
      // The host finds a page's own HTML only with the slash at the end.
      const url = path === "/" ? `${site.url}/` : `${site.url}${path}/`;
      expect(html).toContain(`rel="canonical" href="${url}"`);
      expect(html).toContain(`property="og:url" content="${url}"`);
      expect((await request.get(new URL(url).pathname)).ok()).toBe(true);
      expect(html).toMatch(/<h1[^>]*>/);
    }
    expect(titles.size).toBe(paths.length);
    const sitemap = await (await request.get("/sitemap.xml")).text();
    for (const path of paths) expect(sitemap).toContain(`<loc>${pageUrl(path)}</loc>`);
    expect((await request.get("/og-image.png")).headers()["content-type"]).toBe(
      "image/png",
    );
  });
});

test("the site can be read without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/work/applictus/");
  await expect(page.locator("h1")).toHaveText("Applictus");
  await expect(page.getByText("lets the score decide", { exact: false })).toBeVisible();
  await context.close();
});

test("the stage changes product by click and by keyboard @all", async ({ page }) => {
  await page.goto("/");
  const tab = (name: string) => page.getByRole("tab", { name });
  await tab("GiftPerch").click();
  const card = (slug: string) => page.locator(`.stage-card:has(#stage-${slug})`);
  await expect(card("giftperch")).toHaveAttribute("data-depth", "0");
  // Only the window in front can be reached.
  await expect(page.locator(".stage [role=tabpanel]:not([inert])")).toHaveCount(1);
  // Past the last tab, the arrow keys start over.
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(tab("Applictus")).toBeFocused();
  await expect(card("applictus")).toHaveAttribute("data-depth", "0");
  await page
    .getByRole("link", { name: "Applictus applictus.com, case study", exact: true })
    .click();
  await expect(page).toHaveURL("/work/applictus");
  await expect(page.locator("h1")).toBeFocused();
  await expect(page).toHaveTitle(/Applictus/);
});

test("quick changes of mind end on the last choice", async ({ page }) => {
  await page.goto("/");
  for (const name of ["GiftPerch", "Applictus", "GiftPerch", "StateStats", "Applictus"]) {
    await page.getByRole("tab", { name }).click();
  }
  await page.waitForTimeout(600);
  await expect(page.locator(".stage-card:has(#stage-applictus)")).toHaveAttribute(
    "data-depth",
    "0",
  );
  await expect(page.locator(".stage [role=tabpanel]:not([inert])")).toHaveCount(1);
});

/** Loaded, from the right screenshot, and filling its frame without being stretched. */
const showsScreen = (page: Page) => async (selector: string, file: string) => {
  const image = page.locator(selector);
  await image.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      image.evaluate((el: HTMLImageElement) => [
        el.complete && el.naturalWidth > 0,
        el.currentSrc
          .split("/")
          .pop()!
          .replace(/-\d+-.*/, ""),
        getComputedStyle(el).filter,
        getComputedStyle(el).objectFit === "cover" ||
          Math.abs(
            el.clientWidth / el.clientHeight - el.naturalWidth / el.naturalHeight,
          ) < 0.02,
      ]),
    )
    .toEqual([true, file, "none", true]);
};

test("GiftPerch shows its current screens in all three places @all", async ({ page }) => {
  const isPhone = page.viewportSize()!.width < 640;
  const shows = showsScreen(page);
  await page.goto("/");
  await page.getByRole("tab", { name: "GiftPerch" }).click();
  await expect(page.locator('[data-depth="0"] #stage-giftperch')).toHaveCount(1);
  await shows("#stage-giftperch img", "giftperch-dashboard");
  if (!isPhone) {
    await shows('.stage-phone [data-place="2"] img', "giftperch-ideas-screen");
  }
  await shows(".gift-screen", "giftperch-dashboard");
  await shows(".gift-phone img", "giftperch-ideas");

  await page.goto("/work/giftperch");
  await shows(".shot--lead img", "giftperch-dashboard");
  await shows(".gallery .phone img", "giftperch-ideas");
  await page.locator(".gallery .shot:has(.phone)").click();
  await shows(".lightbox img", "giftperch-ideas");
});

test("StateStats shows its current screens in the hero and the case study @all", async ({
  page,
}) => {
  const isPhone = page.viewportSize()!.width < 640;
  const shows = showsScreen(page);
  /** Whether a part of the screenshot, in its own pixels, is inside what the frame shows. */
  const inFrame = (selector: string, left: number, right: number, bottom: number) =>
    page.locator(selector).evaluate(
      (el: HTMLImageElement, part) => {
        const [width, height] = ["width", "height"].map(
          (side) => +el.getAttribute(side)!,
        );
        const scale = Math.max(el.clientWidth / width, el.clientHeight / height);
        const focus = parseFloat(getComputedStyle(el).objectPosition) / 100;
        const start = ((width * scale - el.clientWidth) * focus) / scale;
        return (
          part.left >= start - 1 &&
          part.right <= start + el.clientWidth / scale + 1 &&
          part.bottom <= el.clientHeight / scale + 1
        );
      },
      { left, right, bottom },
    );
  await page.goto("/");
  await shows("#stage-statestats img", "statestats-map");
  if (!isPhone) await shows('.stage-phone [data-place="0"] img', "statestats-phone");
  // From the legend to the tooltip, whatever the frame leaves out.
  expect(await inFrame("#stage-statestats img", 185, 1774, 1294)).toBe(true);
  // Further down, the map itself and not a picture of it.
  await expect(page.locator(".bay--statestats img[src*='statestats']")).toHaveCount(0);

  await page.goto("/work/statestats");
  await shows(".shot--lead img", "statestats-map");
  expect(await inFrame(".shot--lead img", 185, 1774, 1294)).toBe(true);
  if (!isPhone) {
    // The whole map, on a low laptop screen too.
    await page.setViewportSize({ width: 1280, height: 640 });
    expect(await inFrame(".shot--lead img", 0, 2880, 1700)).toBe(true);
  }
  await shows(".gallery .window img", "statestats-compare");
  // The chart, from the labels on its axis to the names of the states. A phone leaves out the
  // controls beside it, and nothing else.
  expect(await inFrame(".gallery .window img", isPhone ? 915 : 0, 2797, 1757)).toBe(true);
  await expect(page.locator(".gallery .window img")).toHaveAttribute(
    "alt",
    /unemployment/,
  );
  await shows(".gallery .phone img", "statestats-phone");
  await page.locator(".gallery .shot:has(.phone)").click();
  await shows(".lightbox img", "statestats-phone");
  await page.getByRole("button", { name: "Previous image" }).click();
  await shows(".lightbox img", "statestats-compare");
});

test("the header links scroll to their sections", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Main" });
  await nav.getByRole("link", { name: "Experience" }).click();
  await expect(page.locator("#experience-title")).toBeInViewport();
  await expect(nav.getByRole("link", { name: "Experience" })).toHaveAttribute(
    "aria-current",
    "true",
  );
});

test("the phone menu opens, closes with Escape, and navigates @phone", async ({
  page,
}) => {
  test.skip((page.viewportSize()?.width ?? 0) > 900, "Small screens only");
  await page.goto("/");
  const open = page.getByRole("button", { name: "Open menu" });
  const menu = page.getByRole("dialog", { name: "Menu" });
  await open.click();
  await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(open).toBeFocused();
  await open.click();
  await menu.getByRole("link", { name: "Contact" }).click();
  await expect(menu).toBeHidden();
  await expect(page.locator("#contact-title")).toBeInViewport();
});

test("the theme choice is remembered", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.getByRole("button", { name: "Use dark theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.goto("/resume");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("the email address can be copied", async ({ page }) => {
  // A stand-in, so that no test reads or replaces what is on the real clipboard.
  await page.addInitScript(() => {
    const clipboard = {
      writeText: async (text: string) => void (document.documentElement.title = text),
    };
    Object.defineProperty(navigator, "clipboard", { value: clipboard });
  });
  await page.goto("/#contact");
  await page.getByRole("button", { name: "Copy address" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("title", site.email);
});

test("images open in a viewer with keyboard control", async ({ page }) => {
  await page.goto("/work/flowguard");
  const first = page.getByRole("button", { name: /Enlarge/ }).first();
  await first.click();
  const viewer = page.getByRole("dialog", { name: "Image viewer" });
  await expect(viewer).toContainText("1 of 3");
  await page.keyboard.press("ArrowRight");
  await expect(viewer).toContainText("2 of 3");
  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
  await expect(first).toBeFocused();
});

test("the confidence demo follows Applictus's thresholds", async ({ page }) => {
  await page.goto("/work/applictus");
  await page
    .getByRole("heading", { name: "Deciding when to be sure" })
    .scrollIntoViewIfNeeded();
  const slider = page.getByRole("slider", { name: /How sure/ });
  const result = page.locator(".demo p.text-h3");
  for (const [value, text] of [
    ["69", "Status stays"],
    ["70", "Suggests"],
    ["89", "Suggests"],
    ["90", "Status becomes"],
  ]) {
    await slider.fill(value);
    await expect(result).toContainText(text);
  }
});

test("the top-up demo stops where GiftPerch does", async ({ page }) => {
  await page.goto("/work/giftperch");
  await page
    .getByRole("heading", { name: /Stopping the model/ })
    .scrollIntoViewIfNeeded();
  const repeats = page.getByRole("slider", { name: /repeats/ });
  await repeats.fill("0");
  await expect(page.getByText("6 new ideas after 1 request")).toBeVisible();
  await repeats.fill("90");
  await expect(page.getByText(/of 6 after 4 requests, then it stops/)).toBeVisible();
});

test("the résumé PDF downloads under a sensible name", async ({ page }) => {
  await page.goto("/resume");
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download PDF" }).click();
  expect((await download).suggestedFilename()).toBe("jason-conklin-resume.pdf");
});

test("choosing a tool shows where it was used @all", async ({ page }) => {
  await page.goto("/#tools");
  const python = page.getByRole("button", { name: "Python", exact: true });
  await python.click();
  await expect(python).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator('.key[aria-pressed="true"]')).toHaveCount(1);
  const tools = page.locator("#tools");
  await expect(tools.getByRole("status")).toHaveText(/^Python: .*SentinelAuth/);
  // Beside the tools on a wide screen, under the group on a small one.
  const answer = tools.locator(".patch-answer:visible, .patch-places:visible");
  await expect(answer).toHaveCount(1);
  await answer.getByRole("link", { name: /SentinelAuth/ }).click();
  await expect(page).toHaveURL("/work/sentinelauth");
});

test("choosing a tool keeps the button where it was", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const tool = page.getByRole("button", { name: "PostgreSQL", exact: true });
  await tool.evaluate((node) =>
    window.scrollTo({
      top: node.getBoundingClientRect().top + window.scrollY - 300,
      behavior: "instant",
    }),
  );
  const top = () => tool.evaluate((node) => node.getBoundingClientRect().top);
  const before = await top();
  await tool.click();
  await expect(tool).toHaveAttribute("aria-pressed", "true");
  expect(Math.abs((await top()) - before)).toBeLessThan(3);
});

test("arrow keys move inside a group of tools, and Tab leaves it", async ({ page }) => {
  await page.goto("/");
  // The page is there before its scripts are, and a key pressed in between goes nowhere.
  await expect(async () => {
    await page.getByRole("button", { name: "TypeScript", exact: true }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(
      page.getByRole("button", { name: "JavaScript", exact: true }),
    ).toBeFocused({ timeout: 250 });
  }).toPass({ timeout: 10_000 });
  await page.keyboard.press("End");
  await expect(page.getByRole("button", { name: "SQL", exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "React", exact: true })).toBeFocused();
});

test("the skip link stays off paper", async ({ page }) => {
  await page.goto("/resume");
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".skip-link")).toBeHidden();
  await expect(page.locator(".site-header")).toBeHidden();
});
