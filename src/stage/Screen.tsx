import { useEffect, useRef, useState } from "react";

import { Picture } from "@/components/Picture";
import type { MediaName } from "@/content/media";

const RETRY_MS = [1500, 5000, 15000];

interface ScreenProps {
  media: MediaName;
  sizes: string;
  /** Load before anything else. For the one screen that is there when the page opens. */
  priority?: boolean;
  /** Stands in while the screenshot can't be loaded. */
  mark: MediaName;
  /** Called once the screenshot can be drawn, or is given up on. */
  onSettled: () => void;
}

/**
 * A screenshot that recovers. A request can fail while everything else on the page is fine,
 * for example when the site is being replaced, and browsers don't ask for a failed image again.
 */
export function Screen({ media, sizes, priority, mark, onSettled }: ScreenProps) {
  const box = useRef<HTMLDivElement>(null);
  const settled = useRef(onSettled);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    settled.current = onSettled;
  });

  useEffect(() => {
    const image = box.current?.querySelector("img");
    if (!image) return;
    let current = true;
    let timer = 0;
    const onLoad = () => {
      void image
        .decode()
        .catch(() => {})
        .then(() => current && settled.current());
    };
    const onError = () => {
      setFailed(true);
      if (attempt === RETRY_MS.length) return settled.current();
      timer = window.setTimeout(() => {
        setFailed(false);
        setAttempt(attempt + 1);
      }, RETRY_MS[attempt]);
    };
    // It may have finished before the page came to life.
    if (image.complete && image.currentSrc) (image.naturalWidth ? onLoad : onError)();
    image.addEventListener("load", onLoad);
    image.addEventListener("error", onError);
    return () => {
      current = false;
      window.clearTimeout(timer);
      image.removeEventListener("load", onLoad);
      image.removeEventListener("error", onError);
    };
  }, [attempt]);

  return (
    <div ref={box} className="stage-image" data-failed={failed || undefined}>
      {failed ? (
        <Picture media={mark} alt="" sizes="64px" />
      ) : (
        <Picture key={attempt} media={media} alt="" sizes={sizes} priority={priority} />
      )}
    </div>
  );
}
