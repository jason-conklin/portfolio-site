import type { ReactNode } from "react";

import { Picture } from "@/components/Picture";
import type { MediaName } from "@/content/media";

interface WindowProps {
  /** What is on the screen. */
  label: string;
  /** Printed at the other end of the bar, e.g. the address of a live product. */
  detail?: string;
  className?: string;
  children: ReactNode;
}

/** The frame every desktop screenshot is mounted in. */
export function Window({ label, detail, className = "", children }: WindowProps) {
  return (
    <div className={`window ${className}`}>
      <div className="window-bar label" aria-hidden="true">
        <span>{label}</span>
        {detail && <span>{detail}</span>}
      </div>
      <div className="window-screen">{children}</div>
    </div>
  );
}

export function Phone({
  media,
  alt,
  sizes,
}: {
  media: MediaName;
  alt: string;
  sizes: string;
}) {
  return (
    <div className="phone">
      <Picture media={media} alt={alt} sizes={sizes} />
    </div>
  );
}
