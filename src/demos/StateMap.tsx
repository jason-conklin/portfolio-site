import {
  memo,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";

import { ExternalLink } from "@/components/ExternalLink";
import {
  DEFAULT_METRIC,
  formatValue,
  incomeData,
  loadMetric,
  metricById,
  type Dataset,
  type Metric,
  type MetricId,
} from "@/content/statestats";
import states from "@/content/statestats/states.json";
import { rampGradient, viewYear, type YearView } from "@/demos/choropleth";
import { Announcement, Slider } from "@/demos/controls";
import { graticule } from "@/demos/graticule";
import { MetricMenu } from "@/demos/MetricMenu";

const ids = states.map((state) => state.id);
const home = ids.indexOf("34"); // New Jersey: where Tab enters the map.

// Hard to hit exactly, so the water beside them counts too. The smallest come last, on top.
const small = ["24", "33", "50", "25", "34", "15", "09", "10", "44"].map((id) =>
  ids.indexOf(id),
);

const cssId = (id: string) => id.replace(/:/g, "");
const latest = (years: readonly number[]) => years[years.length - 1];

function describe(index: number, metric: Metric, view: YearView) {
  const value = view.values[index];
  return value === null
    ? `${states[index].name}: data unavailable`
    : `${states[index].name}: ${formatValue(value, metric.unit)}, rank ${view.ranks[index]} of ${view.count}`;
}

interface ShapesProps {
  metric: Metric;
  view: YearView;
  /** The one state that Tab reaches. Arrow keys go from there. */
  stop: number;
  pinned: number | null;
  hatch: string;
}

/** The fifty states. Hovering doesn't render them again; only new values do. */
const Shapes = memo(function Shapes({ metric, view, stop, pinned, hatch }: ShapesProps) {
  return (
    <>
      {small.map((index) => (
        <path
          key={index}
          d={states[index].d}
          data-state={index}
          className="state-reach"
        />
      ))}
      {states.map((state, index) => (
        <path
          key={state.id}
          d={state.d}
          data-state={index}
          className="state"
          role="button"
          tabIndex={index === stop ? 0 : -1}
          aria-pressed={index === pinned}
          aria-label={describe(index, metric, view)}
          style={{ fill: view.fills[index] ?? `url(#${hatch})` }}
        />
      ))}
    </>
  );
});

const stateOf = (target: EventTarget) => {
  const index = (target as Element).getAttribute?.("data-state");
  return index ? Number(index) : null;
};

/** A finger covers Rhode Island several times over, so a tap that lands close is enough. */
function tapped(event: MouseEvent<SVGSVGElement>) {
  const hit = stateOf(event.target);
  if ((event.nativeEvent as globalThis.PointerEvent).pointerType !== "touch") return hit;
  let best = hit;
  let reach = 11;
  for (const index of small) {
    const box = event.currentTarget
      .querySelector(`.state[data-state="${index}"]`)
      ?.getBoundingClientRect();
    if (!box || Math.max(box.width, box.height) > 14) continue;
    const distance = Math.hypot(
      event.clientX - (box.left + box.width / 2),
      event.clientY - (box.top + box.height / 2),
    );
    if (distance < reach) [best, reach] = [index, distance];
  }
  return best;
}

const arrows: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/** The closest state in a direction. What lies off to the side counts as further away. */
function neighbor(from: number, [dx, dy]: readonly [number, number]) {
  const [x, y] = states[from].at;
  let best = from;
  let shortest = Infinity;
  states.forEach(({ at }, index) => {
    const along = (at[0] - x) * dx + (at[1] - y) * dy;
    const across = Math.abs((at[0] - x) * dy) + Math.abs((at[1] - y) * dx);
    if (index === from || along <= 0 || across > along * 2) return;
    const distance = along + across * 2;
    if (distance < shortest) [best, shortest] = [index, distance];
  });
  return best;
}

export default function StateMap() {
  const id = cssId(useId());
  const root = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const map = useRef<SVGSVGElement>(null);
  const tip = useRef<HTMLDivElement>(null);

  const [wanted, setWanted] = useState<MetricId>(DEFAULT_METRIC);
  const [failed, setFailed] = useState(false);
  // The metric, its numbers and the year change together, so no label can outlive its data.
  const [shown, setShown] = useState<{ id: MetricId; data: Dataset; year: number }>({
    id: DEFAULT_METRIC,
    data: incomeData,
    year: latest(incomeData.years),
  });
  const newest = useRef(wanted);

  const choose = (next: MetricId) => {
    newest.current = next;
    setWanted(next);
    setFailed(false);
    loadMetric(next).then(
      (data) => {
        // Someone may have chosen another metric in the meantime.
        if (newest.current !== next) return;
        setShown(({ year }) => ({
          id: next,
          data,
          year: data.years.includes(year) ? year : latest(data.years),
        }));
      },
      () => newest.current === next && setFailed(true),
    );
  };

  const { data, year } = shown;
  const metric = metricById(shown.id);
  const view = useMemo(() => viewYear(shown.id, data, year, ids), [shown.id, data, year]);
  const loading = wanted !== shown.id && !failed;

  const [hovered, setHovered] = useState<number | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  const [pinned, setPinned] = useState<number | null>(null);
  const [stop, setStop] = useState(home);
  const active = hovered ?? focused ?? pinned;

  const pointer = useRef({ x: 0, y: 0 });
  const nextFrame = useRef(0);
  const leaving = useRef<ReturnType<typeof setTimeout>>();

  /** Puts the tooltip beside the pointer, or over a state chosen by key or tap. */
  const place = useCallback(() => {
    const box = tip.current;
    const around = frame.current;
    if (!box || !around || active === null) return;
    const origin = around.getBoundingClientRect();
    const board = around.closest(".bay")?.getBoundingClientRect() ?? origin;
    const width = box.offsetWidth;
    const height = box.offsetHeight;
    // Inside the board, and inside the part of it that is on screen, under the header.
    const left = Math.max(board.left, 0) + 8;
    const right = Math.min(board.right, document.documentElement.clientWidth) - 8 - width;
    const top = Math.max(board.top, 64) + 8;
    const bottom = Math.min(board.bottom, window.innerHeight) - 8 - height;

    let x: number;
    let y: number;
    if (hovered !== null) {
      x = pointer.current.x + 18;
      y = pointer.current.y + 20;
      if (x > right) x = pointer.current.x - 18 - width;
      if (y > bottom) y = pointer.current.y - 16 - height;
    } else {
      const state = map.current
        ?.querySelector(`.state[data-state="${active}"]`)
        ?.getBoundingClientRect();
      if (!state) return;
      const scale = origin.width / 975;
      x = origin.left + states[active].at[0] * scale - width / 2;
      // On a phone it stays off the map, or it would cover the states to tap next.
      const compact = origin.width < 560;
      const above = compact ? Math.min(state.top, origin.top + 14) : state.top;
      y = above - 10 - height;
      if (y < top) y = 10 + (compact ? origin.bottom - 24 : state.bottom);
    }
    x = Math.max(left, Math.min(x, right));
    y = Math.max(top, Math.min(y, bottom));
    box.style.transform = `translate(${Math.round(x - origin.left)}px, ${Math.round(y - origin.top)}px)`;
  }, [active, hovered]);

  useLayoutEffect(place, [place, view]);

  useEffect(() => {
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [place]);

  useEffect(
    () => () => {
      clearTimeout(leaving.current);
      cancelAnimationFrame(nextFrame.current);
    },
    [],
  );

  // A pinned state stays while its year or metric changes, and goes with a tap elsewhere.
  useEffect(() => {
    if (pinned === null) return;
    const outside = (event: globalThis.PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setPinned(null);
    };
    const escape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) setPinned(null);
    };
    // On release: a finger that starts scrolling never gets there.
    document.addEventListener("pointerup", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerup", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [pinned]);

  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    if (event.pointerType === "touch") return;
    pointer.current = { x: event.clientX, y: event.clientY };
    const next = stateOf(event.target);
    if (next !== null) {
      clearTimeout(leaving.current);
      leaving.current = undefined;
      if (next !== hovered) setHovered(next);
    } else if (hovered !== null && !leaving.current) {
      // Borders and bays are only a few pixels wide. Crossing one shouldn't flicker.
      leaving.current = setTimeout(() => {
        leaving.current = undefined;
        setHovered(null);
      }, 90);
    }
    cancelAnimationFrame(nextFrame.current);
    nextFrame.current = requestAnimationFrame(place);
  };

  const onPointerLeave = () => {
    clearTimeout(leaving.current);
    leaving.current = undefined;
    setHovered(null);
  };

  const onClick = (event: MouseEvent<SVGSVGElement>) => {
    const next = tapped(event);
    setPinned(next === pinned ? null : next);
    if (next !== null) setStop(next);
  };

  const onKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    const from = stateOf(event.target);
    if (from === null) return;
    let next: number | null = null;
    if (event.key in arrows) next = neighbor(from, arrows[event.key]);
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = states.length - 1;
    else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setPinned(from === pinned ? null : from);
    } else if (event.key === "Escape") setFocused(null);
    else if (
      /^[a-z]$/i.test(event.key) &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      // A letter goes to the next state that starts with it.
      const letter = event.key.toUpperCase();
      const after = [...states.keys()].map((step) => (from + 1 + step) % states.length);
      next = after.find((index) => states[index].name.startsWith(letter)) ?? null;
    }
    if (next === null) return;
    event.preventDefault();
    setStop(next);
    map.current
      ?.querySelector<SVGPathElement>(`.state[data-state="${next}"]`)
      ?.focus({ preventScroll: true });
  };

  const missing = states.filter((_, index) => view.values[index] === null);
  const [low, high] = view.domain ?? [null, null];
  const range =
    low === null || high === null
      ? ""
      : `, from ${formatValue(low, metric.unit)} to ${formatValue(high, metric.unit)}`;
  const outlined = [...new Set([pinned, active])].filter((index) => index !== null);

  return (
    <div ref={root} className="contents">
      <div ref={frame} className="states-frame">
        <svg
          ref={map}
          viewBox="0 0 975 610"
          className="states-map"
          data-anchor="window"
          data-loading={loading || undefined}
          role="group"
          aria-label={`Map of the United States: ${metric.name}, ${year}`}
          aria-describedby={`${id}-keys`}
          aria-busy={loading}
          onPointerMove={onPointerMove}
          onPointerLeave={onPointerLeave}
          onClick={onClick}
          onKeyDown={onKeyDown}
          onFocus={(event) => {
            // A click focuses too, but there the pointer already says which state is meant.
            if (event.target.matches(":focus-visible")) setFocused(stateOf(event.target));
          }}
          onBlur={() => setFocused(null)}
        >
          <defs>
            <radialGradient
              id={`${id}-fade`}
              gradientUnits="userSpaceOnUse"
              cx="500"
              cy="290"
              r="600"
            >
              <stop offset="0.7" stopColor="#fff" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
            <mask
              id={`${id}-mask`}
              maskUnits="userSpaceOnUse"
              x="-120"
              y="-320"
              width="1240"
              height="1220"
            >
              <circle cx="500" cy="290" r="610" fill={`url(#${id}-fade)`} />
            </mask>
            <pattern
              id={`${id}-hatch`}
              className="no-data"
              width="7"
              height="7"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect width="7" height="7" />
              <path d="M0 0V7" />
            </pattern>
          </defs>
          <path d={graticule} className="graticule" mask={`url(#${id}-mask)`} />
          <Shapes
            metric={metric}
            view={view}
            stop={stop}
            pinned={pinned}
            hatch={`${id}-hatch`}
          />
          {outlined.map((index) => (
            <g
              key={index}
              className="state-outline"
              data-active={index === active || undefined}
            >
              <path d={states[index].d} />
              <path d={states[index].d} />
            </g>
          ))}
        </svg>
        <p id={`${id}-keys`} className="sr-only">
          Arrow keys move between states, a letter jumps to a name, Enter keeps a state
          open.
        </p>
        <p className="states-hint" aria-hidden="true">
          <span className="hint-hover">Hover over a state to explore</span>
          <span className="hint-tap">Tap a state to explore</span>
        </p>
        {/* Screen readers get the same from each state's own name. */}
        {active !== null && (
          // For fingers only (see demos.css). Keys have Escape.
          // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
          <div
            ref={tip}
            className="state-tip"
            aria-hidden="true"
            onClick={() => setPinned(null)}
          >
            <p className="state-tip-name">{states[active].name}</p>
            <p className="state-tip-metric">{metric.name}</p>
            <p
              className="state-tip-value"
              data-missing={view.values[active] === null || undefined}
            >
              {view.values[active] === null
                ? "Data unavailable"
                : formatValue(view.values[active], metric.unit)}
            </p>
            <p className="state-tip-rank">
              <span>
                {view.ranks[active] === null
                  ? "Not ranked"
                  : `Rank ${view.ranks[active]} / ${view.count}`}
              </span>
              <span>{year}</span>
            </p>
          </div>
        )}
      </div>

      <div className="states-controls">
        <div>
          <MetricMenu value={wanted} onChange={choose} />
          {failed ? (
            <p className="states-source" role="alert">
              {metricById(wanted).name} didn&rsquo;t load, so the map still shows{" "}
              {metric.name}.{" "}
              <button type="button" className="link" onClick={() => choose(wanted)}>
                Try again
              </button>
            </p>
          ) : (
            <p className="states-source">
              <ExternalLink href={metric.source.url} className="link">
                {metric.source.name}
              </ExternalLink>
              , <span className="whitespace-nowrap">{metric.detail}</span>, via
              statestats.us.
              {metric.note && ` ${metric.note}`}
              {metric.yearNotes?.[year] && ` ${metric.yearNotes[year]}`}
            </p>
          )}
        </div>
        <div>
          <Slider
            label="Year"
            text={String(year)}
            value={data.years.indexOf(year)}
            max={data.years.length - 1}
            onChange={(index) => setShown({ ...shown, year: data.years[index] })}
          />
          <div className="ramp" style={{ background: rampGradient }} />
          {view.ticks ? (
            <div className="ramp-ends ramp-ticks">
              {view.ticks.map(({ value, at }) => (
                <span
                  key={value}
                  style={{ left: `${at * 100}%` }}
                  data-end={at === 1 || undefined}
                >
                  {value.toLocaleString("en-US")}
                </span>
              ))}
            </div>
          ) : (
            low !== null &&
            high !== null && (
              <div className="ramp-ends">
                <span>{formatValue(low, metric.unit)}</span>
                <span>{formatValue(high, metric.unit)}</span>
              </div>
            )
          )}
          {(view.trimmed || missing.length > 0) && (
            <p className="ramp-note">
              {view.trimmed && "Color scale trimmed for outliers."}
              {missing.length > 0 && (
                <>
                  <span className="ramp-missing" aria-hidden="true" />
                  No data: {missing.map((state) => state.name).join(", ")}
                </>
              )}
            </p>
          )}
        </div>
      </div>
      <Announcement>
        {`${metric.name}, ${year}${range}.${pinned === null ? "" : ` ${describe(pinned, metric, view)}.`}`}
      </Announcement>
    </div>
  );
}
