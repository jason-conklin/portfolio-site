import type { Box, Plan, Route, Surface } from "./Board";
import { bus, type Corner, type Point } from "./route";

/*
 * The site is one backplane. A rail runs down the right margin from the hero to the footer,
 * each section picks it up where the last one let go, and everything a section shows is
 * plugged into it. These plans say how, per section.
 */

const cut = (size: number): Corner => ({ type: "cut", size });
const round = (size: number): Corner => ({ type: "round", size });
const square: Corner = { type: "square", size: 0 };

const isWide = ({ width }: Surface) => width >= 1024;

function rail(surface: Surface) {
  const margin = surface.width - surface.column.right;
  const wide = isWide(surface);
  return {
    x: surface.column.right + Math.min(margin / 2, 44),
    lanes: wide ? 5 : 2,
    pitch: wide ? 6 : 4,
  };
}

/** The rail, straight through. */
function railThrough(surface: Surface): Route {
  const { x, ...options } = rail(surface);
  return {
    lanes: bus(
      [
        [x, -10],
        [x, surface.height + 10],
      ],
      options,
    ),
    signals: "forward",
  };
}

/** Three lanes that tap the rail, each at a via of its own, and end behind `box`. */
function branch(surface: Surface, box: Box, y: number): Route {
  const { x, lanes, pitch } = rail(surface);
  const first = x - ((lanes - 1) / 2) * pitch;
  return {
    lanes: [0, 1, 2].map((i) => [
      [first + i * pitch, y + (i - 1) * pitch],
      [box.right - 8, y + (i - 1) * pitch],
    ]),
    signals: "forward",
    pads: ["start"],
  };
}

/**
 * The JC monogram as five lanes that never cross: the strokes of the letters are the bus.
 * Coordinates are those of the logo, which is 459 units wide and 395 high.
 */
function monogram(box: Box, lanes = 5) {
  const scale = box.height / 395;
  const pitch = (56 * scale) / (lanes - 0.4);
  const at = (x: number, y: number): Point => [box.left + x * scale, box.top + y * scale];
  const options = { lanes, pitch };
  const j: Point[] = [at(100, 30), at(186, 30), at(186, 365), at(29, 365), at(29, 235)];
  const c: Point[] = [at(459, 30), at(265, 30), at(265, 365), at(459, 365)];
  return {
    at,
    options,
    top: at(459, 30),
    bottom: at(459, 365),
    routes: [
      {
        tone: "gold",
        lanes: bus(j, { ...options, corner: [square, round(26 * scale), square] }),
      },
      { tone: "gold", lanes: bus(c, { ...options, corner: round(26 * scale) }) },
    ] satisfies Route[],
  };
}

/** The monogram is wired into the product window, and the window into the rail. */
export const heroPlan: Plan = (surface) => {
  const mark = surface.at("mark");
  const screen = surface.at("window");
  if (!mark || !screen) return [];
  const wide = isWide(surface);
  const { x: railX, ...railOptions } = rail(surface);
  const letters = monogram(mark, wide ? 5 : 4);
  const { options, top, bottom } = letters;
  const routes: Route[] = [];

  // One loop: out of the window, through the C, and back into the window.
  const loop: Point[] = wide
    ? [
        [screen.left + 8, screen.top + screen.height * 0.52],
        [screen.left - 40, screen.top + screen.height * 0.52],
        [screen.left - 40, top[1]],
        letters.at(265, 30),
        letters.at(265, 365),
        [screen.left + screen.width * 0.17, bottom[1]],
        [screen.left + screen.width * 0.17, screen.bottom - 8],
      ]
    : [
        [screen.right - screen.width * 0.16, screen.top + 8],
        [screen.right - screen.width * 0.16, top[1]],
        letters.at(265, 30),
        letters.at(265, 365),
        [screen.right - screen.width * 0.38, bottom[1]],
        [screen.right - screen.width * 0.38, screen.top + 8],
      ];
  const turn = round(26 * (mark.height / 395));
  const corner = wide
    ? [cut(26), cut(26), turn, turn, cut(26)]
    : [cut(14), turn, turn, cut(14)];
  routes.push({ lanes: bus(loop, { ...options, corner }), signals: "forward" });

  // The J is fed from the left edge of the board.
  const start = letters.at(100, 30);
  const margin = surface.column.left;
  routes.push({
    lanes: bus(
      wide && margin >= 60
        ? [
            [-10, start[1] - 120],
            [margin / 2, start[1] - 120],
            [margin / 2, start[1]],
            start,
          ]
        : [[-10, start[1]], start],
      { ...options, corner: cut(18) },
    ),
    signals: "forward",
  });

  if (wide) {
    const y = screen.top + screen.height * 0.36;
    routes.push(
      {
        lanes: bus(
          [
            [screen.right - 8, y],
            [railX, y],
            [railX, surface.height + 10],
          ],
          {
            ...railOptions,
            corner: cut(30),
          },
        ),
        signals: "forward",
      },
      {
        lanes: bus(
          [
            [screen.left + screen.width * 0.3, -10],
            [screen.left + screen.width * 0.3, screen.top * 0.52],
            [screen.left + screen.width * 0.66, screen.top * 0.52],
            [screen.left + screen.width * 0.66, screen.top + 8],
          ],
          { lanes: 6, pitch: 6, corner: cut(20) },
        ),
      },
      {
        lanes: bus(
          [
            [screen.left + screen.width * 0.47, screen.bottom - 8],
            [screen.left + screen.width * 0.47, surface.height - 70],
            [screen.left + screen.width * 0.72, surface.height - 70],
            [screen.left + screen.width * 0.72, surface.height - 24],
          ],
          { lanes: 4, pitch: 6, corner: cut(26) },
        ),
        pads: ["end"],
      },
    );
  } else {
    routes.push({
      lanes: bus(
        [
          [screen.right - 8, screen.bottom - 40],
          [railX, screen.bottom - 40],
          [railX, surface.height + 10],
        ],
        { ...railOptions, corner: cut(6) },
      ),
    });
  }
  return [...routes, ...letters.routes];
};

