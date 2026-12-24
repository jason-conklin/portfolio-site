import type { SVGProps } from "react";

function LetterJ(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 215 395" aria-hidden="true" {...props}>
      <path d="M116 0H215V351A44 44 0 0 1 171 395H0V242H58V334H157V61H116Z" />
    </svg>
  );
}

function LetterC(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 222 395" aria-hidden="true" {...props}>
      <path d="M222 0H44A44 44 0 0 0 0 44V351A44 44 0 0 0 44 395H222V334H57V61H222Z" />
    </svg>
  );
}

/** The JC monogram, solid. The board draws the same letters as traces (src/board/plans.ts). */
export function Mark() {
  return (
    <span className="mark gap-[0.055em]" aria-hidden="true">
      <LetterJ />
      <LetterC />
    </span>
  );
}
