import { expect, test, type Page } from "@playwright/test";

const products = ["statestats", "applictus", "giftperch"] as const;
const names = ["StateStats", "Applictus", "GiftPerch"] as const;

const front = (page: Page) => page.locator('.stage-card[data-depth="0"]');
const button = (page: Page) => page.locator(".stage-play");
const tab = (page: Page, name: string) => page.getByRole("tab", { name });
const isFront = (page: Page, slug: string) =>
  expect(front(page).locator(`#stage-${slug}`)).toHaveCount(1);

/** The clock is the line on the marked tab, so tests can read it and move it by hand. */
const clock = (page: Page) =>
  page.evaluate(() => {
    const [line] = document
      .getAnimations()
      .filter((a) =>
        ((a.effect as KeyframeEffect).target as Element)?.matches(".stage-time"),
      );
    return line
      ? { state: line.playState, time: Math.round(Number(line.currentTime)) }
      : null;
  });
const state = async (page: Page) => (await clock(page))?.state ?? "none";

/** Moves the clock to just before the end and lets it finish by itself. */
async function runOut(page: Page) {
  await expect.poll(() => state(page), { timeout: 10_000 }).toBe("running");
  await page.evaluate(() => {
    const [line] = document
      .getAnimations()
      .filter((a) =>
        ((a.effect as KeyframeEffect).target as Element)?.matches(".stage-time"),
      );
    line.currentTime = Number(line.effect!.getTiming().duration) - 30;
  });
}

/** Waits until no part of the stack moves. */
const settled = (page: Page) =>
  expect
    .poll(() =>
      page.evaluate(
        () =>
          document
            .getAnimations()
            .filter((a) =>
              ((a.effect as KeyframeEffect).target as Element)?.matches("[data-part]"),
            ).length,
      ),
    )
    .toBe(0);

/** The product whose screen the phone shows: the uppermost one that can be seen. */
const onPhone = (page: Page) =>
  page.evaluate(() => {
    const box = document.querySelector(".stage-phone-screen")!.getBoundingClientRect();
    const [top] = [...document.querySelectorAll<HTMLElement>(".stage-phone [data-place]")]
      .filter((el) => {
        const rect = el.getBoundingClientRect();
        return (
          getComputedStyle(el).opacity === "1" &&
          rect.top <= box.top + 1 &&
          rect.bottom >= box.bottom - 1
        );
      })
      .sort((a, b) => +getComputedStyle(b).zIndex - +getComputedStyle(a).zIndex);
    const image = top?.querySelector("img");
    return image?.naturalWidth ? Number(top.dataset.place) : -1;
  });

async function open(page: Page) {
  await page.goto("/");
  await page.locator(".stage-cards").scrollIntoViewIfNeeded();
}

test("the stack turns through all three products and starts over @all", async ({
  page,
}) => {
  const isPhone = page.viewportSize()!.width < 640;
  await open(page);
  await isFront(page, "statestats");
  const box = () =>
    page.evaluate(() =>
      ["#home", ".stage", ".stage-cards", ".stage-tabs", "h1", "#works"].map((s) => {
        const { x, y, width, height } = document
          .querySelector(s)!
          .getBoundingClientRect();
        return [x, y + scrollY, width, height].map(Math.round).join();
      }),
    );
  const before = await box();
  for (const next of [1, 2, 0]) {
    await runOut(page);
    await isFront(page, products[next]);
    expect(await box()).toEqual(before); // Also while it moves.
    await expect(tab(page, names[next])).toHaveAttribute("aria-selected", "true");
    await settled(page);
    expect(await box()).toEqual(before);
    const image = front(page).locator("img");
    expect(
      await image.evaluate((el: HTMLImageElement) => el.naturalWidth),
    ).toBeGreaterThan(0);
    if (!isPhone) expect(await onPhone(page)).toBe(next);
    await expect(page.locator(".stage [role=tabpanel]:not([inert])")).toHaveCount(1);
  }
  const traces = await page.locator("#home .trace-body").count();
  expect(traces).toBeGreaterThan(0);
});

