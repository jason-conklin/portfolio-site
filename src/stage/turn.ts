import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";

/*
 * The stack turns like a wheel with three places. Its position is one number: at 1, the
 * second window is in front. Every moving part takes its look from how far its window is
 * behind that position, so a turn can start anywhere, stop anywhere and run either way.
 */

export const PLACES = 3;
export const TURN_MS = 1200;

/** The parts of a window that move. Elements name theirs in `data-part`. */
type Part = "card" | "shadow" | "fold" | "sheet" | "shade" | "phone";
type Look = { transform?: string; opacity?: number; zIndex?: number };

// In front, second and at the back.
const RISE = [0, -1.75, -3.4]; // rem
const SCALE = [1, 0.95, 0.9];
const SHADE = [0, 0.35, 0.6];

const FOLDED = 0.76; // The part of the way by which the window is rolled up into its bar.
const TOP = 0.8; // Here the bar clears the other windows, and can pass behind them.
const TOP_RISE = -4.7; // rem

const mix = (from: number, to: number, part: number) => from + (to - from) * part;
const between = (stops: readonly number[], at: number) => {
  const i = Math.min(Math.floor(at), stops.length - 2);
  return mix(stops[i], stops[i + 1], at - i);
};
const ease = (from: number, to: number, at: number) => {
  const part = Math.min(1, Math.max(0, (at - from) / (to - from)));
  return part * part * (3 - 2 * part);
};
const wrap = (value: number) => ((value % PLACES) + PLACES) % PLACES;

/**
 * How a window looks `behind` places from the front. Between the last place and the front (2
 * to 3) it travels: its screen rolls up into its bar, and the bar goes over the top.
 */
export function pose(behind: number): Record<Part, Look> {
  const travels = behind > 2;
  const way = travels ? 3 - behind : 0;
  const rise = travels
    ? way < TOP
      ? TOP_RISE * ease(0, TOP, way)
      : mix(TOP_RISE, RISE[2], ease(TOP, 1, way))
    : between(RISE, behind);
  const scale = travels ? mix(SCALE[0], SCALE[2], way) : between(SCALE, behind);
  const shade = travels ? SHADE[2] * ease(0.35, 1, way) : between(SHADE, behind);
  const fold = travels ? ease(0, FOLDED, way) : Math.max(0, behind - 1);
  const layer = travels ? (way < TOP ? 4 : 0) : Math.floor(3 - behind);

  return {
    card: { transform: `translateY(${rise}rem) scale(${scale})`, zIndex: layer },
    shadow: { opacity: 1 - fold },
    // The fold is a frame that moves up, and the sheet inside it moves back down by the same.
    fold: { transform: `translateY(calc((var(--bar) - 100%) * ${fold}))` },
    sheet: { transform: `translateY(calc((100% - var(--bar)) * ${fold}))` },
    shade: { opacity: shade },
    phone: travels
      ? {
          transform: `translateY(${-100 * way}%)`,
          opacity: 1 - ease(0.85, 0.93, way),
          zIndex: 3,
        }
      : {
          transform: "translateY(0%)",
          opacity: behind > 1 ? 0 : 1,
          zIndex: layer,
        },
  };
}

const STEP = 1 / 24;

/** The positions a turn passes through, on a fixed grid between its two ends. */
function stops(from: number, to: number) {
  const list = [from];
  const way = Math.sign(to - from);
  let next = way > 0 ? Math.floor(from / STEP) + 1 : Math.ceil(from / STEP) - 1;
  for (; (to - next * STEP) * way > STEP / 100; next += way) list.push(next * STEP);
  return [...list, to];
}

interface Turn {
  from: number;
  to: number;
  animations: Animation[];
}

const position = ({ from, to, animations }: Turn) =>
  mix(from, to, animations[0]?.effect?.getComputedTiming().progress ?? 1);

function start(root: HTMLElement, from: number, to: number, midway: boolean): Turn {
  const way = stops(from, to);
  const timing: KeyframeAnimationOptions = {
    duration: Math.max(0.45, Math.abs(to - from) ** 0.6) * TURN_MS,
    // A turn that takes over from another one is already moving.
    easing: midway ? "cubic-bezier(0.2, 0.4, 0.2, 1)" : "cubic-bezier(0.5, 0, 0.28, 1)",
  };
  const animations = [...root.querySelectorAll<HTMLElement>("[data-part]")].flatMap(
    (element) => {
      const place = Number(element.closest<HTMLElement>("[data-place]")?.dataset.place);
      const looks = way.map((at) => ({
        offset: (at - from) / (to - from),
        ...pose(wrap(place - at))[element.dataset.part as Part],
      }));
      // Layers change on their own clock: together, they would take the movement off the
      // compositor.
      const moves = looks.map((look) => ({ ...look, zIndex: undefined }));
      const layers = looks.map(({ offset, zIndex }) => ({
        offset,
        zIndex,
        easing: "step-end",
      }));
      return [
        element.animate(moves.map(defined), timing),
        ...(looks[0].zIndex === undefined ? [] : [element.animate(layers, timing)]),
      ];
    },
  );
  return { from, to, animations };
}

const defined = (look: object) =>
  Object.fromEntries(Object.entries(look).filter(([, value]) => value !== undefined));

// There is no layout to wait for while a page is prerendered, and React says so.
const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Turns the stack to `active`, from wherever it is and by the shorter way. */
export function useTurn(
  root: RefObject<HTMLElement>,
  active: number,
  still: boolean,
): void {
  const rest = useRef(active);
  const turn = useRef<Turn>();

  // The parts already carry their final looks. The animation has to cover them before the
  // next paint.
  useBeforePaint(() => {
    const running = turn.current;
    const from = running ? position(running) : rest.current;
    const ahead = wrap(active - from);
    const to = from + (ahead > PLACES / 2 ? ahead - PLACES : ahead);
    running?.animations.forEach((animation) => animation.cancel());
    turn.current = undefined;
    rest.current = active;
    if (still || !root.current || Math.abs(to - from) < 0.001) return;

    const next = start(root.current, from, to, running !== undefined);
    turn.current = next;
    next.animations[0].onfinish = () => {
      if (turn.current === next) turn.current = undefined;
    };
  }, [root, active, still]);

  useEffect(
    () => () => turn.current?.animations.forEach((animation) => animation.cancel()),
    [],
  );
}
