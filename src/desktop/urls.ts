import type { DesktopNode, FolderNode, SupportedNode } from "./types";

export type NodeRoute = {
  node: SupportedNode;
  url: string;
  windowUrl: string;
  crumbs: Array<{ title: string; url: string }>;
};

type Visit = {
  node: DesktopNode;
  segments: string[];
  ancestry: DesktopNode[];
};

/** Depth-first walk in tree order, carrying the path segments to each node. */
export function flattenTree(root: FolderNode): Visit[] {
  const visits: Visit[] = [];
  const walk = (node: DesktopNode, segments: string[], ancestry: DesktopNode[]) => {
    const nextSegments = node.path ? [...segments, node.path] : segments;
    visits.push({ node, segments: nextSegments, ancestry: [...ancestry, node] });
    if (node.kind === "folder") {
      for (const child of node.children) walk(child, nextSegments, [...ancestry, node]);
    }
  };
  walk(root, [], []);
  return visits;
}

const segmentsFor = (root: FolderNode, node: DesktopNode): string[] => {
  const visit = flattenTree(root).find((item) => item.node === node);
  if (!visit) throw new Error(`Node ${node.id} is not in this tree`);
  return visit.segments;
};

const appsUrl = (segments: string[]) => `/apps/${segments.map((s) => `${s}/`).join("")}`;

export const nodeUrl = (root: FolderNode, node: DesktopNode): string =>
  appsUrl(segmentsFor(root, node));

export const windowUrl = (root: FolderNode, node: DesktopNode): string =>
  appsUrl(segmentsFor(root, node)).replace(/^\/apps/, "/windows");

export const entryUrl = (root: FolderNode, node: DesktopNode, slug: string): string =>
  `${nodeUrl(root, node)}${slug}/`;

export const entryWindowUrl = (root: FolderNode, node: DesktopNode, slug: string): string =>
  `${windowUrl(root, node)}${slug}/`;

/** Every node that owns a URL, in tree order, with breadcrumbs. */
export function nodeRoutes(root: FolderNode): NodeRoute[] {
  const visits = flattenTree(root);
  const crumbsFor = (ancestry: DesktopNode[]) => {
    const crumbs: Array<{ title: string; url: string }> = [];
    for (const ancestor of ancestry) {
      const visit = visits.find((item) => item.node === ancestor);
      if (!visit) continue;
      crumbs.push({
        title: ancestor.title,
        url: appsUrl(visit.segments),
      });
    }
    return crumbs;
  };

  return visits
    .filter((visit): visit is Visit & { node: SupportedNode } => visit.node.kind !== "link")
    .map((visit) => ({
      node: visit.node,
      url: appsUrl(visit.segments),
      windowUrl: appsUrl(visit.segments).replace(/^\/apps/, "/windows"),
      crumbs: crumbsFor(visit.ancestry),
    }));
}

/**
 * Fail when two routes would render to the same file. `entrySlugs` maps a
 * collection node id to the slugs in its content collection.
 */
export function assertNoRouteCollisions(
  routes: NodeRoute[],
  entrySlugs: Record<string, string[]>,
): void {
  const seen = new Map<string, string>();
  for (const route of routes) {
    const existing = seen.get(route.url);
    if (existing) {
      throw new Error(`Route collision at ${route.url}: ${existing} and ${route.node.id}`);
    }
    seen.set(route.url, route.node.id);
  }

  const entryOwners = new Map<string, string>();
  for (const route of routes) {
    if (route.node.kind !== "collection") continue;
    for (const slug of entrySlugs[route.node.id] ?? []) {
      const url = `${route.url}${slug}/`;
      const nodeOwner = seen.get(url);
      if (nodeOwner) {
        throw new Error(`Collection entry "${slug}" collides with node ${nodeOwner} at ${url}`);
      }
      const entryOwner = entryOwners.get(url);
      if (entryOwner) {
        throw new Error(`Collection entry "${slug}" is a duplicate at ${url}`);
      }
      entryOwners.set(url, slug);
    }
  }
}
