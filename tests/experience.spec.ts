import { expect, test, type Page } from "@playwright/test";

const entries = [
  {
    org: "virtus",
    title: "Software Engineer",
    name: "VirtusHQ",
    place: "Remote",
    dates: "July 2026 to present",
    file: /logo-virtus/,
    ratio: 377 / 444,
  },
  {
    org: "micobyte",
    title: "Frontend Developer",
    name: "MicoByte Software",
    place: "Newark, NJ",
    dates: "January 2025 to May 2025",
    file: /logo-micobyte/,
    ratio: 742 / 955,
  },
  {
    org: "njit",
    title: "B.S., Computer Science",
    name: "New Jersey Institute of Technology",
    place: null,
    dates: "May 2025",
    file: /njit-seal.*\.svg/,
    ratio: 1,
  },
];

async function open(page: Page) {
  await page.goto("/");
  await page.locator("#experience").scrollIntoViewIfNeeded();
  for (const image of await page.locator(".org-logo img").all()) {
    await image.scrollIntoViewIfNeeded();
    await expect
      .poll(() => image.evaluate((node: HTMLImageElement) => node.naturalWidth))
      .toBeGreaterThan(0);
  }
}

test("each entry carries the logo of its own organization", async ({ page }) => {
  await open(page);
  const cards = page.locator(".entry");
  await expect(cards).toHaveCount(3);
  await expect(page.locator(".org-logo")).toHaveCount(3);
  for (const [i, { org, title, name, place, dates, file }] of entries.entries()) {
    const card = cards.nth(i);
    await expect(card.getByRole("heading")).toHaveText(title);
    await expect(card.locator(".entry-org")).toContainText(name);
    await expect(card.locator(".entry-place")).toHaveText(place ? [place] : []);
    await expect(card.locator(".entry-dates")).toHaveText(dates);
    await expect(card.locator(".org-logo")).toHaveAttribute("data-org", org);
    const image = card.locator(".org-logo img");
    // The name stands next to it, so a screen reader needs no second one.
    await expect(image).toHaveAttribute("alt", "");
    expect(await image.evaluate((node: HTMLImageElement) => node.currentSrc)).toMatch(
      file,
    );
  }
});

