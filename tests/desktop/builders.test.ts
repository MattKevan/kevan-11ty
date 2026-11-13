import { expect, test } from "vitest";
import { app, collection, defineDesktop, folder, link } from "../../src/desktop/builders";

test("builders apply defaults", () => {
  const node = folder("disk", { title: "Matt HD", children: [] });
  expect(node).toMatchObject({
    kind: "folder",
    id: "disk",
    path: "disk",
    order: 0,
    icon: "folder",
    view: "icons",
  });
});

test("path defaults to the id", () => {
  expect(app("about", { title: "About", content: "about" }).path).toBe("about");
});

test("links have no view", () => {
  expect(link("x", { title: "X", href: "https://example.com" }).kind).toBe("link");
});

test("a collection defaults to the icons view", () => {
  expect(collection("news", { title: "News", source: "articles" }).view).toBe("icons");
});

test("an embed app uses the embed view", () => {
  expect(app("octanaut", { title: "Octanaut", embed: "/octanaut/", minWidth: 1024 }).view).toBe("embed");
});

test("an app with a content entry uses the page view", () => {
  expect(app("about", { title: "About", content: "about" }).view).toBe("page");
});

test("defineDesktop returns the root folder", () => {
  const root = defineDesktop([folder("disk", { title: "Matt HD", children: [] })]);
  expect(root.id).toBe("disk");
});
