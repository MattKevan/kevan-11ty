import { expect, test } from "vitest";
import { articleSchema } from "../../src/content/schemas";

test("article schema requires a title and defaults body_format to markdown", () => {
  const result = articleSchema.safeParse({ title: "A post" });
  expect(result.success).toBe(true);
  if (result.success) expect(result.data.body_format).toBe("markdown");
});

test("unknown front matter fails instead of being dropped", () => {
  const result = articleSchema.safeParse({ title: "A", slugish: 1 });
  expect(result.success).toBe(false);
});

test("a single tag is normalised to a list", () => {
  const result = articleSchema.safeParse({ title: "A", tags: "Draft" });
  expect(result.success).toBe(true);
  if (result.success) expect(result.data.tags).toEqual(["Draft"]);
});

test("the string 'true' is a featured flag", () => {
  const result = articleSchema.safeParse({ title: "A", featured: "true" });
  expect(result.success).toBe(true);
  if (result.success) expect(result.data.featured).toBe(true);
});
