import { useEffect, useId, useRef, useState, type ReactNode } from "react";

interface SliderProps {
  label: string;
  /** What the handle's position means, shown beside the label and read out while dragging. */
  text: string;
  value: number;
  min?: number;
  max: number;
  step?: number;
  large?: boolean;
  onChange: (value: number) => void;
}

export function Slider({ label, text, large, onChange, ...range }: SliderProps) {
  const id = useId();
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4 font-medium">
        <label htmlFor={id}>{label}</label>
        <span aria-hidden="true" className={large ? "text-h3" : ""}>
          {text}
        </span>
      </div>
      <input
        id={id}
        type="range"
        className="range"
        min={0}
        aria-valuetext={text}
        onChange={(event) => onChange(event.target.valueAsNumber)}
        {...range}
      />
    </div>
  );
}

interface ChoicesProps<T extends string> {
  legend: string;
  options: readonly (readonly [value: T, label: string])[];
  value: T;
  onChange: (value: T) => void;
}

export function Choices<T extends string>({
  legend,
  options,
  value,
  onChange,
}: ChoicesProps<T>) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-2 font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-x-7">
        {options.map(([option, label]) => (
          <label key={option} className="choice">
            <input
              type="radio"
              name={name}
              checked={option === value}
              onChange={() => onChange(option)}
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Reads a result to screen readers once it has settled, not at every step of a drag. */
export function Announcement({ children }: { children: string }) {
  const [said, setSaid] = useState("");
  const first = useRef(children);

  useEffect(() => {
    if (first.current === children) return;
    first.current = "";
    const timer = setTimeout(() => setSaid(children), 700);
    return () => clearTimeout(timer);
  }, [children]);

  return (
    <p role="status" className="sr-only">
      {said}
    </p>
  );
}

/** Holds a demo's place until its code arrives, and explains itself if that never happens. */
export function Placeholder({
  failed,
  className,
  children,
}: {
  failed: boolean;
  className: string;
  children?: ReactNode;
}) {
  return (
    <div className={className}>
      {children}
      {failed && (
        <p>The interactive part didn&rsquo;t load. Reload the page to try again.</p>
      )}
      <noscript>
        <p>There is an interactive part here that needs JavaScript.</p>
      </noscript>
    </div>
  );
}
