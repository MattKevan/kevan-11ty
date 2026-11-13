import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import tree from "../desktop/tree";
import { entryUrl, nodeRoutes } from "../desktop/urls";

const site = import.meta.env.SITE ?? "https://kevan.tv";

export const GET: APIRoute = async () => {
  const urls = new Set<string>([new URL("/", site).href]);

  for (const route of nodeRoutes(tree)) {
    urls.add(new URL(route.url, site).href);
    if (route.node.kind === "collection") {
      const entries = await getCollection(route.node.source as any);
      for (const entry of entries) {
        urls.add(new URL(entryUrl(tree, route.node, entry.id), site).href);
      }
    }
  }

  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...urls]
    .map((url) => `  <url><loc>${url}</loc></url>`)
    .join("\n")}\n</urlset>\n`;

  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
