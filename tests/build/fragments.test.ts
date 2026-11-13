import { expect, test } from "vitest";
import { readFileSync } from "node:fs";

test("a fragment contains the window and not the shell", () => {
  const html = readFileSync("dist/windows/news/index.html", "utf8");
  expect(html).toContain("data-window");
  expect(html).toContain('name="robots" content="noindex"');
  expect(html).not.toContain("<nav");
  expect(html).not.toContain("site-header");
});
