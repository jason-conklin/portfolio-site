import { NAMES, SIZE, SOURCE, VIEWS } from "@/demos/chart-text";
import { Choices, Slider } from "@/demos/controls";
import { Deferred } from "@/demos/Deferred";

const load = () => import("@/demos/IndexedChart");
const nothing = () => {};

export function LazyChart() {
  return (
    <Deferred load={load} className="demo-place">
      <div className="demo">
        {/* The chart's parts, unseen. A height in CSS can't follow how its text wraps. */}
        <div className="invisible" aria-hidden="true">
          <div className="flex flex-wrap gap-x-12 gap-y-6">
            <Choices legend="Show" options={VIEWS} value="raw" onChange={nothing} />
            <Choices
              legend="Follow"
              options={NAMES.map((name) => [name, name] as const)}
              value="Texas"
              onChange={nothing}
            />
          </div>
          <p className="mt-6 min-h-[3.2em] max-w-prose text-lead">
            In 2024, the median household in Texas earned $79,721, fourth of these five.
          </p>
          <svg
            viewBox={`0 0 ${SIZE.width} ${SIZE.height}`}
            className="chart mt-4 w-full"
          />
          <div className="mt-4 max-w-[24rem]">
            <Slider label="Year" text="2024" value={0} max={1} onChange={nothing} />
          </div>
          <div className="mt-4">
            <span className="disclosure">Show the numbers</span>
          </div>
          <p className="mt-4 text-small text-soft">{SOURCE}</p>
        </div>
      </div>
    </Deferred>
  );
}
