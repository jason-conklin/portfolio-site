import income from "./statestats/median_household_income.json";

/*
 * The ten metrics of statestats.us, as its own catalog defines them (lib/metrics.ts and
 * MetricSelect.tsx in the StateStats repository). The values are a snapshot of the app's
 * public data, made by scripts/build-statestats.mjs. Like the app's map, it covers the fifty
 * states and leaves out the District of Columbia.
 */

export type MetricId =
  | "median_home_value"
  | "median_household_income"
  | "population_total"
  | "unemployment_rate"
  | "median_age"
  | "annual_precipitation"
  | "annual_snowfall"
  | "average_annual_temperature"
  | "earthquake_count"
  | "tornado_count";

export type Unit = "USD" | "people" | "%" | "years" | "in" | "°F" | "events";

export interface Metric {
  id: MetricId;
  name: string;
  category: string;
  unit: Unit;
  source: { name: string; url: string };
  /** What the numbers are, right after the source's name. */
  detail: string;
  /** What a reader should know before comparing them. */
  note?: string;
  /** Something that is only true of one year. */
  yearNotes?: Readonly<Record<number, string>>;
}

export interface Dataset {
  years: readonly number[];
  /** One row per state, in the order of states.json, and one value per year. */
  values: readonly (readonly (number | null)[])[];
}

const acs = {
  name: "U.S. Census Bureau, American Community Survey",
  url: "https://www.census.gov/programs-surveys/acs.html",
};
const climate = {
  name: "NOAA, Climate at a Glance",
  url: "https://www.ncei.noaa.gov/access/monitoring/climate-at-a-glance/",
};
const oneYear = {
  source: acs,
  detail: "1-year estimates",
  note: "No 2020 estimate.",
} as const;

export const metricGroups: readonly {
  name: string;
  metrics: readonly Metric[];
}[] = [
  {
    name: "Money",
    metrics: [
      {
        id: "median_home_value",
        name: "Median Home Value",
        category: "Housing",
        unit: "USD",
        ...oneYear,
        note: "Owner-occupied homes. No 2020 estimate.",
      },
      {
        id: "median_household_income",
        name: "Median Household Income",
        category: "Income",
        unit: "USD",
        ...oneYear,
      },
    ],
  },
  {
    name: "People",
    metrics: [
      {
        id: "population_total",
        name: "Total Population",
        category: "Population",
        unit: "people",
        ...oneYear,
      },
      {
        id: "unemployment_rate",
        name: "Unemployment Rate",
        category: "Labor",
        unit: "%",
        source: {
          name: "BLS, Local Area Unemployment Statistics",
          url: "https://www.bls.gov/lau/",
        },
        detail: "annual averages",
        yearNotes: {
          2025: "2025 is without October, which BLS didn’t publish.",
        },
      },
      {
        id: "median_age",
        name: "Median Age",
        category: "Age",
        unit: "years",
        ...oneYear,
      },
    ],
  },
  {
    name: "Weather",
    metrics: [
      {
        id: "annual_precipitation",
        name: "Annual Precipitation",
        category: "Climate",
        unit: "in",
        source: climate,
        detail: "statewide totals",
      },
      {
        id: "annual_snowfall",
        name: "Annual Snowfall",
        category: "Climate",
        unit: "in",
        source: {
          name: "NOAA, Climate Data Online",
          url: "https://www.ncei.noaa.gov/cdo-web/",
        },
        detail: "station averages",
        note: "A state needs at least three reporting stations.",
      },
      {
        id: "average_annual_temperature",
        name: "Average Annual Temperature",
        category: "Climate",
        unit: "°F",
        source: climate,
        detail: "statewide averages",
      },
      {
        id: "earthquake_count",
        name: "Earthquake Count",
        category: "Natural Hazards",
        unit: "events",
        source: {
          name: "USGS Earthquake Catalog",
          url: "https://earthquake.usgs.gov/earthquakes/search/",
        },
        detail: "magnitude 2.5 and greater",
      },
      {
        id: "tornado_count",
        name: "Tornado Count",
        category: "Severe Weather",
        unit: "events",
        source: {
          name: "NOAA, Storm Events Database",
          url: "https://www.ncei.noaa.gov/stormevents/",
        },
        detail: "tornado records",
        note: "One tornado can have several.",
      },
    ],
  },
];

export const metrics = metricGroups.flatMap((group) => group.metrics);

export const DEFAULT_METRIC: MetricId = "median_household_income";

export function metricById(id: MetricId) {
  const metric = metrics.find((entry) => entry.id === id);
  if (!metric) throw new Error(`Unknown metric: ${id}`);
  return metric;
}

const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const tenths = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });

/** Units and precision as in the app's formatMetricValue. */
export function formatValue(value: number, unit: Unit) {
  switch (unit) {
    case "USD":
      return `$${whole.format(value)}`;
    case "%":
      return `${value.toFixed(1)}%`;
    case "°F":
      return `${tenths.format(value)}°F`;
    case "in":
      return `${tenths.format(value)} in`;
    case "years":
      return `${tenths.format(value)} years`;
    case "events":
      return `${whole.format(value)} ${value === 1 ? "event" : "events"}`;
    case "people":
      return `${whole.format(value)} people`;
  }
}

// Income ships with the map. The others are fetched when they're asked for, then kept.
const files = import.meta.glob<string>(
  [
    "./statestats/*.json",
    "!./statestats/states.json",
    "!./statestats/median_household_income.json",
  ],
  { query: "?url", import: "default", eager: true },
);

export const incomeData: Dataset = income;

const loaded = new Map<MetricId, Promise<Dataset>>([
  ["median_household_income", Promise.resolve(incomeData)],
]);

export function loadMetric(id: MetricId): Promise<Dataset> {
  const known = loaded.get(id);
  if (known) return known;
  const request = fetch(files[`./statestats/${id}.json`]).then((response) => {
    if (!response.ok) throw new Error(`${id}: ${response.status}`);
    return response.json() as Promise<Dataset>;
  });
  loaded.set(id, request);
  // A failed request is forgotten, so that trying again does try again.
  request.catch(() => loaded.delete(id));
  return request;
}