for (const colorScheme of ["dark", "light"] as const) {
  test(`the entry heads fit at every width, ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await open(page);
    for (const width of [1920, 1440, 1280, 1024, 768, 640, 430, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      // The first frame after a resize still has the text sizes of the old width.
      await page.evaluate(
        () =>
          new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
      );
      const heads = await page.locator(".entry").evaluateAll((cards) =>
        cards.map((card) => {
          const box = (selector: string) => {
            const node = card.querySelector(selector);
            if (!node) throw new Error(`No ${selector}`);
            // The text itself, not the column it stands in.
            const range = document.createRange();
            range.selectNodeContents(node);
            const unseen = node.querySelector(".sr-only");
            if (unseen) range.setEndBefore(unseen);
            const { left, right, top, bottom, width, height } =
              node instanceof HTMLImageElement
                ? node.getBoundingClientRect()
                : range.getBoundingClientRect();
            return { left, right, top, bottom, width, height };
          };
          const style = getComputedStyle(card);
          const { left, right } = card.getBoundingClientRect();
          const head = card.querySelector(".entry-head");
          return {
            logo: box(".org-logo img"),
            title: box("h3"),
            name: box(".entry-org"),
            place: card.querySelector(".entry-place") && box(".entry-place"),
            dates: box(".entry-dates"),
            head: head?.getBoundingClientRect().height ?? 0,
            body: head?.nextElementSibling?.getBoundingClientRect().left ?? 0,
            left:
              left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft),
            right:
              right - parseFloat(style.borderRightWidth) - parseFloat(style.paddingRight),
          };
        }),
      );
      expect(new Set(heads.map(({ title }) => Math.round(title.left))).size).toBe(1);
      for (const [i, head] of heads.entries()) {
        const { logo, title, name, place, dates } = head;
        const at = `${entries[i].org} at ${width}`;
        expect(logo.width / logo.height, at).toBeCloseTo(entries[i].ratio, 1);
        expect(logo.height, at).toBeGreaterThanOrEqual(36);
        expect(logo.height, at).toBeLessThanOrEqual(60);
        // Beside the title and centered on title and organization together.
        expect(logo.left, at).toBeGreaterThanOrEqual(head.left - 1);
        expect(title.left - logo.right, at).toBeGreaterThanOrEqual(10);
        expect(title.left - logo.right, at).toBeLessThanOrEqual(26);
        const middle = (title.top + name.bottom) / 2;
        expect(Math.abs((logo.top + logo.bottom) / 2 - middle), at).toBeLessThan(4);
        // Nothing in the head meets anything else, or leaves the card.
        const parts = [title, name, dates, ...(place ? [place] : [])];
        const pairs = parts.flatMap((a, k) => parts.slice(k + 1).map((b) => [a, b]));
        for (const [a, b] of pairs) {
          const apart =
            a.right <= b.left ||
            b.right <= a.left ||
            a.bottom <= b.top + 4 ||
            b.bottom <= a.top + 4;
          expect(apart, at).toBe(true);
        }
        for (const part of parts) {
          expect(part.right, at).toBeLessThanOrEqual(head.right + 1);
        }
        expect(dates.height, at).toBeLessThan(30);
        // The organization stands under the title, the place under the dates.
        expect(Math.abs(name.left - title.left), at).toBeLessThan(2);
        expect(name.top, at).toBeGreaterThan(title.top + 10);
        expect(title.height, at).toBeLessThan(40);
        if (place) expect(place.top, at).toBeGreaterThan(dates.top + 10);
        if (width >= 640) {
          // Two sides, each line level with the one across from it.
          expect(Math.abs(dates.right - head.right), at).toBeLessThan(2);
          expect(Math.abs(dates.bottom - title.bottom), at).toBeLessThan(10);
          if (place) {
            expect(Math.abs(place.right - head.right), at).toBeLessThan(2);
            expect(Math.abs(place.bottom - name.bottom), at).toBeLessThan(5);
          }
        } else {
          expect(Math.abs(dates.left - title.left), at).toBeLessThan(2);
          expect(dates.top, at).toBeGreaterThanOrEqual(name.bottom - 4);
          if (place) expect(Math.abs(place.left - title.left), at).toBeLessThan(2);
        }
        // The logo indents the title only.
        expect(Math.abs(head.body - head.left), at).toBeLessThan(1);
        if (width >= 768) {
          expect(head.head, at).toBeLessThan(62);
        }
      }
      const wide = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(wide, String(width)).toBeLessThanOrEqual(0);
    }
  });
}

test("dark cards give the two paper logos a ground, light cards don't", async ({
  page,
}) => {
  await open(page);
  const grounds = () =>
    page
      .locator(".org-logo")
      .evaluateAll((all) =>
        all.map((node) => getComputedStyle(node, "::before").backgroundColor),
      );
  const none = "rgba(0, 0, 0, 0)";
  const paper = "rgb(238, 241, 241)";
  for (const [theme, expected] of [
    ["dark", [none, paper, paper]],
    ["light", [none, none, none]],
  ] as const) {
    await page.evaluate((to) => {
      document.documentElement.dataset.theme = to;
    }, theme);
    expect(await grounds()).toEqual(expected);
    for (const image of await page.locator(".org-logo img").all()) {
      await expect(image).toHaveCSS("filter", "none");
    }
  }
});

test("the timeline's nodes sit on the traces and level with the titles", async ({
  page,
}) => {
  for (const width of [1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    const nodes = await page.locator(".entry").evaluateAll((cards) => {
      const spine = document.querySelector(".timeline-spine")?.getBoundingClientRect();
      return cards.map((card) => {
        const { left, top } = card.getBoundingClientRect();
        const node = getComputedStyle(card, "::after");
        const wire = getComputedStyle(card, "::before");
        const title = card.querySelector("h3")?.getBoundingClientRect();
        if (!spine || !title) throw new Error("Nothing to measure");
        const half = parseFloat(node.height) / 2;
        const y = top + 1 + parseFloat(node.top) + half;
        return {
          across:
            left + 1 + parseFloat(node.left) + half - (spine.left + spine.width / 2),
          wire: top + 1 + parseFloat(wire.top) + 1 - y,
          title: title.top + title.height / 2 - y,
        };
      });
    });
    for (const node of nodes) {
      expect(Math.abs(node.across), String(width)).toBeLessThan(3);
      expect(Math.abs(node.wire), String(width)).toBeLessThan(3);
      expect(Math.abs(node.title), String(width)).toBeLessThan(8);
    }
  }
});

test("the organization and the place share one text style", async ({ page }) => {
  await open(page);
  for (const card of (await page.locator(".entry").all()).slice(0, 2)) {
    const style = (selector: string) =>
      card.locator(selector).evaluate((node) => {
        const {
          color,
          fontFamily,
          fontSize,
          fontStretch,
          fontWeight,
          letterSpacing,
          lineHeight,
        } = getComputedStyle(node);
        return {
          color,
          fontFamily,
          fontSize,
          fontStretch,
          fontWeight,
          letterSpacing,
          lineHeight,
        };
      });
    expect(await style(".entry-org")).toEqual(await style(".entry-place"));
  }
});

test("the résumé keeps role and company on one line", async ({ page }) => {
  await page.goto("/resume");
  for (const line of [
    "Software Engineer, VirtusHQ",
    "Frontend Developer, MicoByte Software",
  ]) {
    await expect(page.getByRole("heading", { name: line })).toBeVisible();
  }
});

test("the section's links still lead where they did", async ({ page }) => {
  await open(page);
  const section = page.locator("#experience");
  const company = section.getByRole("link", { name: /^VirtusHQ/ });
  await expect(company).toHaveAttribute("href", "https://virtus-hq.com/");
  await expect(company).toHaveAttribute("target", "_blank");
  await expect(
    section.getByRole("link", { name: /New Jersey Institute of Technology/ }),
  ).toHaveAttribute("href", "https://www.njit.edu");
  await expect(section.getByRole("link", { name: /See Kanji Gator/ })).toHaveAttribute(
    "href",
    /\/work\/kanji-gator/,
  );
  await section.getByRole("link", { name: "Full résumé" }).click();
  await expect(page).toHaveURL(/\/resume/);
});
