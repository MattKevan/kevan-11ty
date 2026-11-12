import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import {
  articleSchema,
  artworkSchema,
  pageSchema,
  projectSchema,
  workSchema,
} from "./content/schemas";

const collection = (name: string, schema: Parameters<typeof defineCollection>[0]["schema"]) =>
  defineCollection({
    loader: glob({ pattern: "**/*.md", base: `./src/content/${name}` }),
    schema,
  });

export const collections = {
  articles: collection("articles", articleSchema),
  work: collection("work", workSchema),
  projects: collection("projects", projectSchema),
  artwork: collection("artwork", artworkSchema),
  pages: collection("pages", pageSchema),
};
