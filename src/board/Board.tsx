import { useEffect, useRef, useState } from "react";

import { useReducedMotion } from "@/app/media-query";

import { toPath, type Point } from "./route";
import { runSignals, type Track } from "./signals";

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

/** What a plan knows about its section: the size, and where the marked elements stand. */
export interface Surface {
  width: number;
  height: number;
  /** The page's content column. */
  column: Box;
  /** The element with this `data-anchor`, if it is there and visible. */
  at: (anchor: string) => Box | undefined;
}

export interface Route {
  lanes: readonly (readonly Point[])[];
  /** Bare copper is gold; everything else lies under the board's finish. */
  tone?: "trace" | "gold" | "accent";
  /** Ends that finish in a plated hole. */
  pads?: readonly ("start" | "end")[];
  /** Whether signals travel along it, and which way. */
  signals?: "forward" | "back";
}

export type Plan = (surface: Surface) => readonly Route[];

interface BoardProps {
  plan: Plan;
  /** Where the light rests, as fractions of the section. It leans toward a mouse. */
  light?: readonly [x: number, y: number];
  /** Milliseconds between two signals. Without it the board is still. */
  every?: number;
  /** Draw the gold routes in, once, when the board first appears. */
  drawIn?: boolean;
}

const tones = ["trace", "accent", "gold"] as const;

function survey(board: HTMLElement): Surface {
  const host = board.getBoundingClientRect();
  const box = (element: Element): Box => {
    const rect = element.getBoundingClientRect();
    return {
      left: rect.left - host.left,
      top: rect.top - host.top,
      right: rect.right - host.left,
      bottom: rect.bottom - host.top,
      width: rect.width,
      height: rect.height,
    };
  };
  const root = board.parentElement ?? board;
  const column = root.querySelector("[data-anchor=column]") ?? board;
  return {
    width: host.width,
    height: host.height,
    column: box(column),
    at: (anchor) => {
      const element = root.querySelector(`[data-anchor="${anchor}"]`);
      return element?.getClientRects().length ? box(element) : undefined;
    },
  };
}

const FRAME = 15; // ms. The light is soft enough that more than 60 steps a second don't show.
const SETTLE = 230; // ms. How long the light takes to cover most of the way.