/** How far down a board its branch arrives. Text on the right is passed above. */
const arrival = (bay: Box, screen?: Box) =>
  screen && middleOf(screen) < middleOf(bay) - 60 ? 22 : bay.height * 0.42;

/** A row of the work: the rail, with a branch into the project's own board. */
export const rowPlan: Plan = (surface) => {
  const bay = surface.at("bay");
  if (!bay || !isWide(surface)) return [railThrough(surface)];
  const y = bay.top + arrival(bay, surface.at("window"));
  return [railThrough(surface), branch(surface, bay, y)];
};

export const railPlan: Plan = (surface) => [railThrough(surface)];

/** Beside a document: the rail feeds the frame it is shown in, a little below its bar. */
export const documentPlan: Plan = (surface) => {
  const frame = surface.at("window");
  if (!frame || !isWide(surface)) return railPlan(surface);
  return [railThrough(surface), branch(surface, frame, frame.top + 150)];
};

/** Inside a project's board: the branch arrives from the right and feeds its windows. */
export const bayPlan: Plan = (surface) => {
  const { width, height } = surface;
  const screen = surface.at("window");
  const text = surface.at("text");
  if (!screen || !text) return [];
  const whole: Box = { left: 0, top: 0, right: width, bottom: height, width, height };
  const y = arrival(whole, screen);
  const onLeft = middleOf(screen) < width / 2;
  const routes: Route[] = [];

  // Below the text rather than beside it. The board is narrower than the page, so its width
  // doesn't say which.
  if (screen.top >= text.bottom) return [];

  routes.push({
    lanes: bus(
      onLeft
        ? [
            [width + 10, y],
            [screen.left + screen.width * 0.62, y],
            [screen.left + screen.width * 0.62, screen.top + 12],
          ]
        : [
            [width + 10, y],
            [width - 24, y],
            [width - 24, y + 90],
            [screen.right - 30, y + 90],
          ],
      { lanes: 3, pitch: 6, corner: cut(12) },
    ),
    tone: "accent",
    signals: "forward",
  });
  if (!onLeft) {
    routes.push({
      lanes: bus(
        [
          [screen.left - 46, -10],
          [screen.left - 46, screen.top + 74],
          [screen.left + 12, screen.top + 74],
        ],
        { lanes: 4, pitch: 6, corner: cut(16) },
      ),
      signals: "forward",
    });
  }
  // A quiet bus leaves under the text, if there is room for it.
  if (height - text.bottom > 60) {
    const middle = text.left + text.width * (onLeft ? 0.6 : 0.4);
    const foot = Math.max(text.bottom + 40, height - 44);
    routes.push({
      lanes: bus(
        [
          [onLeft ? width + 10 : -10, foot],
          [middle, foot],
          [middle, height + 10],
        ],
        { lanes: 5, pitch: 6, corner: cut(20) },
      ),
    });
  }
  return routes;
};

