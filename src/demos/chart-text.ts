/** What the chart says before it has its data. Its frame wraps the same words. */
export const VIEWS = [
  ["raw", "Dollars"],
  ["indexed", "Change since 2005"],
] as const;
export type View = (typeof VIEWS)[number][0];

export const NAMES = [
  "California",
  "New Jersey",
  "New York",
  "Florida",
  "Texas",
] as const;
export type Name = (typeof NAMES)[number];

export const SIZE = { width: 720, height: 360 };

export const SOURCE =
  "U.S. Census Bureau, American Community Survey 1-year estimates, via statestats.us. Not adjusted for inflation. No standard estimate was published for 2020.";
