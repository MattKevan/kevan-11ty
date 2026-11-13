import { expect, test } from "vitest";
import { load } from "js-yaml";
import { readFileSync } from "node:fs";
import {
  articleSchema,
  artworkSchema,
  pageSchema,
  projectSchema,
  workSchema,
} from "../../src/content/schemas";

const schemas: Record<string, any> = {
  articles: articleSchema,
  work: workSchema,
  projects: projectSchema,
  artwork: artworkSchema,
  pages: pageSchema,
};

function sample(field: any): unknown {
  switch (field.widget) {
    case "boolean":
      return false;
    case "list":
      return [];
    case "datetime":
    case "date":
      return "2020-01-01";
    case "number":
      return 1;
    case "select":
      return field.options?.[0] ?? "markdown";
    case "image":
      return "/uploads/x.jpg";
    default:
      return "x";
  }
}

test("every decap field is accepted by the astro schema", () => {
  const config: any = load(readFileSync("public/admin/config.yml", "utf8"));
  for (const decap of config.collections) {
    const schema = schemas[decap.name];
    expect(schema, `no astro schema for ${decap.name}`).toBeTruthy();
    for (const field of decap.fields) {
      if (field.name === "body") continue;
      const result = schema.safeParse({ title: "x", [field.name]: sample(field) });
      expect(result.success, `${decap.name}.${field.name}`).toBe(true);
    }
  }
});
