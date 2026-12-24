import type { CSSProperties } from "react";

import type { Project } from "./projects";

/** Hands a project's colors to `.finish` and `.tint`, which pick the ones for the theme. */
export const projectColors = ({ color }: Pick<Project, "color">) =>
  ({
    "--mask": color.mask,
    "--accent-dark": color.dark,
    "--accent-light": color.light,
  }) as CSSProperties;
