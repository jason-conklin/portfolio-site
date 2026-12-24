import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";

import type { DemoName } from "@/content/projects";
import { Placeholder } from "@/demos/controls";

interface Entry {
  load: () => Promise<{ default: ComponentType }>;
  /** Reserves the loaded height (demos.css), so that the page doesn't move when it arrives. */
  className: string;
  children?: ReactNode;
}

const demos: Record<DemoName | "state-map", Entry> = {
  "confidence-gate": {
    load: () => import("./ConfidenceGate"),
    className: "demo reserve-gate",
  },
  "top-up-loop": {
    load: () => import("./TopUpLoop"),
    className: "demo reserve-top-up",
  },
  "indexed-chart": {
    load: () => import("./IndexedChart"),
    className: "demo reserve-chart",
  },
  "state-map": {
    load: () => import("./StateMap"),
    className: "contents",
    children: (
      <>
        <div className="states-frame">
          <div className="aspect-[975/610]" />
          <p className="states-hint">&nbsp;</p>
        </div>
        <div className="states-controls reserve-controls" />
      </>
    ),
  },
};

/** Loads an interactive piece shortly before it scrolls into view. */
export function Demo({ name }: { name: keyof typeof demos }) {
  const holder = useRef<HTMLDivElement>(null);
  const [Loaded, setLoaded] = useState<ComponentType>();
  const [failed, setFailed] = useState(false);
  const { load, ...placeholder } = demos[name];

  useEffect(() => {
    if (!holder.current) return;
    let cancelled = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        load().then(
          (module) => !cancelled && setLoaded(() => module.default),
          () => !cancelled && setFailed(true),
        );
      },
      { rootMargin: "800px" },
    );
    observer.observe(holder.current);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [load]);

  return (
    <div
      ref={holder}
      className={[name === "state-map" && "states", !Loaded && "demo-pending"]
        .filter(Boolean)
        .join(" ")}
    >
      {Loaded ? <Loaded /> : <Placeholder failed={failed} {...placeholder} />}
    </div>
  );
}
