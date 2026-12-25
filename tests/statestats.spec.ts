import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import states from "../src/content/statestats/states.json" with { type: "json" };
import { rank, viewYear } from "../src/demos/choropleth";

/*
 * Expected values were read off the tooltips of statestats.us in December 2026, for the latest
 * year of each metric. They tie the showcase to the app it stands for.
 */
const live = [
  ["Median Home Value", "USD", 2024, "$233,300", 43, "$170,800", "$875,900", /Census/],
  [
    "Median Household Income",
    "USD",
    2024,
    "$66,659",
    44,
    "$59,127",
    "$104,828",
    /Census/,
  ],
  [
    "Total Population",
    "people",
    2024,
    "5,157,699 people",
    24,
    "587,618",
    "39,431,263",
    /Census/,
  ],
  ["Unemployment Rate", "%", 2025, "2.9%", 46, "2.0%", "5.5%", /BLS/],
  ["Median Age", "years", 2024, "39.6 years", 23, "32.5 years", "44.9 years", /Census/],
  [
    "Annual Precipitation",
    "in",
    2025,
    "51.8 in",
    5,
    "9.4 in",
    "57.5 in",
    /NOAA, Climate at/,
  ],
  ["Annual Snowfall", "in", 2025, "3.3 in", 43, "0.3 in", "107 in", /NOAA, Climate Data/],
  ["Average Annual Temperature", "°F", 2025, "64.6°F", 7, "42.6°F", "67.4°F", /NOAA/],
  ["Earthquake Count", "events", 2025, "0 events", 49, "0", "1,194", /USGS/],
  [
    "Tornado Count",
    "events",
    2025,
    "95 events",
    6,
    "0 events",
    "143 events",
    /Storm Events/,
  ],
] as const;

const bay = (page: Page) => page.locator(".bay--statestats");
const picker = (page: Page) => bay(page).getByRole("button", { name: /^Metric/ });
const tip = (page: Page) => page.locator(".state-tip");
const slider = (page: Page) => bay(page).getByRole("slider", { name: "Year" });
const state = (page: Page, name: string) =>
  page.locator(`.state[aria-label^="${name}:"]`);
const map = (page: Page) => page.locator(".states-map");
const fills = (page: Page) =>
  page.locator(".state").evaluateAll((all) => all.map((path) => path.style.fill));

/** A point on the state itself. The middle of Florida's box is in the Gulf. */
async function pointOn(page: Page, name: string) {
  await map(page).scrollIntoViewIfNeeded();
  const [x, y] = states.find((entry) => entry.name === name)?.at ?? [0, 0];
  const box = await map(page).boundingBox();
  if (!box) throw new Error("No map");
  const scale = box.width / 975;
  return [box.x + x * scale, box.y + y * scale] as const;
}
const point = async (page: Page, name: string) =>
  page.mouse.move(...(await pointOn(page, name)));
const tap = async (page: Page, name: string) =>
  page.touchscreen.tap(...(await pointOn(page, name)));

async function open(page: Page) {
  await page.goto("/");
  await page.locator("#work-statestats").scrollIntoViewIfNeeded();
  await expect(page.locator(".state")).toHaveCount(50);
  await map(page).scrollIntoViewIfNeeded();
}

async function choose(page: Page, name: string) {
  await picker(page).click();
  await page.getByRole("option", { name }).click();
  await expect(map(page)).toHaveAttribute("aria-label", new RegExp(name));
}

test("the picker offers the app's ten metrics in its three groups", async ({ page }) => {
  await open(page);
  await expect(picker(page)).toContainText("Median Household Income");
  await expect(slider(page)).toHaveAttribute("aria-valuetext", "2024");
  // Neither the old state list nor a fixed readout.
  await expect(bay(page).getByRole("combobox")).toHaveCount(0);
  await expect(tip(page)).toHaveCount(0);

  await picker(page).click();
  const list = page.getByRole("listbox", { name: "Metric" });
  await expect(list.getByRole("option")).toHaveText([
    /Median Home Value.*Housing · USD/,
    /Median Household Income.*Income · USD/,
    /Total Population.*Population · people/,
    /Unemployment Rate.*Labor · %/,
    /Median Age.*Age · years/,
    /Annual Precipitation.*Climate · in/,
    /Annual Snowfall.*Climate · in/,
    /Average Annual Temperature.*Climate · °F/,
    /Earthquake Count.*Natural Hazards · events/,
    /Tornado Count.*Severe Weather · events/,
  ]);
  for (const [group, count] of [
    ["Money", 2],
    ["People", 3],
    ["Weather", 5],
  ] as const) {
    await expect(
      list.getByRole("group", { name: group }).getByRole("option"),
    ).toHaveCount(count);
  }
  await expect(list.locator('[aria-selected="true"]')).toHaveText(/Median Household/);
});

