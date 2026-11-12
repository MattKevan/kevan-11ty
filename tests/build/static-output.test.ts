import { expect, test } from "vitest";
import { existsSync, readFileSync } from "node:fs";

test("build is static and contains an article page", () => {
  expect(existsSync("dist/_worker.js")).toBe(false);
  expect(existsSync("dist/server")).toBe(false);
  const html = readFileSync("dist/index.html", "utf8");
  expect(html).toContain("<h1");
});
