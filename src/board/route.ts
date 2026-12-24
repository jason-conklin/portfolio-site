/**
 * Geometry for the board: turns a path of right-angled waypoints into parallel lanes, the way
 * a bus is routed on a circuit board. Lanes keep their spacing through every corner.
 */
export type Point = readonly [x: number, y: number];

export interface Corner {
  type: "cut" | "round" | "square";
  size: number;
}

interface BusOptions {
  lanes: number;
  /** Distance between two lanes. */
  pitch: number;
  /** One corner for the whole path, or one per inner waypoint. */
  corner?: Corner | readonly Corner[];
}

const ARC_STEPS = 7;
const DEFAULT_CORNER: Corner = { type: "cut", size: 24 };

/** `path` must run horizontally or vertically between neighboring points. */
export function bus(path: readonly Point[], options: BusOptions): Point[][] {
  // A repeated point has no direction, and shows up when two anchors happen to line up.
  const points = path.filter(
    ([x, y], i) => i === 0 || Math.hypot(x - path[i - 1][0], y - path[i - 1][1]) > 0.5,
  );
  if (points.length < 2) return [];
  const headings = points
    .slice(1)
    .map(
      ([x, y], i): Point => [
        Math.abs(x - points[i][0]) >= Math.abs(y - points[i][1])
          ? Math.sign(x - points[i][0])
          : 0,
        Math.abs(x - points[i][0]) >= Math.abs(y - points[i][1])
          ? 0
          : Math.sign(y - points[i][1]),
      ],
    );

  return Array.from({ length: options.lanes }, (_, lane) =>
    offset(points, headings, (lane - (options.lanes - 1) / 2) * options.pitch, options),
  );
}

function offset(
  points: readonly Point[],
  headings: readonly Point[],
  distance: number,
  { corner = DEFAULT_CORNER, lanes, pitch }: BusOptions,
): Point[] {
  const spread = ((lanes - 1) / 2) * pitch;
  const shifted = points.map(([x, y], i): Point => {
    const before = headings[Math.max(0, i - 1)];
    const after = headings[Math.min(headings.length - 1, i)];
    // The normal of a heading (x, y) is (-y, x). At a corner both normals apply.
    const straight = before[0] === after[0] && before[1] === after[1];
    const nx = straight ? -before[1] : -before[1] - after[1];
    const ny = straight ? before[0] : before[0] + after[0];
    return [x + nx * distance, y + ny * distance];
  });

  const result: Point[] = [shifted[0]];
  for (let i = 1; i < shifted.length - 1; i++) {
    const [x, y] = shifted[i];
    const before = headings[i - 1];
    const after = headings[i];
    const turn = before[0] * after[1] - before[1] * after[0];
    const { type, size } = isList(corner) ? (corner[i - 1] ?? DEFAULT_CORNER) : corner;
    if (type === "square" || turn === 0) {
      result.push([x, y]);
      continue;
    }

    const room =
      Math.min(
        distanceTo(points[i], points[i - 1]),
        distanceTo(points[i], points[i + 1]),
      ) /
        2 -
      spread * 0.6;
    const center = Math.max(0, Math.min(size, room));
    // What keeps the lanes parallel: outer lanes take a larger corner than inner ones.
    const growth = type === "cut" ? 2 - Math.SQRT2 : 1;
    const reach = Math.max(0, center - turn * distance * growth);
    const from: Point = [x - before[0] * reach, y - before[1] * reach];
    const to: Point = [x + after[0] * reach, y + after[1] * reach];
    result.push(from);
    if (type === "round" && reach > 0.5) {
      const origin: Point = [from[0] + after[0] * reach, from[1] + after[1] * reach];
      for (let step = 1; step < ARC_STEPS; step++) {
        const angle = (step / ARC_STEPS) * (Math.PI / 2);
        result.push([
          origin[0] -
            after[0] * reach * Math.cos(angle) +
            before[0] * reach * Math.sin(angle),
          origin[1] -
            after[1] * reach * Math.cos(angle) +
            before[1] * reach * Math.sin(angle),
        ]);
      }
    }
    result.push(to);
  }
  result.push(shifted[shifted.length - 1]);
  return result;
}

const isList = (corner: Corner | readonly Corner[]): corner is readonly Corner[] =>
  Array.isArray(corner);

const distanceTo = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

const round = (value: number) => Math.round(value * 10) / 10;

/** All lanes as one SVG path, so a whole board is a handful of elements. */
export const toPath = (lanes: readonly (readonly Point[])[]) =>
  lanes
    .map((lane) => `M${lane.map(([x, y]) => `${round(x)} ${round(y)}`).join("L")}`)
    .join("");