test("every metric shows the values, ranks, scale and source of the app", async ({
  page,
}) => {
  await open(page);
  const seen = new Set<string>();
  for (const [name, , year, value, place, low, high, source] of live) {
    await choose(page, name);
    await slider(page).press("End");
    await expect(slider(page)).toHaveAttribute("aria-valuetext", String(year));
    const count = name === "Annual Snowfall" ? 49 : 50;
    await expect(state(page, "Alabama")).toHaveAttribute(
      "aria-label",
      `Alabama: ${value}, rank ${place} of ${count}`,
    );
    const ends = bay(page).locator(".ramp-ends span");
    await expect(ends.first()).toContainText(low);
    await expect(ends.last()).toContainText(high);
    const about = bay(page).locator(".states-source");
    await expect(about).toContainText(source);
    await expect(about.getByRole("link")).toHaveAttribute("href", /\.gov\//);
    await expect(about).not.toContainText("inflation");
    // Only the Census survey skipped 2020.
    if (String(source).includes("Census")) await expect(about).toContainText("No 2020");
    else await expect(about).not.toContainText("2020");
    seen.add((await fills(page)).join());
  }
  expect(seen.size).toBe(live.length);
});

test("each metric has its own years, and keeps the chosen one when it can", async ({
  page,
}) => {
  await open(page);
  await expect(slider(page)).toHaveAttribute("max", "18");
  await choose(page, "Tornado Count");
  await expect(slider(page)).toHaveAttribute("max", "25");
  await expect(slider(page)).toHaveAttribute("aria-valuetext", "2024");
  await slider(page).fill("20");
  await expect(slider(page)).toHaveAttribute("aria-valuetext", "2020");
  // The survey has no 2020, so it goes to its latest year, as the app does.
  await choose(page, "Median Age");
  await expect(slider(page)).toHaveAttribute("aria-valuetext", "2024");
  await slider(page).fill("14");
  await expect(slider(page)).toHaveAttribute("aria-valuetext", "2019");
  await slider(page).fill("15");
  await expect(slider(page)).toHaveAttribute("aria-valuetext", "2021");
});

test("a state without data says so, and a zero stays a zero", async ({ page }) => {
  await open(page);
  await choose(page, "Annual Snowfall");
  await expect(bay(page).locator(".ramp-note")).toHaveText("No data: Hawaii");
  await expect(state(page, "Hawaii")).toHaveAttribute("style", /url/);
  await point(page, "Hawaii");
  await expect(tip(page)).toContainText("Data unavailable");
  await expect(tip(page)).toContainText("Not ranked");
  await choose(page, "Tornado Count");
  await expect(state(page, "Nevada")).toHaveAttribute(
    "aria-label",
    /Nevada: 0 events, rank/,
  );
  await expect(state(page, "Nevada")).toHaveAttribute("style", /color-mix/);
});

test("ranks and colors hold up with gaps, ties, one value and frost", () => {
  const ids = ["01", "02", "04", "10", "11"];
  expect(rank([5, null, 9, 5, 0], ids)).toEqual([3, null, 1, 2, 4]);

  const view = (metric: Parameters<typeof viewYear>[0], column: (number | null)[]) =>
    viewYear(metric, { years: [2024], values: column.map((v) => [v]) }, 2024, ids);
  const cold = view("average_annual_temperature", [-12.5, -3, 0, 20, null]);
  expect(cold.count).toBe(4);
  expect(cold.ranks).toEqual([4, 3, 2, 1, null]);
  expect(cold.domain?.[0]).toBeLessThan(0);
  expect(cold.fills[4]).toBeNull();
  const same = view("tornado_count", [0, 0, 0, 0, 0]);
  expect(same.domain).toBeNull();
  expect(same.fills.join()).not.toContain("NaN");
  // The app's curve: the middle of the range lies at 0.5 ** 0.7 of the ramp.
  expect(view("median_age", [30, 35, 40, null, null]).fills[1]).toBe(
    "color-mix(in oklab, var(--ramp-7) 77%, var(--ramp-6))",
  );
});

test("the tooltip follows the pointer, updates, and leaves with it", async ({ page }) => {
  await open(page);
  await state(page, "Nebraska").hover();
  await expect(tip(page)).toHaveText(
    /Nebraska.*Median Household Income.*\$76,376.*Rank 31 \/ 50.*2024/,
  );
  await expect(tip(page)).toHaveCSS("pointer-events", "none");
  await expect(page.locator(".state-outline")).toHaveCount(1);
  const height = (await bay(page).boundingBox())?.height;

  const start = await tip(page).boundingBox();
  const box = await state(page, "Nebraska").boundingBox();
  if (!start || !box) throw new Error("Nothing to measure");
  await page.mouse.move(box.x + box.width / 2 + 20, box.y + box.height / 2);
  await expect
    .poll(async () => Math.round(((await tip(page).boundingBox())?.x ?? 0) - start.x))
    .toBe(20);

  await state(page, "Kansas").hover();
  await expect(tip(page)).toContainText("Kansas");
  await expect(tip(page)).toHaveCount(1);
  await page.locator("#work-statestats").hover();
  await expect(tip(page)).toHaveCount(0);
  await expect(page.locator(".state-outline")).toHaveCount(0);
  expect((await bay(page).boundingBox())?.height).toBe(height);
});

test("the tooltip stays on screen at every edge of the map", async ({ page }) => {
  for (const width of [1440, 1024, 768]) {
    await page.setViewportSize({ width, height: 800 });
    await open(page);
    for (const name of ["Washington", "Maine", "Florida", "Hawaii", "Rhode Island"]) {
      await point(page, name);
      await expect(tip(page)).toContainText(name);
      const box = await tip(page).boundingBox();
      if (!box) throw new Error("No tooltip");
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      expect(box.y + box.height).toBeLessThanOrEqual(800);
    }
  }
});

test("a clicked state stays while the metric and year change", async ({ page }) => {
  await open(page);
  await state(page, "Texas").click();
  await expect(state(page, "Texas")).toHaveAttribute("aria-pressed", "true");
  await slider(page).fill("0");
  await expect(tip(page)).toHaveText(/Texas.*\$42,139.*2005/);
  await choose(page, "Total Population");
  await expect(tip(page)).toHaveText(/Texas.*Total Population.*people.*2005/);
  // Another state takes over while the pointer is on it.
  await state(page, "Ohio").hover();
  await expect(tip(page)).toContainText("Ohio");
  await slider(page).hover();
  await expect(tip(page)).toContainText("Texas");
  await page.locator("#work-statestats").click();
  await expect(tip(page)).toHaveCount(0);
});

test("the map can be read with the keyboard alone", async ({ page }) => {
  await open(page);
  await picker(page).focus();
  await page.keyboard.press("Shift+Tab");
  await expect(state(page, "New Jersey")).toBeFocused();
  await expect(tip(page)).toContainText("New Jersey");
  await page.keyboard.press("ArrowLeft");
  await expect(state(page, "Pennsylvania")).toBeFocused();
  await expect(tip(page)).toContainText("Pennsylvania");
  await page.keyboard.press("n");
  await expect(state(page, "Rhode Island")).not.toBeFocused();
  await page.keyboard.press("t");
  await expect(state(page, "Tennessee")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(state(page, "Tennessee")).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(tip(page)).toHaveCount(0);
  // One stop for the whole map, where it was left.
  await expect(page.locator('.state[tabindex="0"]')).toHaveCount(1);
  await page.keyboard.press("Tab");
  await expect(picker(page)).toBeFocused();
});

test("the open list and an open state pass axe in both themes", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const colorScheme of ["dark", "light"] as const) {
    await page.emulateMedia({ colorScheme });
    await open(page);
    await state(page, "Texas").click();
    const scan = async () =>
      (await new AxeBuilder({ page }).include(".bay--statestats").analyze()).violations;
    expect(await scan()).toEqual([]);
    await picker(page).click();
    expect(await scan()).toEqual([]);
  }
});

