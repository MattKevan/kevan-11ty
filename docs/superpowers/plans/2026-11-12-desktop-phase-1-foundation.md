# Desktop Phase 1 (Foundation) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the site to a static, Decap-editable content build driven by one typed desktop tree, with derived routes, redirects, sitemap and feeds, and no window behaviour yet.

**Architecture:** Astro static output reads Markdown from `src/content/` through content collections. `src/desktop/tree.ts` is the single source of truth; a catch-all route and a shell-free fragment route are both generated from it, so every node has an indexable page and a window fragment. Build-time validation fails the build on structural errors.

**Tech Stack:** Astro 7 (static), TypeScript, Vitest, `marked` (already a dependency), Decap CMS (static config), Cloudflare Pages (`_redirects`).

**Spec:** `docs/superpowers/specs/2026-11-12-desktop-apps-design.md`

## Global Constraints

- `output: "static"`, no adapter, no database, no `@astrojs/node` or `@astrojs/cloudflare`.
- `trailingSlash: "always"` and directory build format. Canonical URLs end in `/`.
- No React, no htmx, no UI framework in shipped JavaScript.
- Content is Markdown with front matter in `src/content/{articles,work,projects,artwork,pages}/`.
- Body format is explicit: `body_format: markdown` (default) or `html`. Never inferred at render time.
- Every page has exactly one `<h1>`: the node title, or the collection entry title.
- The tree is the only place a route, sitemap entry, redirect or desktop icon is declared.
- The build fails, with the node id in the message, on any problem listed in spec 5.5.
- Target WCAG 2.2 AA. All navigation is real `<a href>`.
- Work happens on `main`. Run `npm test && npm run build` before each commit.

## Review Focus

- **Non-slug ids and paths.** A node `id` or `path` with capitals, spaces or underscores must fail the build with a message naming the node, not produce a broken URL. Tested in Task 6.
- **Sibling collisions.** A collection entry slug that equals a sibling node's path must fail, because both would render at the same URL. Tested in Task 7.
- **Undeclared HTML bodies.** A file whose body is raw HTML but which omits `body_format: html` must be reported by the migration script and must render as Markdown. Tested in Task 4.
- **Decap drift.** A field enabled in `public/admin/config.yml` but missing from the Astro schema must fail a test, so an editor cannot commit a file that breaks the build. Tested in Task 11.
- **Redirect chains.** A legacy URL whose target is itself a redirect must fail the checker. Tested in Task 12.

---

### Task 1: Test harness

**Files:**
- Create: `vitest.config.ts`, `tests/smoke.test.ts`
- Modify: `package.json`

**Interfaces:**
- Produces: `npm test` runs Vitest in `tests/**/*.test.ts`.

- [ ] **Step 1: Install Vitest**

Run: `npm install -D vitest`
Expected: `vitest` in `devDependencies`.

- [ ] **Step 2: Add the config and script**

`vitest.config.ts` exports `defineConfig({ test: { include: ["tests/**/*.test.ts"] } })`. Add `"test": "vitest run"` and `"test:watch": "vitest"` to `package.json` scripts.

- [ ] **Step 3: Write the smoke test**

```ts
import { expect, test } from "vitest";
test("harness runs", () => expect(1 + 1).toBe(2));
```

- [ ] **Step 4: Run it**

