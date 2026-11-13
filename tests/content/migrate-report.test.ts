import { expect, test } from "vitest";
import { findLiquid, isUndeclaredHtml } from "../../scripts/migrate-content.mjs";

test("liquid inside a fenced code block is documentation, not a bug", () => {
  expect(findLiquid("```\n{% raw %}<img src='{{ x }}' />\n```")).toBe(false);
});

test("liquid outside a code block is reported", () => {
  expect(findLiquid("<div>\n{% for i in (1..3) %}\n</div>")).toBe(true);
});

test("a raw html body without body_format is reported", () => {
  expect(isUndeclaredHtml({}, "<div class='grid'>x</div>")).toBe(true);
});

test("a raw html body with body_format html is accepted", () => {
  expect(isUndeclaredHtml({ body_format: "html" }, "<div>x</div>")).toBe(false);
});

test("markdown prose is not an html body", () => {
  expect(isUndeclaredHtml({}, "## Heading\n\nText")).toBe(false);
});