test("arrow keys reach all fifty states", async ({ page }) => {
  await open(page);
  await state(page, "New Jersey").focus();
  const reached = await page.evaluate(() => {
    const index = (node: Element | null) => node?.getAttribute("data-state") ?? "";
    const queue = [index(document.activeElement)];
    const seen = new Set(queue);
    for (const from of queue) {
      for (const key of ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]) {
        const path = document.querySelector<SVGPathElement>(
          `.state[data-state="${from}"]`,
        );
        path?.focus();
        path?.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
        const next = index(document.activeElement);
        if (!seen.has(next)) {
          seen.add(next);
          queue.push(next);
        }
      }
    }
    return seen.size;
  });
  expect(reached).toBe(50);
});

test("the picker works from the keyboard and gives the focus back", async ({
  page,
  browserName,
}) => {
  await open(page);
  const list = page.getByRole("listbox");
  await picker(page).focus();
  await page.keyboard.press("Enter");
  await expect(list).toBeFocused();
  await expect(picker(page)).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("End");
  await expect(list.locator("[data-active]")).toContainText("Tornado Count");
  await page.keyboard.press("ArrowDown");
  await expect(list.locator("[data-active]")).toContainText("Median Home Value");
  await page.keyboard.press("Escape");
  await expect(list).toHaveCount(0);
  await expect(picker(page)).toBeFocused();
  await expect(picker(page)).toContainText("Median Household Income");

  await page.keyboard.press("ArrowDown");
  await page.keyboard.type("median a");
  await page.keyboard.press("Enter");
  await expect(picker(page)).toBeFocused();
  await expect(map(page)).toHaveAttribute("aria-label", /Median Age/);

  await picker(page).click();
  await page.locator("#work-statestats").click();
  await expect(list).toHaveCount(0);
  await picker(page).click();
  await page.keyboard.press("Tab");
  await expect(list).toHaveCount(0);
  // The source's link comes first, except in Safari, whose Tab key passes over links.
  if (browserName === "webkit") await expect(slider(page)).toBeFocused();
  else await expect(slider(page)).not.toBeFocused();
});

