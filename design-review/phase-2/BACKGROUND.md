# The board: how the background works

## Concept

The site stands on a circuit board. Not a picture of one, and not code rain: the board as a material. It has a matte surface with a grid of drilled holes, traces that sit just under the finish and only show in relief, and a few that are bare copper and therefore gold.

The page is a backplane. A bundle of lanes, the rail, runs down the right margin from the hero to the contact section. Each featured project is its own board, in its own finish color, plugged into the rail by three lanes that end in plated holes. In the hero the bundle bends to draw the JC monogram, then runs on into the product window. In the contact section the rail ends in the monogram.

## Why it isn't decoration alone

- **It is drawn from the layout.** Elements that wiring should reach carry `data-anchor`. Each section has a plan that receives their measured positions and returns routes, so a wire really ends at the window or row it seems to feed.
- **It carries information in two places.** In Experience it is the timeline. In Technical expertise the lines run from the tool you choose to every job and project that used it.
- **It is deterministic.** The same width gives the same board. Nothing is random.

## How it is made

| Layer | Technique |
| --- | --- |
| Surface and holes | CSS gradients |
| Traces | One SVG path per tone, stroked three times (shade, body, edge) for relief |
| Light | A radial gradient that also reveals a brighter copy of the traces inside it |
| Signals | One 2D canvas over each animated board |

No WebGL and no animation library. The files are [Board.tsx](../../src/board/Board.tsx) (measuring and drawing), [plans.ts](../../src/board/plans.ts) (where wires run), [route.ts](../../src/board/route.ts) (parallel lanes with 45° corners), [signals.ts](../../src/board/signals.ts) (moving light) and [board.css](../../src/styles/board.css).

## What moves

- **Signals.** Short pulses, 130 px long, travel along the lanes at 250 px per second, one after another in a fixed order. Each section has its own interval, from 0.6 s in expertise to 3.6 s in About.
- **Light.** On devices with a mouse, the light in a section leans toward the pointer and settles back when it leaves.
- **Opening.** The hero's gold lines draw themselves in once. Text and buttons don't wait for it.

## Phones

The rail narrows from five lanes to two, wiring inside the project boards is removed, and there is no pointer light. The hero monogram moves between the text and the product window.

## Reduced motion, print and high contrast

With reduced motion there are no signals, no pointer light and no drawing in: the finished board is simply there. In print and in high contrast modes it is hidden.

## Safeguards

- Every board is `aria-hidden`, takes no pointer events and is absolutely positioned, so it can't shift the layout. If canvas is missing the board stays still, and without JavaScript the page keeps its surface and all its content.
- A board's loop runs only while that board is on screen and the tab is visible. Off screen its canvas is set to 0 × 0, which frees the memory.
- Only the pixels under a pulse are cleared and redrawn. Canvas resolution is capped at 2× and at 8 million pixels, the loop at about 60 frames a second.
- `tests/board.spec.ts` checks these: hidden from assistive technology, no layout shift, drawing stops off screen, reduced motion respected on load and when switched mid-visit, every line reached by signals, page intact without canvas.

## Measured cost

Final build, headless Chrome on this machine, 1440 × 900 at 2× pixel density. "Without" is the same page with every board removed. Main-thread time in milliseconds per second.

| Home page | With boards | Without | With, processor slowed 4× | Without, slowed 4× |
| --- | --- | --- | --- | --- |
| Idle, hero on screen | 20 | 0 | 71 | 1 |
| Pointer moving over the hero | 59 | 20 | 229 | 72 |
| Scrolling the whole page in 4 s | 68 | 42 | 245 | 151 |

While scrolling, 95% of frames came within 6.2 ms with and without the boards. With them, 4 frames (2 when slowed) took longer than 25 ms; without them, none did. Canvas memory peaked at a computed 84 MiB on a 2× desktop and 33 MiB on a phone. These are lab numbers: battery use, graphics load and real phones were not measured.

An engineering review found the pointer light to be the expensive part (about 180 at normal speed and 900 to 990 when slowed). It now moves by transform alone, at no more than about 60 steps a second.

## Adjusting it

| To change | Edit |
| --- | --- |
| How busy a section is | `every` on its `<Board>`: milliseconds between signals, a larger number is calmer |
| Remove movement from a section | Leave out `every` |
| Remove the background from a section | Remove its `<Board>`. In expertise, the wires go too |
| Where the light rests | `light={[x, y]}`, as fractions of the section |
| Contrast of traces, copper and holes | The trace tokens, `--drill` and `--glow` in `src/styles/tokens.css`, one set per theme |
| Speed and length of a pulse | `SPEED` and `TAIL` in `src/board/signals.ts` |
| Where wires run | The section's plan in `src/board/plans.ts` |
