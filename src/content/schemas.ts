import { z } from "zod";

/**
 * Plain Zod schemas for every content collection.
 *
 * They live outside `content.config.ts` because that file imports
 * `astro:content`, which is a virtual module and cannot be loaded by Vitest.
 * Tests and the Decap drift check import from here; the Astro config imports
 * from here too, so there is still one definition.
 */

const stringList = z.preprocess((value) => {
  if (value === undefined || value === null || value === "") return [];
  if (Array.isArray(value)) return value.map(String);
  return [String(value)];
}, z.array(z.string()));

const flag = z.preprocess((value) => {
  if (typeof value === "string") {
    return value.toLowerCase() === "true" || value === "1";
  }
  if (typeof value === "number") return value !== 0;
  return value;
}, z.boolean());

const base = z
  .object({
    title: z.string(),
    description: z.string().default(""),
    date: z.coerce.date().optional(),
    image: z.string().nullable().optional(),
    banner: z.string().nullable().optional(),
    cover: z.string().nullable().optional(),
    logo: z.string().nullable().optional(),
    tags: stringList.default([]),
    categories: stringList.default([]),
    featured: flag.default(false),
    published: z.boolean().optional(),
    link: z.string().nullable().optional(),
    layout: z.string().optional(),
    type: z.string().optional(),
    status: z.string().optional(),
    theme: z.string().optional(),
    text: z.string().optional(),
    width: z.union([z.string(), z.number()]).optional(),
    weight: z.number().optional(),
    gallery_images: z
      .array(z.union([z.string(), z.object({ gallery: z.string() })]))
      .optional(),
    slides: z.array(z.unknown()).optional(),
    body_format: z.enum(["markdown", "html"]).default("markdown"),
  })
  .strict();

export const articleSchema = base.extend({
  author: z.string().optional(),
});

export const workSchema = base;

export const projectSchema = base;

export const artworkSchema = base;

export const pageSchema = base.extend({
  author: z.string().optional(),
  permalink: z.string().optional(),
  eleventyExcludeFromCollections: z.boolean().optional(),
});

export type ArticleData = z.infer<typeof articleSchema>;
export type PageData = z.infer<typeof pageSchema>;