Run: `npm test`
Expected: 1 passed.

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json vitest.config.ts tests/smoke.test.ts
git commit -m "test: add vitest harness"
```

---

### Task 2: Content collections and schemas

**Files:**
- Create: `src/content.config.ts`, `src/content/schemas.ts`, `scripts/migrate-content.mjs`
- Move: `src/articles/*` → `src/content/articles/`, `src/work/*` → `src/content/work/`, `src/projects/*` → `src/content/projects/`, `src/artwork/*` → `src/content/artwork/`, `src/content-source/pages/*` → `src/content/pages/`
- Test: `tests/content/schema.test.ts`

**Interfaces:**
- Produces: collections `articles`, `work`, `projects`, `artwork`, `pages`; every entry exposes `id`, `data` and `body`.
- Produces: `articleSchema`, `workSchema`, `projectSchema`, `artworkSchema`, `pageSchema` from `src/content/schemas.ts`, importable in tests without the `astro:content` virtual module.
- Produces: `pageBody(entry) => { body: string; format: "markdown" | "html" }` from `src/lib/content.ts`.

- [ ] **Step 1: Move the files**

Install `zod` explicitly (`npm install zod`) so tests can import it directly. Run `git mv` for the four content directories and `src/content-source/pages`. Rename every `src/content/artwork/*.html` to `.md`. Run `npm run emdash:migrate` first if any content is still only in the database, then delete the script.

- [ ] **Step 2: Write the failing schema test**

```ts
import { expect, test } from "vitest";
import { articleSchema } from "../src/content/schemas";

test("article schema requires a title and defaults body_format to markdown", () => {
  const result = articleSchema.safeParse({ title: "A post" });
  expect(result.success).toBe(true);
  if (result.success) expect(result.data.body_format).toBe("markdown");
});

test("unknown front matter fails instead of being dropped", () => {
  const result = articleSchema.safeParse({ title: "A", slugish: 1 });
  expect(result.success).toBe(false);
});
```

- [ ] **Step 3: Run it and confirm failure**

Run: `npx vitest run tests/content/schema.test.ts`
Expected: FAIL, cannot resolve `../src/content/schemas`.

- [ ] **Step 4: Implement `src/content/schemas.ts`, then wire `src/content.config.ts`**

`schemas.ts` imports only `zod`, so it is testable outside Astro. Shared base schema with `title: z.string()`, `description: z.string().default("")`, `date: z.coerce.date().optional()`, `image` and `banner` as `z.string().nullable().optional()`, `tags` and `categories` as `z.array(z.string()).default([])`, `featured: z.coerce.boolean().default(false)`, `link: z.string().optional()`, `logo`, `layout`, `status`, `text`, `theme`, `width`, `weight`, `gallery_images`, `slides`, and `body_format: z.enum(["markdown", "html"]).default("markdown")`. Each collection schema extends the base with its own fields (`articles` adds `author`). Keep the default `.strict()` object so unknown keys fail.

`src/content.config.ts` imports `defineCollection` from `astro:content` and the schemas, and gives each collection `loader: glob({ pattern: "**/*.md", base: "./src/content/<name>" })` and `schema`.

- [ ] **Step 5: Run the schema tests, then the build**

Run: `npm test && npm run build`
Expected: tests pass. The build fails listing every real file whose front matter does not fit; fix those files by mapping fields into the schema, never by widening it silently.

- [ ] **Step 6: Add `pageBody`**

Export from `src/lib/content.ts`:

```ts
export function pageBody(entry: { body?: string; data: EntryData }): { body: string; format: "markdown" | "html" }
```

It returns `entry.body ?? ""` and `entry.data.body_format === "html" ? "html" : "markdown"`.

- [ ] **Step 7: Commit**

```bash
git add -A src/content src/content.config.ts src/lib/content.ts scripts/migrate-content.mjs tests/content
git commit -m "feat: move content to astro collections"
```

---

### Task 3: Static output, EmDash removal, pages on collections

**Files:**
- Modify: `astro.config.mjs`, `package.json`, `src/layouts/BaseLayout.astro`, `src/styles/main.css`
- Modify: `src/pages/index.astro`, `src/pages/about.astro`, `src/pages/[slug].astro`, `src/pages/404.astro`, `src/pages/feed.xml.ts`
- Modify: `src/pages/articles/index.astro`, `src/pages/articles/[slug].astro`, `src/pages/work/index.astro`, `src/pages/work/[slug].astro`, `src/pages/projects/index.astro`, `src/pages/projects/[slug].astro`, `src/pages/artwork/index.astro`, `src/pages/artwork/[slug].astro`
- Delete: `astro.config.local.mjs`, `wrangler.jsonc`, `wrangler.preview.jsonc`, `.wrangler/`, `emdash-env.d.ts`, `src/live.config.ts`, `.emdash/`, `data*.db*`
- Test: `tests/build/static-output.test.ts`

