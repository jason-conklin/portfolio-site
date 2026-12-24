import { useEffect, useRef, type KeyboardEvent } from "react";

import { Icon } from "@/components/Icon";
import { Picture } from "@/components/Picture";
import { getMedia } from "@/content/media";
import type { Shot } from "@/content/projects";

interface LightboxProps {
  shots: readonly Shot[];
  index: number | null;
  onChange: (index: number | null) => void;
}

/** Full-screen images in a native dialog, which brings focus trapping and Escape with it. */
export function Lightbox({ shots, index, onChange }: LightboxProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const shot = index === null ? undefined : shots[index];

  useEffect(() => {
    if (index === null) dialog.current?.close();
    else if (!dialog.current?.open) dialog.current?.showModal();
  }, [index]);

  const media = shot && getMedia(shot.media);
  // Matches the media query for .lightbox-image--pans.
  const pans =
    media !== undefined &&
    media.width > media.height &&
    window.matchMedia("(max-width: 47.99rem) and (orientation: portrait)").matches;

  const step = (by: number) => {
    if (index !== null) onChange((index + by + shots.length) % shots.length);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    // Inside a panning image the arrow keys belong to the image.
    if ((event.target as Element).matches(".lightbox-image")) return;
    if (event.key === "ArrowRight") step(1);
    if (event.key === "ArrowLeft") step(-1);
  };

  return (
    // The dialog handles arrow keys for the buttons it contains.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={dialog}
      className="lightbox"
      aria-label="Image viewer"
      onClose={() => onChange(null)}
      onKeyDown={onKeyDown}
    >
      {shot && index !== null && (
        <div className="flex h-full flex-col">
          <div className="flex shrink-0 items-center justify-between px-gutter py-2">
            <p aria-live="polite">
              {index + 1} of {shots.length}
              <span className="sr-only">: {shot.caption}</span>
            </p>
            <div className="-mr-3 flex">
              {shots.length > 1 && (
                <>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label="Previous image"
                    onClick={() => step(-1)}
                  >
                    <Icon name="left" size={24} />
                  </button>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label="Next image"
                    onClick={() => step(1)}
                  >
                    <Icon name="right" size={24} />
                  </button>
                </>
              )}
              <button
                type="button"
                className="icon-button"
                aria-label="Close"
                onClick={() => onChange(null)}
              >
                <Icon name="close" size={24} />
              </button>
            </div>
          </div>
          <div
            key={shot.media}
            className={`lightbox-image ${pans ? "lightbox-image--pans" : ""}`}
            // It has to be reachable by keyboard to be panned with one.
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
            tabIndex={pans ? 0 : undefined}
            role={pans ? "group" : undefined}
            aria-label={pans ? "Image, scrolls sideways" : undefined}
          >
            <Picture
              key={shot.media}
              media={shot.media}
              alt={shot.alt}
              sizes={pans ? "230vw" : "100vw"}
            />
          </div>
          <p className="mx-auto max-w-prose shrink-0 px-gutter py-4 text-center">
            {shot.caption}
          </p>
        </div>
      )}
    </dialog>
  );
}
