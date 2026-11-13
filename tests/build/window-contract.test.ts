import { expect, test } from "vitest";
import { readFileSync } from "node:fs";

test("an app page exposes the window contract", () => {
  const html = readFileSync("dist/apps/news/index.html", "utf8");
  expect(html).toContain('data-url="/apps/news/"');
  expect(html).toContain('data-view="reader"');
  expect(html).toContain('data-app="news"');
});

test("window controls meet the 24px target size", () => {
  const html = readFileSync("dist/apps/news/index.html", "utf8");
  expect(html).toContain('data-window-menu');
  expect((html.match(/class="[^"]*size-6[^"]*"/g) ?? []).length).toBeGreaterThanOrEqual(3);
});

test("folder icons select before they open", () => {
  const html = readFileSync("dist/apps/index.html", "utf8");
  expect(html).toContain("data-grid-item");
  expect(html).toMatch(/data-grid-item[^>]*data-selectable|data-selectable[^>]*data-grid-item/);
  expect(html).toContain("is-selected]:bg-black");
});
