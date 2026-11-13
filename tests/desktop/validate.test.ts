import { expect, test } from "vitest";
import { app, collection, folder, link } from "../../src/desktop/builders";
import { validateTree, assertValidTree } from "../../src/desktop/validate";

const ctx = { collections: ["articles"], reserved: ["admin", "feed.xml"] };
const codes = (root: any) => validateTree(root, ctx).map((p) => p.code);

test("duplicate ids", () => {
  const root = folder("root", {
    title: "R",
    children: [
      folder("a", { title: "A", children: [] }),
      folder("a", { title: "B", children: [] }),
    ],
  });
  expect(codes(root)).toContain("duplicate-id");
});

test("duplicate paths", () => {
  const root = folder("root", {
    title: "R",
    children: [
      folder("a", { title: "A", path: "same", children: [] }),
      folder("b", { title: "B", path: "same", children: [] }),
    ],
  });
  expect(codes(root)).toContain("duplicate-path");
});

test("icon outside the registry", () => {
  const root = folder("root", {
    title: "R",
    children: [folder("a", { title: "A", icon: "unicorn" as any, children: [] })],
  });
  expect(codes(root)).toContain("unknown-icon");
});

test("app with two sources", () => {
  const root = folder("root", {
    title: "R",
    children: [app("a", { title: "A", content: "x", component: "Y" })],
  });
  expect(codes(root)).toContain("app-source-count");
});

test("app with no source", () => {
  const root = folder("root", { title: "R", children: [app("a", { title: "A" })] });
  expect(codes(root)).toContain("app-source-count");
});

test("non-slug path names the node", () => {
  const root = folder("root", {
    title: "R",
    children: [folder("Case Studies", { title: "C", children: [] })],
  });
  const problems = validateTree(root, ctx);
  expect(problems[0]).toMatchObject({ code: "invalid-slug", nodeId: "Case Studies" });
});

test("a reserved path segment fails", () => {
  const root = folder("root", { title: "R", children: [folder("admin", { title: "A", children: [] })] });
  expect(codes(root)).toContain("reserved-path");
});

test("an unknown collection fails", () => {
  const root = folder("root", {
    title: "R",
    children: [collection("n", { title: "N", source: "podcasts" as any })],
  });
  expect(codes(root)).toContain("unknown-collection");
});

test("an embed needs a minimum width", () => {
  const root = folder("root", {
    title: "R",
    children: [app("o", { title: "O", embed: "/octanaut/" })],
  });
  expect(codes(root)).toContain("embed-missing-min-width");
});

test("an off-site embed fails", () => {
  const root = folder("root", {
    title: "R",
    children: [app("o", { title: "O", embed: "https://example.com/x/", minWidth: 800 })],
  });
  expect(codes(root)).toContain("embed-not-same-origin");
});

test("duplicate order values at one level fail", () => {
  const root = folder("root", {
    title: "R",
    children: [
      folder("a", { title: "A", order: 1, children: [] }),
      folder("b", { title: "B", order: 1, children: [] }),
    ],
  });
  expect(codes(root)).toContain("duplicate-order");
});

test("a link with a view fails", () => {
  const root = folder("root", {
    title: "R",
    children: [{ ...link("x", { title: "X", href: "https://example.com" }), view: "page" } as any],
  });
  expect(codes(root)).toContain("link-with-view");
});

test("a valid tree has no problems", () => {
  const root = folder("root", {
    title: "R",
    children: [collection("n", { title: "N", source: "articles" })],
  });
  expect(validateTree(root, ctx)).toEqual([]);
});

test("assertValidTree throws and names the node", () => {
  const root = folder("root", { title: "R", children: [folder("admin", { title: "A", children: [] })] });
  expect(() => assertValidTree(root, ctx)).toThrow(/admin/);
});
