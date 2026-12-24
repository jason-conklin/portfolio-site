import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";

import { Icon } from "@/components/Icon";
import {
  loadMetric,
  metricById,
  metricGroups,
  metrics,
  type MetricId,
} from "@/content/statestats";
import { MetricIcon } from "@/demos/MetricIcon";

const EDGE = 8;
const GAP = 6;
/** Enough for the longest name on one line, where the button is narrower than that. */
const MIN_WIDTH = 300;

interface Props {
  value: MetricId;
  onChange: (id: MetricId) => void;
}

/** The app's metric picker: a button that opens a grouped list. */
export function MetricMenu({ value, onChange }: Props) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(value);
  const typed = useRef({ text: "", at: 0 });
  const metric = metricById(value);

  const show = () => {
    setActive(value);
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
    button.current?.focus({ preventScroll: true });
  };

  const choose = (next: MetricId) => {
    close();
    if (next !== value) onChange(next);
  };

  /** Fetching starts with the first sign of interest, so most choices show at once. */
  const point = (next: MetricId) => {
    setActive(next);
    loadMetric(next).catch(() => {});
  };

  // In the top layer nothing can clip the list, neither the board's edge nor the header.
  useLayoutEffect(() => {
    const menu = list.current;
    const anchor = button.current;
    if (!open || !menu || !anchor) return;
    let side: "above" | "below" | undefined;

    const place = () => {
      const box = anchor.getBoundingClientRect();
      const above = box.top - GAP - EDGE;
      const below = window.innerHeight - box.bottom - GAP - EDGE;
      if (
        Math.max(above, below) < 120 ||
        box.bottom < 0 ||
        box.top > window.innerHeight
      ) {
        setOpen(false);
        return;
      }
      const room = document.documentElement.clientWidth - 2 * EDGE;
      const width = Math.min(Math.max(box.width, MIN_WIDTH), room);
      menu.style.width = `${width}px`;
      menu.style.left = `${Math.min(box.left, EDGE + room - width)}px`;
      const wanted = menu.scrollHeight + 2;
      // It stays on the side it opened on, unless scrolling leaves no room there.
      if (!side || (side === "above" ? above : below) < 200) {
        side = below >= wanted || below >= above ? "below" : "above";
      }
      const height = Math.min(wanted, side === "above" ? above : below);
      menu.style.maxHeight = `${height}px`;
      menu.style.top = `${side === "above" ? box.top - GAP - height : box.bottom + GAP}px`;
      menu.dataset.side = side;
    };

    if ("popover" in menu) {
      menu.popover = "manual";
      menu.showPopover();
    }
    place();
    menu.focus({ preventScroll: true });

    const outside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!menu.contains(target) && !anchor.contains(target)) close();
    };
    const scrolled = (event: Event) => {
      if (event.target !== menu) place();
    };
    document.addEventListener("pointerdown", outside);
    window.addEventListener("scroll", scrolled, { capture: true, passive: true });
    window.addEventListener("resize", place);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("scroll", scrolled, { capture: true });
      window.removeEventListener("resize", place);
    };
  }, [open]);

  // Scrolls only the list. scrollIntoView could move the page as well.
  useEffect(() => {
    const menu = list.current;
    const option = menu?.querySelector<HTMLElement>("[data-active]");
    if (!open || !menu || !option) return;
    const view = menu.getBoundingClientRect();
    const box = option.getBoundingClientRect();
    const room = 34; // Shows the group's heading along with its first option.
    if (box.top < view.top + room) menu.scrollTop -= view.top + room - box.top;
    else if (box.bottom > view.bottom - 6) menu.scrollTop += box.bottom - view.bottom + 6;
  }, [open, active]);

  const onKeyDown = (event: KeyboardEvent) => {
    const before = event.timeStamp - typed.current.at < 700 ? typed.current.text : "";
    const index = metrics.findIndex((entry) => entry.id === active);
    const last = metrics.length - 1;
    const steps: Record<string, number> = {
      ArrowDown: index === last ? 0 : index + 1,
      ArrowUp: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    };
    if (event.key in steps) {
      event.preventDefault();
      point(metrics[steps[event.key]].id);
    } else if (event.key === "Enter" || (event.key === " " && !before)) {
      event.preventDefault();
      choose(active);
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (event.key === "Tab") {
      // From the button, so that Tab goes on to the control after it.
      close();
    } else if (
      event.key.length === 1 &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      event.preventDefault();
      const text = before + event.key.toLowerCase();
      typed.current = { text, at: event.timeStamp };
      // One letter looks past the current option, so pressing it again moves on.
      const from = text.length === 1 ? index + 1 : index;
      const match = [...metrics.slice(from), ...metrics.slice(0, from)].find((entry) =>
        entry.name.toLowerCase().startsWith(text),
      );
      if (match) point(match.id);
    }
  };

  return (
    <>
      <button
        ref={button}
        type="button"
        className="metric-button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? `${id}-list` : undefined}
        aria-labelledby={`${id}-label ${id}-value`}
        onClick={() => (open ? close() : show())}
        onKeyDown={(event) => {
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
          event.preventDefault();
          show();
        }}
      >
        <span id={`${id}-label`} className="metric-heading">
          Metric
        </span>
        <span id={`${id}-value`} className="metric-current">
          <span className="metric-icon">
            <MetricIcon id={value} />
          </span>
          <span className="metric-name">{metric.name}</span>{" "}
          <span className="metric-unit">{metric.unit}</span>
        </span>
        <Icon name="chevron" size={18} />
      </button>

      {open && (
        <div
          ref={list}
          id={`${id}-list`}
          role="listbox"
          tabIndex={-1}
          aria-labelledby={`${id}-label`}
          aria-activedescendant={`${id}-${active}`}
          className="metric-list"
          onKeyDown={onKeyDown}
        >
          {metricGroups.map((group) => (
            <div
              key={group.name}
              role="group"
              aria-labelledby={`${id}-${group.name}`}
              className="metric-group"
            >
              <div
                id={`${id}-${group.name}`}
                role="presentation"
                className="metric-heading"
              >
                {group.name}
              </div>
              {group.metrics.map((entry) => (
                // The list has the focus and handles the keys.
                // eslint-disable-next-line jsx-a11y/click-events-have-key-events
                <div
                  key={entry.id}
                  id={`${id}-${entry.id}`}
                  role="option"
                  tabIndex={-1}
                  aria-selected={entry.id === value}
                  data-active={entry.id === active || undefined}
                  className="metric-option"
                  onPointerMove={() => entry.id !== active && point(entry.id)}
                  onClick={() => choose(entry.id)}
                >
                  <span className="metric-icon">
                    <MetricIcon id={entry.id} />
                  </span>
                  <span className="metric-name">
                    {entry.name}
                    <span className="metric-meta">
                      {entry.category} · {entry.unit}
                    </span>
                  </span>
                  {entry.id === value && <Icon name="check" size={18} />}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