**Interfaces:**
- Consumes: `getCollection`, `getEntry` from `astro:content`; `pageBody` from Task 2.
- Produces: a static `dist/` with no `wrangler` output and no server entry point.

- [ ] **Step 1: Switch the config**

`astro.config.mjs`: `output: "static"`, `trailingSlash: "always"`, `build: { format: "directory" }`, integrations only `[react()]` removed and `emdash()` removed. Keep `site` and the Tailwind Vite plugin.

- [ ] **Step 2: Replace data access page by page**

Replace `getEmDashCollection(name)` with `getCollection(name)` and `getEmDashEntry("pages", slug)` with `getEntry("pages", slug)`. Replace `entry.slug` with `entry.id`. Replace `emdash/ui`'s `Image` with `<img src={imageUrl(...)} loading={priority ? "eager" : "lazy"}>`. Feed `ContentBody` from `pageBody(entry)`.

- [ ] **Step 3: Remove the dead integrations**

Delete the files listed above and the `emdash`, `@emdash-cms/cloudflare`, `@astrojs/cloudflare`, `@astrojs/node`, `emdash:*` script lines. Remove the htmx script from `BaseLayout.astro` and the `.htmx-request` rules from `main.css`.

- [ ] **Step 4: Write the failing output test**

```ts
import { expect, test } from "vitest";
import { existsSync, readFileSync } from "node:fs";

test("build is static and contains an article page", () => {
  expect(existsSync("dist/_worker.js")).toBe(false);
  expect(existsSync("dist/server")).toBe(false);
  const html = readFileSync("dist/index.html", "utf8");
  expect(html).toContain("<h1");
});
```

- [ ] **Step 5: Run the build and the test**

Run: `npm run build && npm test`
Expected: build succeeds; test passes.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: static output and emdash removal"
```

---

### Task 4: Bodies and media

**Files:**
- Modify: `src/components/ContentBody.astro`, `scripts/migrate-content.mjs`
- Move: `uploads/` → `public/uploads/`
- Test: `tests/content/body-format.test.ts`

**Interfaces:**
- Consumes: `pageBody` from Task 2.
- Produces: `ContentBody` props `{ body: string; format: "markdown" | "html" }`.

- [ ] **Step 1: Write the failing test**

```ts
import { expect, test } from "vitest";
import { renderBody } from "../src/lib/body";

