import { expect, test } from "vitest";
import { shouldIntercept, type ClickInfo } from "../../src/scripts/link-rules";

const base: ClickInfo = {
  button: 0,
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  altKey: false,
  defaultPrevented: false,
  href: "https://kevan.tv/apps/news/",
  target: null,
  download: false,
  siteOrigin: "https://kevan.tv",
};

test("a plain left click on an apps link is intercepted", () => {
  expect(shouldIntercept(base)).toBe(true);
});

test.each([
  ["meta", { metaKey: true }],
  ["ctrl", { ctrlKey: true }],
  ["shift", { shiftKey: true }],
  ["alt", { altKey: true }],
  ["middle", { button: 1 }],
  ["prevented", { defaultPrevented: true }],
  ["target", { target: "_blank" }],
  ["download", { download: true }],
] as const)("%s clicks are not intercepted", (_name, patch) => {
  expect(shouldIntercept({ ...base, ...patch })).toBe(false);
});

test("off-site links are not intercepted", () => {
  expect(shouldIntercept({ ...base, href: "https://example.com/apps/news/" })).toBe(false);
});

test("non-app links are not intercepted", () => {
  expect(shouldIntercept({ ...base, href: "https://kevan.tv/about/" })).toBe(false);
});

test("a missing href is not intercepted", () => {
  expect(shouldIntercept({ ...base, href: null })).toBe(false);
});
