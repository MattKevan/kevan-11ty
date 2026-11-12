import { expect, test } from "vitest";
import { pageBody } from "../../src/lib/content";

test("body_format html is passed through", () => {
  const result = pageBody({ body: "<p>hi</p>", data: { body_format: "html" } });
  expect(result).toEqual({ body: "<p>hi</p>", format: "html" });
});

test("missing body_format defaults to markdown", () => {
  const result = pageBody({ body: "## hi", data: {} });
  expect(result).toEqual({ body: "## hi", format: "markdown" });
});

test("a missing body is an empty string", () => {
  expect(pageBody({ data: {} })).toEqual({ body: "", format: "markdown" });
});