test("the windows change layers only while they don't touch", async ({ page }) => {
  await open(page);
  await page.locator(".stage-tabs").hover();
  await expect(page.locator(".stage-card img")).toHaveCount(3);
  await page.evaluate(() => {
    const { animate } = Element.prototype;
    const moves: Animation[] = [];
    Object.assign(window, { moves });
    Element.prototype.animate = function (...args) {
      const animation = animate.apply(this, args);
      if ((this as HTMLElement).dataset.part) {
        animation.pause();
        moves.push(animation);
      }
      return animation;
    };
  });
  await tab(page, "Applictus").click();
  await isFront(page, "applictus");
  const result = await page.evaluate(() => {
    const { moves } = window as unknown as { moves: Animation[] };
    const cards = [...document.querySelectorAll<HTMLElement>(".stage-card")];
    const seen = (card: HTMLElement) => {
      const fold = card.querySelector(".stage-fold")!.getBoundingClientRect();
      return { top: card.getBoundingClientRect().top, bottom: fold.bottom };
    };
    const layer = (card: HTMLElement) => +getComputedStyle(card).zIndex;
    let swaps = 0;
    let overlap = -Infinity;
    let last = cards.map(layer);
    const duration = Number(moves[0].effect!.getTiming().duration);
    for (let t = 0; t < duration; t += 5) {
      moves.forEach((animation) => (animation.currentTime = t));
      const now = cards.map(layer);
      if (new Set(now).size < 3) return { error: `two windows share a layer at ${t}` };
      if (Math.sign(now[0] - now[2]) !== Math.sign(last[0] - last[2])) {
        swaps++;
        overlap = Math.max(overlap, seen(cards[0]).bottom - seen(cards[2]).top);
      }
      last = now;
    }
    return { swaps, clear: overlap <= 0 };
  });
  expect(result).toEqual({ swaps: 1, clear: true });
});

test("a chosen product comes to the front and stops the rotation @all", async ({
  page,
}) => {
  await open(page);
  await expect(button(page)).toHaveAccessibleName("Pause rotation");
  await tab(page, "GiftPerch").click();
  await isFront(page, "giftperch");
  await expect(button(page)).toHaveAccessibleName("Start rotation");
  expect(await state(page)).toBe("none");
  await settled(page);
  await button(page).click();
  await expect(button(page)).toHaveAccessibleName("Pause rotation");
  await runOut(page);
  await isFront(page, "statestats");
  await button(page).click();
  expect(await state(page)).toBe("none");
});

test("a turn can change its mind without a jump", async ({ page }) => {
  await open(page);
  await page.locator(".stage-tabs").hover();
  await expect(page.locator(".stage-card img")).toHaveCount(3);
  await page.waitForTimeout(500);
  const jump = await page.evaluate(async () => {
    const card = document.querySelector(".stage-card")!;
    const click = (slug: string) => document.getElementById(`tab-${slug}`)!.click();
    const top = () => card.getBoundingClientRect().top;
    const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
    let worst = 0;
    click("applictus");
    for (const slug of ["statestats", "giftperch", "applictus", "statestats"]) {
      await wait(170);
      // Until a new frame, Safari reports the position of the last one.
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const before = top();
      click(slug);
      await Promise.resolve();
      worst = Math.max(worst, Math.abs(top() - before));
    }
    return worst;
  });
  expect(jump).toBeLessThan(3);
  await isFront(page, "statestats");
  await settled(page);
  // Exactly at rest again: nothing has added up.
  const card = page.locator(".stage-card").first();
  await expect(card).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, 0)");
  expect(await onPhone(page)).toBe(0);
  // Choosing what is already in front does nothing.
  await tab(page, "StateStats").click();
  await tab(page, "StateStats").click();
  await isFront(page, "statestats");
  await settled(page);
});

test("a mouse over the stage holds the rotation, and leaving lets it go on", async ({
  page,
}) => {
  await open(page);
  await expect.poll(() => state(page), { timeout: 10_000 }).toBe("running");
  await front(page).hover();
  await expect.poll(() => state(page)).toBe("paused");
  // A pause takes effect with the next frame.
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.ready)));
  const held = await clock(page);
  await page.waitForTimeout(300);
  expect(await clock(page)).toEqual(held);
  await expect(button(page)).toHaveAccessibleName("Pause rotation");
  await page.mouse.move(5, 5);
  await expect.poll(() => state(page)).toBe("running");
});

