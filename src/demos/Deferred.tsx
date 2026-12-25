import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";

interface DeferredProps {
  /** Has to be the same function on every render. */
  load: () => Promise<{ default: ComponentType }>;
  className?: string;
  /** Takes up the room of what is coming, at every width, so that the page doesn't move. */
  children: ReactNode;
}

/** Loads an interactive piece shortly before it scrolls into view. */
export function Deferred({ load, className = "", children }: DeferredProps) {
  const holder = useRef<HTMLDivElement>(null);
  const [Loaded, setLoaded] = useState<ComponentType>();
  const [failed, setFailed] = useState(false);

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
    <div ref={holder} className={`${className} ${Loaded ? "" : "demo-pending"}`}>
      {Loaded ? (
        <Loaded />
      ) : (
        <>
          {children}
          {failed && (
            <p className="demo-message">
              The interactive part didn&rsquo;t load. Reload the page to try again.
            </p>
          )}
          <NeedsScript className="demo-message" />
        </>
      )}
    </div>
  );
}

export function NeedsScript({ className }: { className?: string }) {
  return (
    <noscript>
      <p className={className}>
        There is an interactive part here that needs JavaScript.
      </p>
    </noscript>
  );
}
