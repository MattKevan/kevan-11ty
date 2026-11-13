import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import tree from "../../desktop/tree";
import { flattenTree } from "../../desktop/urls";

export const GET: APIRoute = async () => {
  const updates: Record<string, { latest: string | null; slugs: string[] }> = {};

  for (const { node } of flattenTree(tree)) {
    if (node.kind !== "collection" || !node.notify) continue;
    const entries = await getCollection(node.source as any);
    const dated = entries
      .map((entry: any) => ({ slug: entry.id, date: entry.data.date as Date | undefined }))
      .sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0));
    updates[node.id] = {
      latest: dated[0]?.date?.toISOString() ?? null,
      slugs: dated.map((entry) => entry.slug),
    };
  }

  return new Response(JSON.stringify(updates, null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
};
