import type { IconName } from "./types";

export const ICONS: readonly IconName[] = [
  "disk",
  "folder",
  "doc",
  "readme",
  "about",
  "app",
  "news",
];

export const isIconName = (value: string): value is IconName =>
  (ICONS as readonly string[]).includes(value);
