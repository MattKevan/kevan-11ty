import { expect, test } from "vitest";
import { readFileSync } from "node:fs";

test("redirects map legacy sections to apps", () => {
  const body = readFileSync("dist/_redirects", "utf8");
  expect(body).toMatch(/^\/articles\/\*\s+\/apps\/news\/:splat\s+301/m);
  expect(body).toMatch(/^\/work\/\*\s+\/apps\/work\/:splat\s+301/m);
});

test("the legacy desktop page maps ids to paths", () => {
  const html = readFileSync("dist/desktop/index.html", "utf8");
  expect(html).toContain('"news":"/apps/news/"');
});

test("sitemap lists only apps routes", () => {
  const xml = readFileSync("dist/sitemap.xml", "utf8");
  expect(xml).toContain("/apps/news/");
  expect(xml).not.toContain("/windows/");
});

test("updates feed lists notified nodes", () => {
  const json = JSON.parse(readFileSync("dist/apps/updates.json", "utf8"));
  expect(json.news).toBeTruthy();
  expect(Array.isArray(json.news.slugs)).toBe(true);
});
