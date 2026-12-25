import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
} from "react";

import { useMedia, usePageVisible, useReducedMotion } from "@/app/media-query";
import { AppLink } from "@/components/AppLink";
import { Icon } from "@/components/Icon";
import { Picture } from "@/components/Picture";
import { Window } from "@/components/Window";
import { projectColors } from "@/content/color";
import type { MediaName } from "@/content/media";
import { flagships, type FlagshipSlug } from "@/content/projects";

import { Screen } from "./Screen";
import { PLACES, pose, useTurn } from "./turn";

interface Scene {
  slug: FlagshipSlug;
  kind: string;
  mark: MediaName;
  screen: MediaName;
  phone: MediaName;
  /** What a phone shows of the desktop screen, as an object-position. */
  focus: string;
}

// The map opens: it reads at a glance, and the other two come first further down the page.
const scenes: readonly Scene[] = [
  {
    slug: "statestats",
    kind: "Data explorer",
    mark: "mark-statestats",
    screen: "statestats-map",
    phone: "statestats-phone",
    focus: "18% 0",
  },
  {
    slug: "applictus",
    kind: "Job tracker",
    mark: "mark-applictus",
    screen: "applictus-dashboard",
    phone: "applictus-phone",
    focus: "0 0",
  },
  {
    slug: "giftperch",
    kind: "Gift planner",
    mark: "mark-giftperch",
    screen: "giftperch-dashboard",
    phone: "giftperch-ideas-screen",
    focus: "40% 0",
  },
];
const products = scenes.map((scene) => ({
  ...flagships.find((project) => project.slug === scene.slug)!,
  ...scene,
}));

const VIEW_MS = 5000; // How long each product stays in front, from the start of its turn.
const REST_MS = 2500; // The least that is left of it after a pause.
const PREPARE_MS = 1000; // Between the page being done and the next images.
const AHEAD_MS = 2000; // Into a view, when nothing moves, the images after those.
// The stage turns, and loads what comes next, once this much of it (or of the screen) is in
// view. A screenshot that loads behind a half-visible stage would also count as the page's
// largest image, long after the page was done.
const IN_VIEW = 0.7;
const PATIENCE_MS = 1500; // How long a chosen product waits for its images.

const follow = (index: number, by = 1) => (index + by + PLACES) % PLACES;

/** Runs `work` a moment after the page has loaded, so that it takes nothing from it. */
function afterLoad(work: () => void) {
  let timer = 0;
  const wait = () => {
    timer = window.setTimeout(work, PREPARE_MS);
  };
  if (document.readyState === "complete") wait();
  else window.addEventListener("load", wait, { once: true });
  return () => {
    window.clearTimeout(timer);
    window.removeEventListener("load", wait);
  };
}

