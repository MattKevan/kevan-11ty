import { expect, test } from "vitest";
import { renderBody } from "../../src/lib/body";

test("html bodies are not run through markdown", () => {
  expect(renderBody("<p>a &amp; b</p>", "html")).toBe("<p>a &amp; b</p>");
});

test("markdown bodies are converted", () => {
  expect(renderBody("## Hi", "markdown")).toContain("<h2>Hi</h2>");
});

test("markdown keeps inline html", () => {
  expect(renderBody("A <a href=\"/x\">link</a>", "markdown")).toContain('<a href="/x">link</a>');
});
