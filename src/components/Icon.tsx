const paths = {
  external: "M7 17 17 7M8 7h9v9",
  right: "M4 12h16M13 5l7 7-7 7",
  left: "M20 12H4M11 5l-7 7 7 7",
  down: "M12 4v14M5 12l7 7 7-7M4 22h16",
  close: "M5 5l14 14M19 5 5 19",
  up: "M12 20V4M5 11l7-7 7 7",
  mail: "M3 5h18v14H3zM3 6l9 7 9-7",
  menu: "M3 8h18M3 16h18",
  check: "M4 13l5 5L20 6",
  chevron: "M5 9l7 7 7-7",
  pause: "M8 5v14M16 5v14",
  play: "M7 4.5v15l12-7.5z",
  minus: "M5 12h14",
  plus: "M5 12h14M12 5v14",
  copy: "M9 9h11v11H9zM15 9V4H4v11h5",
  sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M19.4 4.6l-2.1 2.1M6.7 17.3l-2.1 2.1",
  moon: "M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z",
} as const;

export type IconName = keyof typeof paths;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      aria-hidden="true"
      className={`icon-${name} shrink-0`}
    >
      <path d={paths[name]} />
    </svg>
  );
}