/** Three product windows in a stack that turns by itself until someone takes over. */
export function Stage() {
  const root = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const time = useRef<Animation>();

  // `chosen` is the marked tab, `active` the window in front. They differ while images load.
  const [chosen, setChosen] = useState(0);
  const [active, setActive] = useState(0);
  const [loaded, setLoaded] = useState<readonly number[]>([0]);
  const [settled, setSettled] = useState<readonly string[]>([]);

  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const pageVisible = usePageVisible();
  const still = useReducedMotion();
  const withPhone = useMedia("(min-width: 64rem)");

  const next = follow(active);
  const isReady = (index: number) =>
    settled.includes(`screen ${index}`) &&
    (!withPhone || settled.includes(`phone ${index}`));
  const chosenReady = isReady(chosen);
  const turns = playing && !still;
  const running =
    turns &&
    onScreen &&
    pageVisible &&
    !hovered &&
    chosen === active &&
    isReady(active) &&
    isReady(next);

  useTurn(root, active, still);

  const load = useCallback((...indexes: number[]) => {
    setLoaded((list) =>
      indexes.every((index) => list.includes(index))
        ? list
        : [...new Set([...list, ...indexes])],
    );
  }, []);
  const loadAll = () => load(0, 1, 2);
  const settle = (name: string) =>
    setSettled((list) => (list.includes(name) ? list : [...list, name]));

  useEffect(() => {
    if (!root.current) return;
    const observer = new IntersectionObserver(
      ([{ intersectionRatio, intersectionRect, rootBounds }]) =>
        setOnScreen(
          intersectionRatio >= IN_VIEW ||
            intersectionRect.height >= IN_VIEW * (rootBounds?.height ?? Infinity),
        ),
      { threshold: [0, 0.3, 0.4, 0.5, 0.6, IN_VIEW, 0.9] },
    );
    observer.observe(root.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (turns && onScreen) return afterLoad(() => load(next));
  }, [turns, onScreen, next, load]);

  // Early enough that the clock doesn't have to wait for them after the turn.
  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => load(follow(next)), AHEAD_MS);
    return () => window.clearTimeout(timer);
  }, [running, next, load]);

  // The line on the marked tab is the clock: when it is full, the stack turns.
  useEffect(() => {
    const line = tabs.current[active]?.querySelector(".stage-time");
    if (!turns || !line) return;
    const animation = line.animate(
      { transform: ["scaleX(0)", "scaleX(1)"] },
      { duration: VIEW_MS, fill: "both" },
    );
    animation.pause();
    animation.onfinish = () => {
      setChosen(follow(active));
      setActive(follow(active));
    };
    time.current = animation;
    return () => {
      animation.cancel();
      time.current = undefined;
    };
  }, [active, turns]);

  useEffect(() => {
    const animation = time.current;
    if (!animation) return;
    if (!running) return animation.pause();
    animation.currentTime = Math.min(
      Number(animation.currentTime ?? 0),
      VIEW_MS - REST_MS,
    );
    animation.play();
  }, [running, active]);

  useEffect(() => {
    if (chosen === active) return;
    const timer = window.setTimeout(
      () => setActive(chosen),
      chosenReady ? 0 : PATIENCE_MS,
    );
    return () => window.clearTimeout(timer);
  }, [chosen, active, chosenReady]);

  const choose = (index: number) => {
    setPlaying(false);
    loadAll();
    setChosen(index);
    if (isReady(index)) setActive(index);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const target = {
      ArrowRight: follow(chosen),
      ArrowLeft: follow(chosen, -1),
      Home: 0,
      End: PLACES - 1,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    choose(target);
    tabs.current[target]?.focus();
  };

  // Whoever arrives with the keyboard keeps what they see, until they ask for more.
  const onFocus = (event: FocusEvent) => {
    loadAll();
    if (event.target.matches(":focus-visible")) setPlaying(false);
  };

  const onPointerEnter = (event: PointerEvent) => {
    loadAll();
    if (event.pointerType === "mouse") setHovered(true);
  };

  return (
    <div
      ref={root}
      role="group"
      aria-roledescription="carousel"
      aria-label="Products"
      className="stage"
      data-running={running || undefined}
      onFocus={onFocus}
      onPointerEnter={onPointerEnter}
      onPointerLeave={() => setHovered(false)}
    >
      <div className="stage-controls">
        <button
          type="button"
          className="stage-play"
          aria-label={playing ? "Pause rotation" : "Start rotation"}
          title={playing ? "Pause rotation" : "Start rotation"}
          onClick={() => {
            setPlaying(!playing);
            setHovered(false); // The pointer is still here, but the wish is clear.
          }}
        >
          <Icon name={playing ? "pause" : "play"} size={16} />
        </button>
        {/* The keydown handler belongs to the tabs, which are the focusable elements. */}
        {/* eslint-disable-next-line jsx-a11y/interactive-supports-focus */}
        <div
          role="tablist"
          aria-label="Choose a product"
          className="stage-tabs"
          onKeyDown={onKeyDown}
        >
          {products.map(({ slug, name, kind, mark, color }, index) => (
            <button
              key={slug}
              ref={(node) => {
                tabs.current[index] = node;
              }}
              type="button"
              role="tab"
              id={`tab-${slug}`}
              aria-controls={`stage-${slug}`}
              aria-selected={index === chosen}
              tabIndex={index === chosen ? 0 : -1}
              className="stage-tab tint"
              style={projectColors({ color })}
              onClick={() => choose(index)}
            >
              <Picture media={mark} alt="" sizes="32px" className="product-mark" />
              <span className="grid text-left">
                <span className="font-[550] text-ink">{name}</span>
                <span className="text-label text-soft max-sm:hidden">{kind}</span>
              </span>
              <span className="stage-time" />
            </button>
          ))}
        </div>
      </div>

      <div className="stage-cards" data-anchor="window">
        {products.map(({ slug, name, liveUrl, screen, mark, focus }, index) => {
          const depth = follow(index, -active);
          const look = pose(depth);
          const address = liveUrl.replace("https://", "");
          return (
            // A click on the edge of a window further back is a shortcut for the mouse. The
            // tabs do the same for everyone.
            // eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events
            <div
              key={slug}
              className="stage-card"
              data-place={index}
              data-depth={depth}
              data-part="card"
              style={look.card}
              onClick={depth > 0 ? () => choose(index) : undefined}
            >
              <div className="stage-shadow" data-part="shadow" style={look.shadow} />
              <div className="stage-edge" data-part="fold" style={look.fold} />
              <div
                id={`stage-${slug}`}
                role="tabpanel"
                aria-labelledby={`tab-${slug}`}
                {...(depth > 0 ? { inert: "" } : {})}
              >
                <AppLink
                  to={`/work/${slug}`}
                  aria-label={`${name} ${address}, case study`}
                >
                  <div className="stage-fold" data-part="fold" style={look.fold}>
                    <div data-part="sheet" style={look.sheet}>
                      <Window label={name} detail={address}>
                        <div
                          className="stage-screen"
                          style={{ "--focus": focus } as React.CSSProperties}
                        >
                          {loaded.includes(index) && (
                            <Screen
                              media={screen}
                              mark={mark}
                              sizes="(min-width: 1440px) 760px, (min-width: 1024px) 54vw, (min-width: 640px) 92vw, 136vw"
                              priority={index === 0}
                              onSettled={() => settle(`screen ${index}`)}
                            />
                          )}
                        </div>
                      </Window>
                      <div className="stage-shade" data-part="shade" style={look.shade} />
                    </div>
                  </div>
                </AppLink>
              </div>
            </div>
          );
        })}

        {/* One phone for all three. Its screens change along with the windows. */}
        <div className="stage-phone phone" aria-hidden="true">
          <div className="stage-phone-screen">
            {products.map(({ slug, phone, mark }, index) => (
              <div
                key={slug}
                data-place={index}
                data-part="phone"
                style={pose(follow(index, -active)).phone}
              >
                {loaded.includes(index) && (
                  <Screen
                    media={phone}
                    mark={mark}
                    sizes="180px"
                    onSettled={() => settle(`phone ${index}`)}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