const middleOf = ({ left, width }: Box) => left + width / 2;

/** The rail crosses over to become the spine of the timeline, then goes back. */
export const timelinePlan: Plan = (surface) => {
  const spine = surface.at("spine");
  const { x, ...options } = rail(surface);
  if (!spine || !isWide(surface)) return [railThrough(surface)];
  const middle = middleOf(spine);
  return [
    {
      lanes: bus(
        [
          [x, -10],
          [x, spine.top - 56],
          [middle, spine.top - 56],
          [middle, spine.bottom + 40],
          [x, spine.bottom + 40],
          [x, surface.height + 10],
        ],
        { ...options, corner: cut(26) },
      ),
      signals: "forward",
    },
  ];
};

/** The end of the line: the rail runs into the monogram and stops there. */
export const contactPlan: Plan = (surface) => {
  const mark = surface.at("mark");
  const { x, ...railOptions } = rail(surface);
  if (!mark) return [];
  const letters = monogram(mark, isWide(surface) ? 5 : 4);
  const { options, top, bottom } = letters;
  const turn = round(26 * (mark.height / 395));
  const path: Point[] = [
    [x, -10],
    [x, top[1]],
    letters.at(265, 30),
    letters.at(265, 365),
    [mark.right + (x - mark.right) * 0.45, bottom[1]],
  ];
  const lanes = bus(path, { ...options, corner: [square, turn, turn] });
  // The rail's lanes come down closer together than the letters' and spread in the corner,
  // staying parallel. Lanes the rail doesn't have start at a pad beside it.
  const { lanes: count, pitch } = railOptions;
  const fromRail = lanes.slice(0, count).map((lane, i): Point[] => {
    const y = lane[1][1];
    const down = x + ((count - 1) / 2 - i) * pitch;
    const reach = 26 + (count - 1 - i) * 4;
    return [[down, -10], [down, y - reach], [down - reach, y], ...lane.slice(2)];
  });
  const fromPad = lanes
    .slice(count)
    .map((lane): Point[] => [[x - 34, lane[1][1]], ...lane.slice(2)]);
  return [
    { lanes: fromRail, signals: "forward", pads: ["end"] },
    { lanes: fromPad, pads: ["start", "end"] },
    ...letters.routes.map((route, i) =>
      i === 0 ? { ...route, pads: ["end"] as const } : route,
    ),
  ];
};

/** A project page: the board of the project, wired to its first screen. */
export const projectPlan: Plan = (surface) => {
  const { width, height } = surface;
  const lead = surface.at("lead");
  const text = surface.at("text");
  if (!lead || !text) return [];
  const { x, ...options } = rail(surface);
  const beside = lead.left > text.right;
  const wide = isWide(surface);
  const tap = lead.top + lead.height * (beside ? 0.3 : 0.6);
  // Out of the screen and on down the page.
  const routes: Route[] = [
    {
      lanes: bus(
        [
          [lead.right - 8, tap],
          [x, tap],
          [x, height + 10],
        ],
        { ...options, corner: cut(wide ? 24 : 6) },
      ),
      tone: "accent",
      signals: "forward",
    },
  ];
  if (beside) {
    routes.push({
      lanes: bus(
        [
          [lead.left + lead.width * 0.24, -10],
          [lead.left + lead.width * 0.24, lead.top + 12],
        ],
        { lanes: 5, pitch: 6 },
      ),
      signals: "forward",
    });
    // Under the text, if the screen reaches down that far.
    const foot = text.bottom + 48;
    if (foot < lead.bottom - 30) {
      routes.push({
        lanes: bus(
          [
            [-10, foot],
            [lead.left + 12, foot],
          ],
          { lanes: 4, pitch: 6 },
        ),
        signals: "forward",
      });
    }
    return routes;
  }
  const over = lead.top - (wide ? 70 : 30);
  const into = lead.right - lead.width * 0.12;
  routes.push({
    lanes: bus(
      [
        [x, -10],
        [x, over],
        [into, over],
        [into, lead.top + 12],
      ],
      { ...options, corner: cut(wide ? 26 : 10) },
    ),
    tone: "accent",
    signals: "forward",
  });
  if (wide) {
    const left = Math.max(surface.column.left / 2, 20);
    routes.push(
      {
        lanes: bus(
          [
            [left, -10],
            [left, lead.top + lead.height * 0.3],
            [lead.left + 12, lead.top + lead.height * 0.3],
          ],
          { lanes: 4, pitch: 6, corner: cut(20) },
        ),
        signals: "forward",
      },
      {
        lanes: bus(
          [
            [width * 0.62, -10],
            [width * 0.62, 48],
            [width * 0.8, 48],
            [width * 0.8, -10],
          ],
          { lanes: 5, pitch: 6, corner: cut(22) },
        ),
      },
    );
  }
  return routes;
};

