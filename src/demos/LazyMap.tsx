import { ExternalLink } from "@/components/ExternalLink";
import { Icon } from "@/components/Icon";
import { Slider } from "@/demos/controls";
import { Deferred } from "@/demos/Deferred";

const load = () => import("@/demos/StateMap");
const nothing = () => {};

export function LazyMap() {
  return (
    <Deferred load={load} className="states">
      <div className="states-frame">
        <div className="aspect-[975/610]" />
        <p className="states-hint">&nbsp;</p>
      </div>
      {/* The map's controls, unseen. A height in CSS can't follow how their text wraps. */}
      <div className="states-controls invisible" aria-hidden="true">
        <div>
          <div className="metric-button">
            <span className="metric-heading">Metric</span>
            <span className="metric-current">
              <span className="metric-icon" />
              <span className="metric-name">Median Household Income</span>{" "}
              <span className="metric-unit">USD</span>
            </span>
            <Icon name="chevron" size={18} />
          </div>
          <p className="states-source">
            <ExternalLink href="https://www.census.gov/programs-surveys/acs.html">
              U.S. Census Bureau, American Community Survey
            </ExternalLink>
            , <span className="whitespace-nowrap">1-year estimates</span>, via
            statestats.us. No 2020 estimate.
          </p>
        </div>
        <div>
          <Slider label="Year" text="2024" value={0} max={1} onChange={nothing} />
          <div className="ramp" />
          <div className="ramp-ends">
            <span>$59,127</span>
          </div>
        </div>
      </div>
    </Deferred>
  );
}