test("html bodies are not run through markdown", () => {
  expect(renderBody("<p>a &amp; b</p>", "html")).toBe("<p>a &amp; b</p>");
});
test("markdown bodies are converted", () => {
  expect(renderBody("## Hi", "markdown")).toContain("<h2>Hi</h2>");
});
```

- [ ] **Step 2: Run it and confirm failure**

Run: `npx vitest run tests/content/body-format.test.ts`
Expected: FAIL, cannot resolve `../src/lib/body`.

- [ ] **Step 3: Implement `renderBody(body: string, format: "markdown" | "html"): string`**

New file `src/lib/body.ts`. For `html`, return the input unchanged. For `markdown`, `marked.parse(body, { breaks: true, gfm: true })`. `ContentBody.astro` calls it and keeps `set:html`.

- [ ] **Step 4: Report undeclared HTML and Liquid**

In `scripts/migrate-content.mjs`, scan every file in `src/content/`. Print `HTML-BODY <path>` when the body's first non-empty line starts with `<div`, `<p`, `<figure`, `<img` or `<section` and `body_format` is not `html`. Print `LIQUID <path>` for any `{%` or `{{` in the body. Exit non-zero when either list is non-empty.

- [ ] **Step 5: Fix the reported files**

Set `body_format: html` on every reported HTML body. For the Liquid tags in `src/content/artwork/black-and-white.md`, replace the loop with the 24 explicit `<img>` tags it was meant to produce. Record any page you cannot fix in the commit message rather than leaving a silent `LIQUID` report.

- [ ] **Step 6: Move media and rewrite EmDash URLs**

Run `git mv uploads public/uploads`, then replace `/_emdash/api/media/file/` with `/uploads/` in `src/content/`. Assert with `grep -r "/_emdash/" src/content` returning nothing.

- [ ] **Step 7: Run tests and commit**

Run: `npm test && npm run build`
Expected: pass.

```bash
git add -A
git commit -m "feat: explicit body formats and media move"
```

---

### Task 5: Tree types and builders

**Files:**
- Create: `src/desktop/types.ts`, `src/desktop/builders.ts`
- Test: `tests/desktop/builders.test.ts`

**Interfaces:**
- Produces: `DesktopNode`, `FolderNode`, `CollectionNode`, `AppNode`, `LinkNode`, `IconName`, `ViewName`, `CollectionName`.
- Produces: `folder(id, options)`, `collection(id, options)`, `app(id, options)`, `link(id, options)`, `defineDesktop(nodes)`.

- [ ] **Step 1: Write the failing test**

```ts
import { expect, test } from "vitest";
import { app, collection, folder, link } from "../src/desktop/builders";

test("builders apply defaults", () => {
  const node = folder("disk", { title: "Matt HD", children: [] });
  expect(node).toMatchObject({ kind: "folder", id: "disk", path: "disk", order: 0, icon: "folder", view: "icons" });
});
test("path defaults to the id", () => {
  expect(app("about", { title: "About", content: "about" }).path).toBe("about");
});
test("links have no view", () => {
  expect(link("x", { title: "X", href: "https://example.com" }).kind).toBe("link");
});
```

- [ ] **Step 2: Run it and confirm failure**

Run: `npx vitest run tests/desktop/builders.test.ts`
Expected: FAIL, cannot resolve `builders`.

- [ ] **Step 3: Implement the types**

`src/desktop/types.ts` defines `IconName = "disk" | "folder" | "doc" | "readme" | "about" | "app" | "news"`, `ViewName = "icons" | "list" | "reader" | "page" | "embed"`, `CollectionName = "articles" | "work" | "projects" | "artwork" | "pages"`, and the node union in spec 5.2. `size` is `{ width: number; height: number }` with a default of `{ width: 640, height: 440 }`.

- [ ] **Step 4: Implement the builders**

Each builder returns a fully populated object: `path` from `options.path ?? id`, `order` from `options.order ?? 0`, `icon` from `options.icon ?? (kind === "folder" ? "folder" : "doc")`, `summary` default `""`, the three booleans default `false`, `size` defaulted. `app()` sets `view` from which source is present (`embed` → `"embed"`, otherwise `"page"`).

- [ ] **Step 5: Run tests and commit**

```bash
git add src/desktop tests/desktop/builders.test.ts
git commit -m "feat: desktop tree types and builders"
```

---

### Task 6: Tree validation

**Files:**
- Create: `src/desktop/validate.ts`
- Test: `tests/desktop/validate.test.ts`

**Interfaces:**
- Consumes: `DesktopNode`, `FolderNode`, `ICONS` from `src/desktop/icons.ts`.
- Produces: `validateTree(root: FolderNode, context: { collections: readonly string[]; reserved: readonly string[] }): Problem[]` where `Problem = { code: ProblemCode; nodeId: string; message: string }`.
- Produces: `ProblemCode` union covering spec 5.5.

- [ ] **Step 1: Write the failing tests, one per code**

```ts
import { expect, test } from "vitest";
import { app, folder, link } from "../src/desktop/builders";
import { validateTree } from "../src/desktop/validate";

const ctx = { collections: ["articles"], reserved: ["admin", "feed.xml"] };
const codes = (root) => validateTree(root, ctx).map((p) => p.code);

test("duplicate ids", () => {
  const root = folder("root", { title: "R", children: [folder("a", { title: "A", children: [] }), folder("a", { title: "B", children: [] })] });
  expect(codes(root)).toContain("duplicate-id");
});
test("icon outside the registry", () => {
  const root = folder("root", { title: "R", children: [folder("a", { title: "A", icon: "unicorn", children: [] })] });
  expect(codes(root)).toContain("unknown-icon");
});
test("app with two sources", () => {
  const root = folder("root", { title: "R", children: [app("a", { title: "A", content: "x", component: "Y" })] });
  expect(codes(root)).toContain("app-source-count");
});
test("non-slug path names the node", () => {
  const root = folder("root", { title: "R", children: [folder("Case Studies", { title: "C", children: [] })] });
  const problems = validateTree(root, ctx);
  expect(problems[0]).toMatchObject({ code: "invalid-slug", nodeId: "Case Studies" });
});
```

- [ ] **Step 2: Run and confirm failure**

Run: `npx vitest run tests/desktop/validate.test.ts`
Expected: FAIL, cannot resolve `validate`.

- [ ] **Step 3: Create `src/desktop/icons.ts`**

Export `ICONS` as a `Set` of the `IconName` values plus the icon registry used by `GridIcon`, so one list feeds validation and rendering.

- [ ] **Step 4: Implement `validateTree`**

Walk the tree once, tracking ids, full paths and `order` per parent. Emit every code from spec 5.5. Slug rule: `^[a-z0-9]+(?:-[a-z0-9]+)*$` for `id` and `path`. Reserved check applies to each path segment, not only the top level. Same-origin check: `new URL(embed, "https://example.com").origin === "https://example.com"`. Messages include the node id and the failing value.

- [ ] **Step 5: Add a failing test for the build gate**

`tests/desktop/build-gate.test.ts` asserts `assertValidTree(root, ctx)` throws when `validateTree` returns problems. Implement `assertValidTree` in `validate.ts` as a thin wrapper that throws an `Error` whose message joins the problems.

- [ ] **Step 6: Run tests and commit**

```bash
git add src/desktop tests/desktop
git commit -m "feat: build-time tree validation"
```

---

### Task 7: URLs and route generation

**Files:**
- Create: `src/desktop/urls.ts`
- Test: `tests/desktop/urls.test.ts`

**Interfaces:**
- Consumes: `SupportedNode = Exclude<DesktopNode, LinkNode>`, `FolderNode`.
- Produces: `nodeUrl(root, node): string`, `windowUrl(root, node): string`, `entryUrl(root, node, slug): string`, `entryWindowUrl(root, node, slug): string`.
- Produces: `flattenTree(root): Array<{ node: DesktopNode; ancestry: DesktopNode[] }>`, `nodeRoutes(root): Array<{ node: SupportedNode; url: string; windowUrl: string; crumbs: Array<{ title: string; url: string }> }>`.

- [ ] **Step 1: Write the failing test**

```ts
import { expect, test } from "vitest";
import { folder, collection } from "../src/desktop/builders";
import { nodeUrl, entryUrl, nodeRoutes } from "../src/desktop/urls";

const root = folder("disk", { title: "Matt HD", path: "", children: [
  collection("news", { title: "News", source: "articles", view: "list" }),
]});

test("node URLs are absolute and trailing-slashed", () => {
  expect(nodeUrl(root, root.children[0])).toBe("/apps/news/");
});
test("entry URLs nest under the node", () => {
  expect(entryUrl(root, root.children[0], "hello")).toBe("/apps/news/hello/");
});
test("the root node is /apps/", () => {
  expect(nodeUrl(root, root)).toBe("/apps/");
});
test("routes skip link nodes", () => {
  expect(nodeRoutes(root).map((r) => r.url)).toEqual(["/apps/", "/apps/news/"]);
});
```

- [ ] **Step 2: Run and confirm failure, then implement**

Run: `npx vitest run tests/desktop/urls.test.ts`. Implement `urls.ts` by accumulating `path` segments from the root; the root's empty path yields `/apps/`. `windowUrl` replaces the `/apps/` prefix with `/windows/`. `crumbs` accumulates ancestor titles and URLs, starting with the root.

- [ ] **Step 3: Add the sibling-collision test**

In `tests/desktop/routes-collide.test.ts`, assert `assertNoRouteCollisions(nodeRoutes(root), entriesByNode)` throws when a collection entry slug equals a sibling node path. Implement `assertNoRouteCollisions(routes, entries)` in `urls.ts`.

- [ ] **Step 4: Run tests and commit**

```bash
git add src/desktop/urls.ts tests/desktop
git commit -m "feat: derive urls and routes from the tree"
```

---

### Task 8: Tree file, views and the app route

**Files:**
- Create: `src/desktop/tree.ts`, `src/desktop/views/index.ts`, `src/desktop/views/icons.astro`, `list.astro`, `reader.astro`, `page.astro`, `embed.astro`, `src/components/desktop/WindowContent.astro`
- Create: `src/pages/apps/[...path].astro`
- Modify: `src/components/desktop/GridIcon.astro`, `DesktopIcon.astro` (icon registry from Task 6)
- Test: `tests/desktop/views.test.ts`

**Interfaces:**
- Consumes: builders, `validateTree`, `nodeRoutes`, `flattenTree`.
- Produces: `default export` from `tree.ts` as `defineDesktop([...])`.
- Produces: `views: Record<ViewName, AstroComponentFactory>` from `views/index.ts`.
- Produces: `<WindowContent node={node} entry={entry?} crumbs={crumbs} />`.

- [ ] **Step 1: Write the tree**

`src/desktop/tree.ts` exports the structure from spec 5.4 with `about`, `news`, `work`, `projects`, `artwork`, `tools`/`octanaut`. Root `disk` has `path: ""`. Call `assertValidTree` with `{ collections: ["articles","work","projects","artwork","pages"], reserved: ["admin","octanaut","feed.xml","sitemap.xml","updates.json","_redirects"] }` at module scope so a bad tree fails the build.

- [ ] **Step 2: Write the failing views test**

```ts
import { expect, test } from "vitest";
import { views } from "../src/desktop/views";

test("every view name has a component", () => {
  expect(Object.keys(views).sort()).toEqual(["embed", "icons", "list", "page", "reader"]);
});
```

- [ ] **Step 3: Implement the views**

Each view receives `{ node, entries, entry, crumbs }`. `icons` renders `GridIcon` in a grid. `list` renders a dated list of real links. `reader` renders the list plus, when `entry` is absent, the latest entry's title, date and description as a teaser. `page` renders `ContentBody` from the `pages` entry named by `node.content`. `embed` renders a placeholder link and the small-screen message when `node.minWidth` is set.

- [ ] **Step 4: Implement the app route**

`src/pages/apps/[...path].astro` uses `getStaticPaths()` over `nodeRoutes(tree)` plus one route per collection entry. It renders `BaseLayout` (one `<h1>`, canonical, description, `BreadcrumbList`), then `WindowContent`. For a missing path, return a 404 page rather than throwing.

- [ ] **Step 5: Point the icon components at the registry**

Both icon components import the same registry and render a fallback `FileText` for `doc`. No icon name logic remains inline.

- [ ] **Step 6: Run build and commit**

Run: `npm test && npm run build`
Expected: `/apps/`, `/apps/news/`, `/apps/news/<slug>/`, `/apps/work/` etc. exist in `dist/`.

```bash
git add src/desktop src/components/desktop src/pages/apps tests/desktop/views.test.ts
git commit -m "feat: desktop tree, views and app route"
```

---

### Task 9: Window fragment route

**Files:**
- Create: `src/pages/windows/[...path].astro`
- Test: `tests/build/fragments.test.ts`

**Interfaces:**
- Consumes: `nodeRoutes`, `WindowContent`.
- Produces: `/windows/<path>/` for every app route, `noindex`, canonical to the `/apps/` URL.

- [ ] **Step 1: Write the failing test**

```ts
import { expect, test } from "vitest";
import { readFileSync } from "node:fs";

test("a fragment contains the window and not the shell", () => {
  const html = readFileSync("dist/windows/news/index.html", "utf8");
  expect(html).toContain("data-window");
  expect(html).toContain('name="robots" content="noindex"');
  expect(html).not.toContain("<nav");
});
```

- [ ] **Step 2: Run and confirm failure, then implement**

Run: `npm run build && npx vitest run tests/build/fragments.test.ts`. Implement the route with the same `getStaticPaths` as Task 8, but render only `<section data-window>` with `Window.astro`'s chrome and `WindowContent` inside, plus a `<head>` carrying `noindex` and the canonical URL. Do not include `SiteHeader`, `BaseLayout` or any other window.

- [ ] **Step 3: Run tests and commit**

```bash
git add src/pages/windows tests/build/fragments.test.ts
git commit -m "feat: window fragment route"
```

---

### Task 10: Redirects, legacy desktop page, sitemap, RSS, updates

**Files:**
- Create: `src/integrations/redirects.ts`, `src/pages/desktop.astro`, `src/pages/sitemap.xml.ts`, `src/pages/apps/updates.json.ts`
- Modify: `astro.config.mjs`, `src/pages/feed.xml.ts`
- Delete: `public/_redirects` (replaced by the generated file)
- Test: `tests/build/artifacts.test.ts`

**Interfaces:**
- Consumes: `nodeRoutes`, `flattenTree`, tree.
- Produces: `dist/_redirects`, `dist/desktop/index.html`, `dist/sitemap.xml`, `dist/apps/updates.json`, `dist/feed.xml`.

- [ ] **Step 1: Write the failing test**

```ts
import { expect, test } from "vitest";
import { readFileSync } from "node:fs";

test("redirects map legacy sections to apps", () => {
  const body = readFileSync("dist/_redirects", "utf8");
  expect(body).toMatch(/^\/articles\/\*\/?\s+\/apps\/news\/:splat\/\s+301/m);
  expect(body).toMatch(/^\/work\/\*\s+\/apps\/work\/:splat\/\s+301/m);
});
test("the legacy desktop page maps ids to paths", () => {
  const html = readFileSync("dist/desktop/index.html", "utf8");
  expect(html).toContain('"news":"/apps/news/"');
});
test("sitemap lists only apps routes", () => {
  const xml = readFileSync("dist/sitemap.xml", "utf8");
  expect(xml).toContain("/apps/news/");
  expect(xml).not.toContain("/windows/");
});
```

- [ ] **Step 2: Implement the redirects integration**

`src/integrations/redirects.ts` is an Astro integration with an `astro:build:done` hook that writes `dist/_redirects` from a hand-written legacy list plus tree-derived rules. It must emit single-hop targets and fail the build when a target matches another redirect's source.

- [ ] **Step 3: Implement `/desktop/`**

Static page, canonical `/`, `<h1>Desktop</h1>`, a `<noscript>` list of every tree node as a real link, and an inline script mapping every node id to its URL then `location.replace(map[id] ?? "/")`. The map is serialised from the tree at build time.

- [ ] **Step 4: Implement sitemap, updates and RSS**

`sitemap.xml.ts` lists `nodeRoutes` plus collection entry routes with absolute URLs. `apps/updates.json.ts` emits `{ [nodeId]: { latest: ISO date, slugs: [...] } }` for nodes with `notify: true`. `feed.xml.ts` reads `getCollection("articles")` and links `/apps/news/<id>/`.

- [ ] **Step 5: Run build and tests, then commit**

Run: `npm test && npm run build`
Expected: all three artifacts exist and pass.

```bash
git add src/integrations src/pages astro.config.mjs public tests/build/artifacts.test.ts
git commit -m "feat: generated redirects, sitemap, feeds and legacy desktop page"
```

---

### Task 11: Decap admin

**Files:**
- Create: `public/admin/index.html`, `public/admin/config.yml`, `public/admin/preview.css`
- Test: `tests/content/decap-schema.test.ts`

**Interfaces:**
- Consumes: `collections` from `src/content.config.ts`.
- Produces: Decap collections `articles`, `work`, `projects`, `artwork`, `pages` writing to `src/content/<name>/<slug>.md`.

- [ ] **Step 1: Write the failing drift test**

```ts
import { expect, test } from "vitest";
import { parse } from "js-yaml";
import { readFileSync } from "node:fs";
import { collections } from "../src/content.config";

test("every decap field is accepted by the astro schema", () => {
  const config: any = parse(readFileSync("public/admin/config.yml", "utf8"));
  for (const decap of config.collections) {
    const schema = (collections as any)[decap.name].schema;
    for (const field of decap.fields) {
      const sample = { title: "x", [field.name]: field.widget === "list" ? [] : field.widget === "boolean" ? false : "2020-01-01" };
      expect(schema.safeParse(sample).success, `${decap.name}.${field.name}`).toBe(true);
    }
  }
});
```

- [ ] **Step 2: Implement the config**

`backend: { name: github, repo: MattKevan/kevan-11ty, branch: main }`, `media_folder: public/uploads`, `public_folder: /uploads`, one collection per content directory, `format: frontmatter`, `extension: md`, `body_format` as a select with `markdown` and `html`, and the same field names as the schema. `public/admin/index.html` loads Decap from the CDN and points at `config.yml`.

- [ ] **Step 3: Run the test, then load `/admin/`**

Run: `npm test`, then `npm run dev` and open `http://localhost:4322/admin/`.
Expected: the login screen loads and the config parses with no console errors. Authentication is out of scope (spec 17).

- [ ] **Step 4: Commit**

```bash
git add public/admin tests/content/decap-schema.test.ts
git commit -m "feat: decap admin config"
```

---

### Task 12: Route and no-JS verification

**Files:**
- Create: `scripts/check-routes.mjs`
- Test: `tests/build/check-routes.test.ts`

**Interfaces:**
- Consumes: `dist/`, the tree.
- Produces: a script that exits non-zero on any failure and prints one line per failure.

- [ ] **Step 1: Write the failing test**

```ts
import { expect, test } from "vitest";
import { spawnSync } from "node:child_process";
test("the route checker passes on a built site", () => {
  const run = spawnSync("node", ["scripts/check-routes.mjs"], { encoding: "utf8" });
  expect(run.status, run.stdout + run.stderr).toBe(0);
});
```

- [ ] **Step 2: Implement the checker**

For every `nodeRoutes` URL and collection entry URL: read the built HTML, assert exactly one `<h1`, a non-empty `<title>`, a `meta[name=description]`, a self-referencing canonical with no query string, and content inside `<main>`. For every `/windows/…` URL: assert `noindex`, a `data-window`, and no `<nav>`. For every legacy redirect: assert its target resolves to a built file and is not itself a redirect source. Print `PASS <url>` or `FAIL <url> <reason>`.

- [ ] **Step 3: Run it**

Run: `npm run build && node scripts/check-routes.mjs`
Expected: every route PASS, exit 0.

- [ ] **Step 4: Fix what it finds, then commit**

```bash
git add scripts/check-routes.mjs tests/build/check-routes.test.ts
git commit -m "test: no-js route verification"
```

---

## Phase 1 done when

- `npm test && npm run build` pass on `main`.
- `/apps/…` pages render without JavaScript, with one `<h1>`, canonical, description and structured data.
- `/windows/…` fragments exist and are `noindex`.
- `_redirects`, `sitemap.xml`, `feed.xml`, `apps/updates.json` and `/desktop/` are generated from the tree.
- No `emdash`, `react`, `htmx` or adapter references remain in `src/`, `package.json` or the Astro configs.
- Decap at `/admin/` can list and edit the five collections.

Phase 2 (window manager) starts from this state and adds fetch-and-insert, history, drag/resize and focus, per spec 7 and 15.