/** Leans the light toward the pointer. The lamp and what it shows only ever move by transform. */
function followPointer(board: HTMLElement, rest: readonly [number, number]) {
  const host = board.parentElement;
  const lamp = board.querySelector<HTMLElement>(".board-lamp");
  const sheen = board.querySelector<SVGElement>(".board-sheen");
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (!host || !lamp || !sheen || !fine) return () => {};
  let [x, y] = rest;
  let target = rest;
  let frame = 0;
  let last = 0;

  const move = () => {
    const left = x * board.clientWidth - lamp.offsetWidth / 2;
    const top = y * board.clientHeight - lamp.offsetHeight / 2;
    lamp.style.transform = `translate(${left}px, ${top}px)`;
    sheen.style.transform = `translate(${-left}px, ${-top}px)`;
  };
  // At rest the stylesheet places the light, which also holds when the section changes size.
  const release = () => {
    lamp.style.transform = "";
    sheen.style.transform = "";
  };
  const step = (now: number) => {
    frame = requestAnimationFrame(step);
    const elapsed = now - last;
    if (elapsed < FRAME) return;
    last = now;
    const part = 1 - Math.exp(-Math.min(elapsed, 50) / SETTLE);
    x += (target[0] - x) * part;
    y += (target[1] - y) * part;
    if (Math.abs(target[0] - x) + Math.abs(target[1] - y) > 0.002) return move();
    cancelAnimationFrame(frame);
    frame = 0;
    if (target === rest) release();
  };
  const aim = (next: readonly [number, number]) => {
    target = next;
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  };
  const onMove = (event: PointerEvent) => {
    const box = board.getBoundingClientRect();
    aim([(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height]);
  };
  const onLeave = () => aim(rest);
  host.addEventListener("pointermove", onMove, { passive: true });
  host.addEventListener("pointerleave", onLeave);
  return () => {
    cancelAnimationFrame(frame);
    release();
    host.removeEventListener("pointermove", onMove);
    host.removeEventListener("pointerleave", onLeave);
  };
}

/**
 * The surface a section stands on. Put it first inside a `.on-board` element: it measures the
 * elements marked with `data-anchor` around it and routes traces between them. Decoration
 * only: it is hidden from assistive technology, takes no clicks and never affects layout.
 */
export function Board({ plan, light = [0.5, 0.4], every, drawIn }: BoardProps) {
  const board = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [routes, setRoutes] = useState<readonly Route[]>([]);
  const [lightX, lightY] = light;
  const still = useReducedMotion();

  useEffect(() => {
    const element = board.current;
    if (!element?.parentElement) return;
    let drawn = "";
    let frame = 0;
    let current = true;
    const route = () => {
      frame = 0;
      const next = plan(survey(element));
      const print = JSON.stringify(next);
      if (print === drawn) return;
      drawn = print;
      setRoutes(next);
    };
    const schedule = () => {
      if (current) frame ||= requestAnimationFrame(route);
    };
    schedule();
    const observer = new ResizeObserver(schedule);
    observer.observe(element.parentElement);
    void document.fonts.ready.then(schedule);
    return () => {
      current = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [plan]);

  useEffect(() => {
    if (board.current && !still) return followPointer(board.current, [lightX, lightY]);
  }, [lightX, lightY, still]);

  useEffect(() => {
    if (!every || !canvas.current || still) return;
    const tracks = routes.flatMap(({ lanes, signals, tone }): Track[] =>
      signals
        ? lanes.map((lane) => ({
            lane: signals === "back" ? [...lane].reverse() : lane,
            color: tone === "accent" ? "--accent" : "--signal",
          }))
        : [],
    );
    return runSignals(canvas.current, tracks, every);
  }, [routes, every, still]);

  const paths = tones.map((tone) => ({
    tone,
    d: toPath(
      routes.filter((r) => (r.tone ?? "trace") === tone).flatMap(({ lanes }) => lanes),
    ),
  }));
  const pads = routes.flatMap(({ lanes, pads: ends = [] }) =>
    ends.flatMap((end) => {
      const tips = lanes.map((lane) => lane[end === "start" ? 0 : lane.length - 1]);
      // No wider than the lanes are apart, so that neighbors don't run together.
      const gap =
        tips.length > 1
          ? Math.hypot(tips[1][0] - tips[0][0], tips[1][1] - tips[0][1])
          : Infinity;
      return tips.map(([x, y]) => ({ x, y, r: Math.min(3.25, gap / 2 - 1.1) }));
    }),
  );

  return (
    <div
      ref={board}
      className="board"
      aria-hidden="true"
      data-ready={routes.length > 0 || undefined}
      data-draw={drawIn || undefined}
      style={{ "--light-x": lightX, "--light-y": lightY } as React.CSSProperties}
    >
      <svg className="board-traces">
        {paths.map(({ tone, d }) =>
          d ? (
            <g key={tone} className={`tone-${tone}`}>
              <path className="trace-shade" d={d} />
              <path className="trace-body" d={d} />
              <path className="trace-edge" d={d} />
            </g>
          ) : null,
        )}
        {pads.map(({ x, y, r }) => (
          <circle key={`${x} ${y}`} className="pad" cx={x} cy={y} r={r} />
        ))}
      </svg>
      <div className="board-light">
        <div className="board-lamp">
          <svg className="board-sheen">
            {paths.map(({ tone, d }) =>
              d ? <path key={tone} className={`sheen-${tone}`} d={d} /> : null,
            )}
          </svg>
        </div>
      </div>
      {every && <canvas ref={canvas} className="board-signals" />}
    </div>
  );
}
