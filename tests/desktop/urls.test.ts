import { expect, test } from "vitest";
import { app, collection, folder, link } from "../../src/desktop/builders";
import {
  assertNoRouteCollisions,
  entryUrl,
  nodeRoutes,
  nodeUrl,
  windowUrl,
} from "../../src/desktop/urls";

const root = folder("disk", {
  title: "Matt HD",
  path: "",
  children: [
    collection("news", { title: "News", source: "articles", view: "list" }),
    folder("tools", {
      title: "Tools",
      children: [app("octanaut", { title: "Octanaut", embed: "/octanaut/", minWidth: 1024 })],
    }),
    link("elsewhere", { title: "Elsewhere", href: "https://example.com" }),
  ],
});

test("node URLs are absolute and trailing-slashed", () => {
  expect(nodeUrl(root, root.children[0])).toBe("/apps/news/");
});

test("nested nodes accumulate path segments", () => {
  const tools = root.children[1] as any;
  expect(nodeUrl(root, tools.children[0])).toBe("/apps/tools/octanaut/");
});

test("window URLs mirror app URLs", () => {
  expect(windowUrl(root, root.children[0])).toBe("/windows/news/");
});

test("entry URLs nest under the node", () => {
  expect(entryUrl(root, root.children[0] as any, "hello")).toBe("/apps/news/hello/");
});

test("the root node is /apps/", () => {
  expect(nodeUrl(root, root)).toBe("/apps/");
  expect(windowUrl(root, root)).toBe("/windows/");
});

test("routes skip link nodes", () => {
  expect(nodeRoutes(root).map((r) => r.url)).toEqual([
    "/apps/",
    "/apps/news/",
    "/apps/tools/",
    "/apps/tools/octanaut/",
  ]);
});

test("crumbs start at the root", () => {
  const route = nodeRoutes(root).find((r) => r.url === "/apps/tools/octanaut/")!;
  expect(route.crumbs.map((c) => c.title)).toEqual(["Matt HD", "Tools", "Octanaut"]);
});

test("two entries with the same slug collide", () => {
  const routes = nodeRoutes(root);
  expect(() => assertNoRouteCollisions(routes, { news: ["hello", "hello"] })).toThrow(/hello/);
});

test("a clean tree passes", () => {
  expect(() => assertNoRouteCollisions(nodeRoutes(root), { news: ["hello"] })).not.toThrow();
});
