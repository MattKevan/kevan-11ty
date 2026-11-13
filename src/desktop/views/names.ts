import type { ViewName } from "../types";

/** Registered view names. Kept free of .astro imports so Vitest can read it. */
export const VIEW_NAMES: readonly ViewName[] = [
  "icons",
  "list",
  "reader",
  "page",
  "embed",
];
