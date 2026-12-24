import type { Point } from "./route";

/** A lane signals can travel along, in the direction its points are listed. */
export interface Track {
  lane: readonly Point[];
  /** The custom property that holds this signal's color. */
  color: string;
}

interface Measured extends Track {
  /** Distance from the start to each point. */
  reached: number[];
  length: number;
}

interface Signal {
  track: Measured;
  head: number;
}

const SPEED = 250; // px per second
const TAIL = 130;
const PIECES = 9;
const MARGIN = 9;
const MAX_PIXELS = 8_000_000; // Per canvas. Very tall sections draw a little less sharply.
const GOLDEN = 0.618034;
const MIN_FRAME = 13; // ms. Holds fast displays to about 60 frames a second.

const between = (a: Point, b: Point, t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
];

function measure(track: Track): Measured {
  const reached = [0];
  for (let i = 1; i < track.lane.length; i++) {
    const [x, y] = track.lane[i - 1];
    reached.push(reached[i - 1] + Math.hypot(track.lane[i][0] - x, track.lane[i][1] - y));
  }
  return { ...track, reached, length: reached[reached.length - 1] };
}

/** The stretch of a lane between two distances from its start. */
function stretch({ lane, reached }: Measured, from: number, to: number): Point[] {
  const points: Point[] = [];
  const at = (distance: number, i: number) =>
    between(
      lane[i - 1],
      lane[i],
      (distance - reached[i - 1]) / (reached[i] - reached[i - 1] || 1),
    );
  for (let i = 1; i < lane.length; i++) {
    if (reached[i] < from) continue;
    if (!points.length) points.push(at(from, i));
    if (reached[i] >= to) {
      points.push(at(to, i));
      break;
    }
    points.push(lane[i]);
  }
  return points;
}

/**
 * Draws short pulses that travel along the lanes, one after another in a fixed order. Only the
 * pixels under a pulse are ever cleared or drawn. Returns a function that stops everything.
 */
export function runSignals(
  canvas: HTMLCanvasElement,
  tracks: readonly Track[],
  every: number,
): () => void {
  const context = canvas.getContext("2d");
  const usable = tracks.map(measure).filter(({ length }) => length > 60);
  if (!context || !usable.length) return () => {};

  let signals: Signal[] = [];
  let dirty: [x: number, y: number, width: number, height: number][] = [];
  let sent = 0;
  let wait = 500;
  let last = 0;
  let frame = 0;
  let onScreen = false;
  let colors: Record<string, string> = {};

  const allocate = () => {
    const area = Math.max(canvas.clientWidth * canvas.clientHeight, 1);
    const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MAX_PIXELS / area));
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.lineCap = "round";
    context.lineJoin = "round";
  };

  const draw = ({ track, head }: Signal) => {
    const from = Math.max(0, head - TAIL);
    const to = Math.min(track.length, head);
    if (to - from < 1) return;
    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;
    context.strokeStyle = colors[track.color];
    for (let piece = 0; piece < PIECES; piece++) {
      const a = head - TAIL + (TAIL * piece) / PIECES;
      const b = a + TAIL / PIECES;
      if (b <= from || a >= to) continue;
      const points = stretch(track, Math.max(a, from), Math.min(b, to));
      if (points.length < 2) continue;
      context.beginPath();
      for (const [x, y] of points) {
        context.lineTo(x, y);
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x);
        bottom = Math.max(bottom, y);
      }
      const strength = ((piece + 1) / PIECES) ** 2;
      context.globalAlpha = strength * 0.16;
      context.lineWidth = 6;
      context.stroke();
      context.globalAlpha = strength;
      context.lineWidth = 1.7;
      context.stroke();
    }
    dirty.push([
      left - MARGIN,
      top - MARGIN,
      right - left + 2 * MARGIN,
      bottom - top + 2 * MARGIN,
    ]);
  };

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    if (now - last < MIN_FRAME) return;
    const elapsed = Math.min(now - last, 50); // A pause doesn't make the signals jump.
    last = now;

    wait -= elapsed;
    if (wait <= 0) {
      wait = every;
      // Golden-ratio steps reach every lane, spread out, in the same order each time.
      const track = usable[Math.floor(((sent * GOLDEN) % 1) * usable.length)];
      sent += 1;
      signals.push({ track, head: 0 });
      // Read again each time, in case the theme has changed.
      const style = getComputedStyle(canvas);
      colors = Object.fromEntries(
        signals.map(({ track: { color } }) => [
          color,
          style.getPropertyValue(color).trim(),
        ]),
      );
    }

    for (const box of dirty) context.clearRect(...box);
    dirty = [];
    for (const signal of signals) signal.head += (SPEED * elapsed) / 1000;
    signals = signals.filter(({ head, track }) => head - TAIL < track.length);
    signals.forEach(draw);
  };

  const update = () => {
    cancelAnimationFrame(frame);
    if (onScreen && !document.hidden) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  };

  // Off screen there is no loop, and the canvas gives its memory back.
  const observer = new IntersectionObserver((entries) => {
    const { isIntersecting } = entries[entries.length - 1];
    if (isIntersecting === onScreen) return;
    onScreen = isIntersecting;
    if (onScreen) allocate();
    else {
      canvas.width = 0;
      canvas.height = 0;
      signals = [];
      dirty = [];
    }
    update();
  });
  observer.observe(canvas);
  document.addEventListener("visibilitychange", update);

  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    document.removeEventListener("visibilitychange", update);
    canvas.width = 0;
    canvas.height = 0;
  };
}