test("the keyboard stops the rotation for good, until it is started again", async ({
  page,
  browserName,
}) => {
  await open(page);
  await expect.poll(() => state(page), { timeout: 10_000 }).toBe("running");
  await page.getByRole("link", { name: "Virtus", exact: false }).first().focus();
  await page.keyboard.press("Tab");
  await expect(button(page)).toBeFocused();
  await expect(button(page)).toHaveAccessibleName("Start rotation");
  await page.keyboard.press("Tab");
  await expect(tab(page, "StateStats")).toBeFocused();
  if (browserName !== "webkit") {
    // Safari's Tab key passes over links, unless its settings say otherwise.
    await page.keyboard.press("Tab");
    await expect(front(page).getByRole("link")).toBeFocused();
  }
  await page.keyboard.press("Tab"); // The windows behind have nothing to stop at.
  expect(await page.evaluate(() => !!document.activeElement?.closest(".stage"))).toBe(
    false,
  );
  expect(await state(page)).toBe("none");
  await button(page).focus();
  await page.keyboard.press("Enter");
  await expect(button(page)).toHaveAccessibleName("Pause rotation");
  await expect.poll(() => state(page)).toBe("running");
  await expect(button(page)).toBeFocused();
});

test("the rotation rests while nobody can see it", async ({ page }) => {
  await open(page);
  await expect.poll(() => state(page), { timeout: 10_000 }).toBe("running");
  await page.locator("#contact").scrollIntoViewIfNeeded();
  await expect.poll(() => state(page)).toBe("paused");
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect.poll(() => state(page)).toBe("running");
  const hide = (hidden: boolean) =>
    page.evaluate((value) => {
      Object.defineProperty(document, "hidden", { value, configurable: true });
      document.dispatchEvent(new Event("visibilitychange"));
    }, hidden);
  await hide(true);
  await expect.poll(() => state(page)).toBe("paused");
  await hide(false);
  await expect.poll(() => state(page)).toBe("running");
});

test("with reduced motion nothing turns, and products change at once @all", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await expect(button(page)).toBeHidden();
  await page.waitForTimeout(1500);
  expect(await state(page)).toBe("none");
  await tab(page, "GiftPerch").click();
  await isFront(page, "giftperch");
  await settled(page);
  // The setting can change while the page is open.
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(button(page)).toBeVisible();
  await button(page).click();
  await expect.poll(() => state(page), { timeout: 10_000 }).toBe("running");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(() => state(page)).toBe("none");
});

test("a theme change or a resize during a turn does no harm", async ({ page }) => {
  await open(page);
  await tab(page, "Applictus").click();
  await page
    .getByRole("button", { name: /theme|mode/i })
    .first()
    .click();
  await page.setViewportSize({ width: 820, height: 900 });
  await settled(page);
  await isFront(page, "applictus");
  await expect(page.locator(".stage-phone")).toBeHidden();
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect.poll(() => onPhone(page)).toBe(1);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThanOrEqual(0);
});

test("a failed screenshot is asked for again, and the rotation waits for it", async ({
  page,
}) => {
  let down = true;
  await page.route(/statestats-phone-.*\.(avif|webp)/, (route) =>
    down ? route.abort("connectionrefused") : route.continue(),
  );
  await open(page);
  // The product's mark stands in: no empty phone and no broken picture.
  const phone = page.locator(".stage-phone [data-place='0']");
  await expect(phone.locator("[data-failed]")).toHaveCount(1);
  await expect(phone.locator("img")).toHaveJSProperty("complete", true);
  expect(await state(page)).not.toBe("running");
  down = false;
  await expect(phone.locator("[data-failed]")).toHaveCount(0, { timeout: 8000 });
  await expect.poll(() => onPhone(page)).toBe(0);
  await expect.poll(() => state(page), { timeout: 10_000 }).toBe("running");
});

test("the next images wait for the page, and the ones after for the next turn", async ({
  page,
}) => {
  const pictures = () =>
    page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>(".stage [data-place]")]
        .filter((place) => place.querySelector(".stage-image img"))
        .map((place) => `${place.dataset.part} ${place.dataset.place}`)
        .sort(),
    );
  await page.goto("/", { waitUntil: "load" });
  expect(await pictures()).toEqual(["card 0", "phone 0"]);
  await runOut(page);
  expect(await pictures()).toEqual(["card 0", "card 1", "phone 0", "phone 1"]);
  await isFront(page, "applictus");
  await expect.poll(async () => (await pictures()).length).toBe(6);
});

test("a window opens its case study during a turn, and home comes back whole", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await open(page);
  await tab(page, "Applictus").click();
  await isFront(page, "applictus");
  await front(page).getByRole("link").click();
  await expect(page).toHaveURL("/work/applictus");
  await expect(page.locator("h1")).toHaveText("Applictus");
  expect(await state(page)).toBe("none");
  await page.goBack();
  await isFront(page, "statestats");
  await settled(page);
  expect(errors).toEqual([]);
});
