import type { ComponentType } from "react";

import type { DemoName } from "@/content/projects";
import ConfidenceGate from "@/demos/ConfidenceGate";
import { NeedsScript } from "@/demos/Deferred";
import { LazyChart } from "@/demos/LazyChart";
import TopUpLoop from "@/demos/TopUpLoop";

/** The first two are a kilobyte each, so they come with the page. The chart brings its data. */
const demos: Record<DemoName, ComponentType> = {
  "confidence-gate": ConfidenceGate,
  "top-up-loop": TopUpLoop,
  "indexed-chart": LazyChart,
};

export function CaseDemo({ name }: { name: DemoName }) {
  const Demo = demos[name];
  return (
    <>
      <Demo />
      {Demo !== LazyChart && <NeedsScript className="mt-3 text-small text-soft" />}
    </>
  );
}
