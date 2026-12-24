/**
 * Refreshes the map's data from the public, read-only endpoint behind statestats.us:
 * one small file per metric in src/content/statestats. Run it by hand and review the diff.
 *
 *   node scripts/build-statestats.mjs
 */
import { readFile, writeFile } from "node:fs/promises";

const FOLDER = new URL("../src/content/statestats/", import.meta.url);
const ENDPOINT = "https://www.statestats.us/api/graph-data";
const METRICS = [
  "median_home_value",
  "median_household_income",
  "population_total",
  "unemployment_rate",
  "median_age",
  "annual_precipitation",
  "annual_snowfall",
  "average_annual_temperature",
  "earthquake_count",
  "tornado_count",
];

const states = JSON.parse(await readFile(new URL("states.json", FOLDER), "utf8"));

const files = await Promise.all(
  METRICS.map(async (metric) => {
    const response = await fetch(`${ENDPOINT}?metric=${metric}`);
    if (!response.ok) throw new Error(`${metric}: ${response.status}`);
    const { metric: about, availableYears: years, series } = await response.json();
    // The pipeline can fall back to generated values, and says so in the source's name.
    if (/synthetic/i.test(about.sourceName)) throw new Error(`${metric} is synthetic`);

    // One row per state, in the order of states.json. A year without a value stays null.
    const values = states.map(({ id, name }) => {
      const points = series.find(({ stateId }) => stateId === id)?.points;
      if (!points) throw new Error(`${metric}: nothing for ${name}`);
      return years.map((year) => {
        const value = points.find((point) => point.year === year)?.value ?? null;
        if (value !== null && !Number.isFinite(value)) throw new Error(`${name} ${year}`);
        return value;
      });
    });
    return [metric, { years, values }];
  }),
);

// Written only once every metric has passed.
for (const [metric, data] of files) {
  await writeFile(new URL(`${metric}.json`, FOLDER), `${JSON.stringify(data)}\n`);
}
