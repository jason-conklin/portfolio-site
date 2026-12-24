import type { Dataset, MetricId } from "@/content/statestats";

/*
 * How statestats.us turns one year of a metric into colors and ranks (lib/mapScales.ts and
 * MapExplorer.tsx there). Colors compare states within the year on screen.
 */

/** --ramp-0 to --ramp-11 in demos.css, so that each theme has its own. */
const STEPS = 11;
const EXPONENT = 0.7;

export interface Tick {
  value: number;
  /** Where it sits on the color ramp, from 0 to 1. */
  at: number;
}

export interface YearView {
  values: readonly (number | null)[];
  /** From the highest value down. Null where there is no value. */
  ranks: readonly (number | null)[];
  /** How many states have a value, which is what a rank is out of. */
  count: number;
  fills: readonly (string | null)[];
  /** The values at the two ends of the ramp. Null when every state has the same one. */
  domain: readonly [number, number] | null;
  ticks: readonly Tick[] | null;
  trimmed: boolean;
}

const clamp = (t: number) => Math.min(1, Math.max(0, t));

export function rampColor(t: number) {
  const position = clamp(t) * STEPS;
  const step = Math.min(STEPS - 1, Math.floor(position));
  const share = Math.round((position - step) * 100);
  return `color-mix(in oklab, var(--ramp-${step + 1}) ${share}%, var(--ramp-${step}))`;
}

export const rampGradient = `linear-gradient(to right, ${Array.from(
  { length: STEPS + 1 },
  (_, step) => `var(--ramp-${step})`,
).join(", ")})`;

function quantile(sorted: readonly number[], share: number) {
  const index = (sorted.length - 1) * share;
  const low = Math.floor(index);
  const high = Math.ceil(index);
  return sorted[low] + (sorted[high] - sorted[low]) * (index - low);
}

const numbers = (values: readonly (number | null)[]) =>
  values.filter((value) => value !== null).sort((a, b) => a - b);

/** The ends of the ramp, and where a value falls between them. */
function scaleFor(metric: MetricId, sorted: readonly number[]) {
  const low = sorted[0];
  const high = sorted[sorted.length - 1];
  if (sorted.length === 0 || low === high) return null;

  // Alaska has a hundred times the earthquakes of most states. Zero is a count like any other.
  if (metric === "earthquake_count") {
    const at = (value: number) => clamp(Math.log1p(value) / Math.log1p(high));
    return { domain: [0, high] as const, at, trimmed: false };
  }
  // Alaska's cold would leave the other states in half of the ramp.
  if (metric === "average_annual_temperature") {
    const from = quantile(sorted, 0.05);
    const to = quantile(sorted, 0.95);
    if (from < to)
      return { domain: [from, to] as const, at: power(from, to), trimmed: true };
  }
  return { domain: [low, high] as const, at: power(low, high), trimmed: false };
}

const power = (from: number, to: number) => (value: number) =>
  clamp((value - from) / (to - from)) ** EXPONENT;

/**
 * Highest first, and every state gets a place of its own. Tied states keep the app's order,
 * which lists the state codes from 10 up before 01 to 09.
 */
export function rank(values: readonly (number | null)[], ids: readonly string[]) {
  const ranks: (number | null)[] = values.map(() => null);
  values
    .flatMap((value, index) => (value === null ? [] : [{ value, index }]))
    .sort(
      (a, b) =>
        b.value - a.value ||
        Number(ids[a.index] < "10") - Number(ids[b.index] < "10") ||
        a.index - b.index,
    )
    .forEach(({ index }, place) => (ranks[index] = place + 1));
  return ranks;
}

export function viewYear(
  metric: MetricId,
  { years, values: rows }: Dataset,
  year: number,
  ids: readonly string[],
): YearView {
  const column = years.indexOf(year);
  const values = rows.map((row) => row[column] ?? null);
  const sorted = numbers(values);
  // If a year has one value everywhere, the metric's whole range still gives it a color.
  const scale = scaleFor(metric, sorted) ?? scaleFor(metric, numbers(rows.flat()));

  return {
    values,
    ranks: rank(values, ids),
    count: sorted.length,
    fills: values.map((value) =>
      value === null ? null : scale ? rampColor(scale.at(value)) : "var(--no-data)",
    ),
    domain: scale?.domain ?? null,
    trimmed: scale?.trimmed ?? false,
    ticks:
      scale && metric === "earthquake_count"
        ? [0, 10, 50, 200, scale.domain[1]]
            .map((value) => ({ value, at: scale.at(value) }))
            // The highest count is always shown, so a round number too close to it isn't.
            .filter(({ value, at }) => value === scale.domain[1] || at < 0.84)
        : null,
  };
}
