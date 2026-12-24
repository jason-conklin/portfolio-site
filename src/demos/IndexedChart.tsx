import { useState, type PointerEvent } from "react";

import { formatValue, incomeData } from "@/content/statestats";
import { Announcement, Choices, Slider } from "@/demos/controls";

const { years } = incomeData;
const dollars = (value: number) => formatValue(value, "USD");

// Rows of the data file, which follow the order of statestats/states.json. Importing that file
// for five names would bring every state's outline along.
const ROWS = { California: 4, "New Jersey": 29, "New York": 31, Florida: 8, Texas: 42 };
const NAMES = Object.keys(ROWS);
const series = Object.entries(ROWS).map(([name, row]) => {
  const raw = incomeData.values[row].map(Number);
  return { name, raw, indexed: raw.map((value) => (value / raw[0]) * 100) };
});

const W = 720;
const H = 360;
const PAD = { top: 16, right: 124, bottom: 32, left: 74 };
const first = years[0];
const last = years[years.length - 1];
const x = (year: number) =>
  PAD.left + ((year - first) / (last - first)) * (W - PAD.left - PAD.right);

const scales = {
  raw: { ticks: [40000, 60000, 80000, 100000], min: 38000, max: 108000 },
  indexed: { ticks: [100, 125, 150, 175], min: 94, max: 194 },
};

/** Pushes line-end labels apart until none overlap. */
function spread(positions: number[], gap: number) {
  const order = positions.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y);
  for (let k = 1; k < order.length; k++) {
    order[k].y = Math.max(order[k].y, order[k - 1].y + gap);
  }
  const overflow = Math.max(0, order[order.length - 1].y - (H - PAD.bottom));
  const result: number[] = [];
  order.forEach(({ y, i }) => (result[i] = y - overflow));
  return result;
}

export default function IndexedChart() {
  const [view, setView] = useState<"raw" | "indexed">("raw");
  const [focus, setFocus] = useState("Texas");
  const [yearIndex, setYearIndex] = useState(years.length - 1);

  const scale = scales[view];
  const y = (value: number) =>
    H -
    PAD.bottom -
    ((value - scale.min) / (scale.max - scale.min)) * (H - PAD.top - PAD.bottom);
  const line = (values: number[]) => {
    // 2020 is missing: the Census Bureau didn't publish standard one-year estimates.
    const gap = years.indexOf(2021);
    const points = values.map((v, i) => `${x(years[i]).toFixed(1)} ${y(v).toFixed(1)}`);
    return `M${points.slice(0, gap).join("L")}M${points.slice(gap).join("L")}`;
  };
  const labels = spread(
    series.map((s) => y(s[view][years.length - 1])),
    19,
  );

  const ranked = [...series].sort((a, b) => b[view][yearIndex] - a[view][yearIndex]);
  const focused = series.find((s) => s.name === focus) ?? series[0];
  const place = ranked.indexOf(focused) + 1;
  const format = (value: number) => (view === "raw" ? dollars(value) : value.toFixed(0));
  const placeText = ["the highest", "second", "third", "fourth", "the lowest"][place - 1];
  const sentence =
    view === "raw"
      ? `In ${years[yearIndex]}, the median household in ${focus} earned ${dollars(focused.raw[yearIndex])}, ${placeText} of these five.`
      : `By ${years[yearIndex]}, ${focus} was at ${focused.indexed[yearIndex].toFixed(0)} against 100 in 2005, ${placeText} of these five.`;

  const track = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const year =
      first +
      ((((event.clientX - box.left) / box.width) * W - PAD.left) /
        (W - PAD.left - PAD.right)) *
        (last - first);
    let nearest = 0;
    years.forEach((candidate, i) => {
      if (Math.abs(candidate - year) < Math.abs(years[nearest] - year)) nearest = i;
    });
    setYearIndex(nearest);
  };

  return (
    <div className="demo">
      <div className="flex flex-wrap gap-x-12 gap-y-6">
        <Choices
          legend="Show"
          options={[
            ["raw", "Dollars"],
            ["indexed", "Change since 2005"],
          ]}
          value={view}
          onChange={setView}
        />
        <Choices
          legend="Follow"
          options={NAMES.map((name) => [name, name] as const)}
          value={focus}
          onChange={setFocus}
        />
      </div>

      <p className="mt-6 min-h-[3.2em] max-w-prose text-lead">{sentence}</p>
      <Announcement>{sentence}</Announcement>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="chart mt-4 w-full touch-pan-y"
        role="img"
        aria-label={`Line chart of median household income in five states, 2005 to 2024, in ${view === "raw" ? "dollars" : "percent of the 2005 value"}. The same values are in the table below.`}
        onPointerMove={track}
        onPointerDown={track}
      >
        {scale.ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={y(tick)}
              y2={y(tick)}
              className="chart-grid"
            />
            <text x={PAD.left - 10} y={y(tick) + 5} textAnchor="end">
              {view === "raw" ? `$${tick / 1000}k` : tick}
            </text>
          </g>
        ))}
        {[2005, 2010, 2015, 2024].map((year) => (
          <text key={year} x={x(year)} y={H - 6} textAnchor="middle">
            {year}
          </text>
        ))}
        <line
          x1={x(years[yearIndex])}
          x2={x(years[yearIndex])}
          y1={PAD.top}
          y2={H - PAD.bottom}
          className="chart-cursor"
        />
        {series.map((s, i) => (
          <g
            key={s.name}
            data-focus={s.name === focus || undefined}
            className="chart-series"
          >
            <path d={line(s[view])} />
            <text x={x(last) + 10} y={labels[i] + 5}>
              {s.name}
            </text>
          </g>
        ))}
        <circle
          cx={x(years[yearIndex])}
          cy={y(focused[view][yearIndex])}
          r="6"
          className="chart-dot"
        />
      </svg>

      <div className="mt-4 max-w-[24rem]">
        <Slider
          label="Year"
          text={String(years[yearIndex])}
          value={yearIndex}
          max={years.length - 1}
          onChange={setYearIndex}
        />
      </div>

      <details className="mt-4">
        <summary className="disclosure">Show the numbers</summary>
        {/* Focusable so that it can be scrolled with the keyboard. */}
        {/* eslint-disable jsx-a11y/no-noninteractive-tabindex */}
        <div
          className="mt-3 overflow-x-auto"
          tabIndex={0}
          role="region"
          aria-label="Data table"
        >
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Year</th>
                {NAMES.map((name) => (
                  <th key={name} scope="col">
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {years.map((year, i) => (
                <tr key={year}>
                  <th scope="row">{year}</th>
                  {series.map((s) => (
                    <td key={s.name}>{format(s[view][i])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* eslint-enable jsx-a11y/no-noninteractive-tabindex */}
      </details>
      <p className="mt-4 text-small text-soft">
        U.S. Census Bureau, American Community Survey 1-year estimates, via statestats.us.
        Not adjusted for inflation. No standard estimate was published for 2020.
      </p>
    </div>
  );
}