/** The rail through the body of a project page, in the project's color. */
export const caseRailPlan: Plan = (surface) => [
  { ...railThrough(surface), tone: "accent" },
];

/**
 * One line through the three photographs, in the order they were taken: in from the edge of
 * the board to the childhood picture, across to graduation, up to the portrait, and on into
 * the rail that leads to the contact section.
 */
export const aboutPlan: Plan = (surface) => {
  const portrait = surface.at("portrait");
  const childhood = surface.at("childhood");
  const graduation = surface.at("graduation");
  if (!portrait || !childhood || !graduation || !isWide(surface)) {
    return [railThrough(surface)];
  }
  const { x, lanes, pitch } = rail(surface);
  const over = portrait.top / 2;
  const low = childhood.top + childhood.height * 0.5;
  const high = portrait.top + portrait.height * 0.62;
  const gutter = portrait.right + 30;
  const three = { lanes: 3, pitch };
  return [
    railThrough(surface),
    {
      lanes: bus(
        [
          [-10, low],
          [childhood.left + 12, low],
        ],
        three,
      ),
      signals: "forward",
    },
    {
      lanes: bus(
        [
          [childhood.right - 12, low],
          [graduation.left + 12, low],
        ],
        three,
      ),
    },
    {
      lanes: bus(
        [
          [graduation.right - 12, low],
          [gutter, low],
          [gutter, high],
          [portrait.right - 12, high],
        ],
        { ...three, corner: cut(14) },
      ),
      signals: "forward",
    },
    {
      lanes: bus(
        [
          [middleOf(portrait), portrait.top + 12],
          [middleOf(portrait), over],
          [x - 2 * pitch - 16, over],
        ],
        { lanes, pitch, corner: cut(26) },
      ),
      signals: "forward",
      pads: ["end"],
    },
  ];
};

/** StateStats: the map has its own linework, so the board only frames it. */
export const mapPlan: Plan = (surface) => {
  const { width, height } = surface;
  const text = surface.at("text");
  if (!text || width < 900) return [];
  const y = height * 0.42;
  // In the middle of the board's own margin.
  const right = width - text.left / 2;
  return [
    {
      lanes: bus(
        [
          [width + 10, y],
          [right, y],
          [right, height + 10],
        ],
        { lanes: 3, pitch: 6, corner: cut(16) },
      ),
      tone: "accent",
      signals: "forward",
    },
    {
      lanes: bus(
        [
          [-10, height * 0.52],
          [text.left / 2, height * 0.52],
          [text.left / 2, height + 10],
        ],
        { lanes: 3, pitch: 6, corner: cut(12) },
      ),
    },
  ];
};

/**
 * The patch panel: one lane from the chosen tool to every place that used it. They leave
 * through the gap under the tool's row, and turn off in an order that keeps them from
 * crossing.
 */
export function patchPlan(surface: Surface, places: readonly string[]): readonly Route[] {
  const key = surface.at("key");
  const targets = places
    .map((id) => surface.at(`place-${id}`))
    .filter((box): box is Box => box !== undefined)
    .sort((a, b) => a.top - b.top);
  if (!key || !targets.length) return [];

  const pitch = Math.min(4, 21 / Math.max(1, targets.length - 1));
  const channel = targets[0].left - 22;
  const exit = key.bottom + 18;
  const above = targets.filter(({ top, height }) => top + height / 2 < exit).length;

  return targets.map(({ left, top, height }, i): Route => {
    const lane = i - (targets.length - 1) / 2;
    const y = top + height / 2;
    // The highest and the lowest targets turn off first, and the middle ones run furthest.
    const x = channel - (i < above ? above - 1 - i : i - above) * 5;
    const start = Math.min(key.left + key.width / 2, key.right - 24) - lane * pitch;
    return {
      lanes: bus(
        [
          [start, key.bottom - 8],
          [start, exit + lane * pitch],
          [x, exit + lane * pitch],
          [x, y],
          [left + 14, y],
        ],
        { lanes: 1, pitch: 0, corner: cut(6) },
      ),
      tone: "gold",
      signals: "forward",
    };
  });
}