test("the open list is never cut off", async ({ page }) => {
  for (const [width, height] of [
    [1440, 900],
    [1024, 700],
    [768, 500],
    [390, 844],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    await open(page);
    for (const block of ["start", "end"] as const) {
      await picker(page).evaluate((node, to) => {
        const y = node.getBoundingClientRect().top + window.scrollY;
        const top = to === "start" ? y - 80 : y - window.innerHeight + 100;
        window.scrollTo({ top, behavior: "instant" });
      }, block);
      await picker(page).click();
      const list = page.getByRole("listbox");
      const box = await list.boundingBox();
      if (!box) throw new Error("No list");
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      expect(box.y + box.height).toBeLessThanOrEqual(height);
      expect(box.height).toBeGreaterThan(200);
      expect(await list.getAttribute("data-side")).toBe(
        block === "start" ? "below" : "above",
      );
      // Really in front, and the last option can be scrolled to.
      await page.keyboard.press("End");
      const last = list.getByRole("option").last();
      expect(
        await last.evaluate((node) => {
          const { left, top, width: w, height: h } = node.getBoundingClientRect();
          return node.contains(document.elementFromPoint(left + w / 2, top + h / 2));
        }),
      ).toBe(true);
      await page.keyboard.press("Escape");
    }
  }
});

test("only the last choice counts when answers arrive out of order", async ({ page }) => {
  const waits: Record<string, number> = { median_age: 900, tornado_count: 500 };
  await page.route(/\/assets\/(median_age|tornado_count).*\.json/, async (route) => {
    const name = Object.keys(waits).find((key) => route.request().url().includes(key));
    await new Promise((done) => setTimeout(done, waits[name ?? ""]));
    await route.continue();
  });
  await open(page);
  for (const name of ["Median Age", "Tornado Count", "Earthquake Count"]) {
    await picker(page).click();
    await page.getByRole("option", { name }).click();
  }
  await expect(map(page)).toHaveAttribute("aria-label", /Earthquake Count/);
  await page.waitForTimeout(1200);
  await expect(map(page)).toHaveAttribute("aria-label", /Earthquake Count/);
  await expect(picker(page)).toContainText("Earthquake Count");
  await expect(bay(page).locator(".states-source")).toContainText("USGS");
});

test("a metric that fails to load says so and can be tried again", async ({ page }) => {
  let blocked = true;
  await page.route(/\/assets\/median_age.*\.json/, (route) =>
    blocked ? route.abort() : route.continue(),
  );
  await open(page);
  await picker(page).click();
  await page.getByRole("option", { name: "Median Age" }).click();
  await expect(bay(page).getByRole("alert")).toContainText("Median Age didn’t load");
  await expect(map(page)).toHaveAttribute("aria-label", /Median Household Income/);
  blocked = false;
  await bay(page).getByRole("button", { name: "Try again" }).click();
  await expect(map(page)).toHaveAttribute("aria-label", /Median Age/);
});

test("the extra metrics cost nothing until someone asks for them", async ({ page }) => {
  const asked: string[] = [];
  page.on("request", (request) => {
    if (/\.json$/.test(request.url())) asked.push(request.url());
  });
  await open(page);
  await page.waitForLoadState("networkidle");
  expect(asked).toEqual([]);
  await choose(page, "Tornado Count");
  await choose(page, "Median Household Income");
  await choose(page, "Tornado Count");
  expect(asked.filter((url) => url.includes("tornado_count"))).toHaveLength(1);
});

test("tapping shows a state, moves on, and closes again @phone", async ({ page }) => {
  test.skip(!test.info().project.use.hasTouch, "Needs a touch screen");
  const errors: string[] = [];
  page.on(
    "console",
    (message) => message.type() === "error" && errors.push(message.text()),
  );
  page.on("pageerror", (error) => errors.push(error.message));
  await open(page);
  await expect(page.getByText("Tap a state to explore")).toBeVisible();

  await tap(page, "Texas");
  await expect(tip(page)).toHaveText(/Texas.*\$79,721.*Rank/);
  await tap(page, "Florida");
  await expect(tip(page)).toContainText("Florida");
  // Four pixels wide here.
  await tap(page, "Rhode Island");
  await expect(tip(page)).toContainText("Rhode Island");
  await tip(page).tap();
  await expect(tip(page)).toHaveCount(0);

  await tap(page, "Texas");
  await picker(page).tap();
  await page.getByRole("option", { name: "Median Age" }).tap();
  await expect(tip(page)).toHaveText(/Texas.*Median Age.*35\.9 years/);
  await page.locator("#work-statestats").tap();
  await expect(tip(page)).toHaveCount(0);

  const wide = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(wide).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test("the showcase fits every width in both themes, without errors", async ({ page }) => {
  const errors: string[] = [];
  page.on(
    "console",
    (message) => message.type() === "error" && errors.push(message.text()),
  );
  page.on("pageerror", (error) => errors.push(error.message));
  for (const width of [320, 430, 768, 1024, 1280, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    await choose(page, "Average Annual Temperature");
    await state(page, "Nebraska").click();
    for (const theme of ["dark", "light"]) {
      await page.evaluate((to) => {
        document.documentElement.dataset.theme = to;
      }, theme);
      // The open tooltip follows the theme, and nothing sticks out.
      await expect(tip(page)).toContainText("Nebraska");
      const [ground, ink] = await tip(page).evaluate((node) => {
        const style = getComputedStyle(node);
        const light = (color: string) => {
          const context = document.createElement("canvas").getContext("2d");
          if (!context) return 0;
          context.fillStyle = color;
          context.fillRect(0, 0, 1, 1);
          return context.getImageData(0, 0, 1, 1).data[1];
        };
        return [light(style.backgroundColor), light(style.color)];
      });
      expect(ground > ink).toBe(theme === "light");
      const wide = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(wide, `${width} ${theme}`).toBeLessThanOrEqual(0);
    }
    const [left, right] = await bay(page)
      .locator(".states-controls > div")
      .evaluateAll((columns) => columns.map((node) => node.getBoundingClientRect()));
    if (width >= 768) expect(Math.abs(left.top - right.top)).toBeLessThan(1);
    else expect(right.top).toBeGreaterThan(left.bottom);
  }
  expect(errors).toEqual([]);
});
