import { useState, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";

import icons from "@/assets/tools.svg";
import { Board, type Plan } from "@/board/Board";
import { patchPlan, railPlan } from "@/board/plans";
import { AppLink } from "@/components/AppLink";
import { Icon } from "@/components/Icon";
import { jobs } from "@/content/experience";
import { projects } from "@/content/projects";
import { otherTools, toolGroups, toolNames, type ToolId } from "@/content/tools";

interface Place {
  id: string;
  name: string;
  kind: string;
  href: string;
  uses: readonly ToolId[];
}

// Kanji Gator was built at MicoByte, so the job covers it.
const places: readonly Place[] = [
  ...jobs.map((job) => ({
    id: job.id,
    name: job.company,
    kind: job.role,
    href: "/#experience",
    uses: job.uses,
  })),
  ...projects
    .filter((project) => project.slug !== "kanji-gator")
    .map((project) => ({
      id: project.slug,
      name: project.name,
      kind: project.category,
      href: `/work/${project.slug}`,
      uses: project.uses,
    })),
];

const groups = toolGroups.map(({ label, tools }) => ({
  label,
  tools: Object.entries(tools) as [ToolId, string][],
}));

const usedIn = (tool: ToolId) => places.filter(({ uses }) => uses.includes(tool));
/** The wiring for each tool. Made once, because a board routes again when its plan changes. */
const plans = Object.fromEntries(
  groups.flatMap(({ tools }) =>
    tools.map(([id]): [ToolId, Plan] => [
      id,
      (surface) =>
        patchPlan(
          surface,
          usedIn(id).map((place) => place.id),
        ),
    ]),
  ),
) as Record<ToolId, Plan>;

const count = (n: number) => (n === 1 ? "one place" : `${n} places`);

export function Tools() {
  const [selected, setSelected] = useState<ToolId>("typescript");
  // One stop per group for the Tab key. The arrow keys move inside a group.
  const [stops, setStops] = useState<Record<string, ToolId>>({});
  const used = usedIn(selected);
  const [name] = toolNames([selected]);

  // On a small screen the previous answer closes above the key just chosen. Keep the key
  // where it was, under the finger.
  const choose = (id: ToolId, key: HTMLElement) => {
    const { top } = key.getBoundingClientRect();
    flushSync(() => setSelected(id));
    const moved = key.getBoundingClientRect().top - top;
    if (moved) window.scrollBy({ top: moved, behavior: "instant" });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const keys = [
      ...event.currentTarget.querySelectorAll<HTMLButtonElement>("button.key"),
    ];
    const index = keys.indexOf(event.target as HTMLButtonElement);
    const target = {
      ArrowRight: index + 1,
      ArrowDown: index + 1,
      ArrowLeft: index - 1,
      ArrowUp: index - 1,
      Home: 0,
      End: keys.length - 1,
    }[event.key];
    if (index < 0 || target === undefined) return;
    event.preventDefault();
    keys.at(target % keys.length)?.focus();
  };

  return (
    <section id="tools" aria-labelledby="tools-title" className="on-board tools-section">
      <Board plan={railPlan} light={[0.7, 0.5]} every={3600} />
      <div className="page">
        <div data-anchor="column">
          <div className="section-head">
            <h2 id="tools-title" className="text-h2">
              Technical expertise
            </h2>
            <p className="max-w-[30rem] text-soft">
              Everything here has been used in a job or a project on this page. Choose a
              tool to see where.
            </p>
          </div>

          <div className="patch on-board">
            <Board plan={plans[selected]} light={[0.6, 0.4]} every={620} />
            <div className="grid content-start gap-y-7 lg:gap-y-9">
              {groups.map(({ label, tools }) => (
                <div
                  key={label}
                  role="toolbar"
                  aria-label={label}
                  className="patch-group"
                  onKeyDown={onKeyDown}
                >
                  <p className="text-small text-soft" aria-hidden="true">
                    {label}
                  </p>
                  <div className="flex flex-wrap gap-x-2 gap-y-2.5 lg:gap-y-9">
                    {tools.map(([id, toolName]) => (
                      <button
                        key={id}
                        type="button"
                        className="key"
                        aria-pressed={id === selected}
                        data-anchor={id === selected ? "key" : undefined}
                        tabIndex={id === (stops[label] ?? tools[0][0]) ? 0 : -1}
                        onFocus={() => setStops((all) => ({ ...all, [label]: id }))}
                        onClick={({ currentTarget }) => choose(id, currentTarget)}
                      >
                        <svg width="18" height="18" aria-hidden="true">
                          <use href={`${icons}#${id}`} />
                        </svg>
                        {toolName}
                      </button>
                    ))}
                  </div>
                  {/* On a phone the answer opens under the group it belongs to. */}
                  {tools.some(([id]) => id === selected) && (
                    <div className="patch-answer">
                      <p className="font-[550]">
                        {name}, in {count(used.length)}
                      </p>
                      <ul className="mt-1 flex flex-wrap gap-x-5">
                        {used.map((place) => (
                          <li key={place.id}>
                            <AppLink
                              to={place.href}
                              className="link inline-block py-2 text-small"
                            >
                              {place.name}
                            </AppLink>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="patch-places">
              <p className="px-4 py-3 font-[550]">
                {name}, in {count(used.length)}
              </p>
              <ul>
                {places.map(({ id, name: placeName, kind, href, uses }) => {
                  const lit = uses.includes(selected);
                  return (
                    <li key={id} data-anchor={`place-${id}`}>
                      <AppLink to={href} className="place" data-lit={lit || undefined}>
                        <span className="place-pad" />
                        <span>
                          {placeName}
                          {lit && <span className="sr-only">, uses {name}</span>}
                        </span>
                        <span className="place-kind">{kind}</span>
                        <Icon name="right" size={14} />
                      </AppLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
          <p role="status" className="sr-only">
            {name}: {used.map((place) => place.name).join(", ")}
          </p>

          <p className="mt-8 max-w-[44rem] text-small text-soft">{otherTools}</p>
        </div>
      </div>
    </section>
  );
}
