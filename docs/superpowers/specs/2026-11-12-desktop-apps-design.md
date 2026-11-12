# Desktop and apps design

Status: draft for review, revised 2026-11-12 after review. Decisions in 2 were resolved in review on this date.

## 1. Goal

Kevan.tv looks like a retro desktop on large screens and a retro PDA on small ones. Icons open windows ("apps" and "folders"). Every window is a real, server-rendered, indexable URL, for example `/apps/news/blog-title/`. The site must stay fully usable without JavaScript, and accessibility and SEO are first-class requirements, not polish.

The sitemap is not decided yet, so the main deliverable is a **toolkit**: adding a folder, a collection-backed folder or an app should take one entry in one file.

## 2. Decisions already made

- Astro stays. Multi-window desktop. Several windows open at once.
- Default windows open on a first visit; state is remembered afterwards (see 8).
- A deep link opens the linked window **on top of** the visitor's saved windows.
- "Mail" is renamed **News**. It is a two-pane list and reader window over the articles.
- Existing `/articles/…` and `/work/…` URLs move under `/apps/…` with permanent redirects.
- EmDash is dropped. Content moves to **Decap CMS** (git-based, Markdown files).
- React and htmx are removed. htmx is currently loaded site-wide from unpkg in `BaseLayout.astro` and nothing uses it; React is installed and integrated in the Astro config but not imported in `src/`. Both are still real removals.
- Octanaut (`~/Dev/Octanaut/app`, Preact, 1024px minimum) is embedded as an **iframe** window. This is a working assumption and can be reversed (see 10 and 17).
- Vue is not used.
- Restoring saved windows loads **per-window HTML fragments** from a build-time fragment route, not full pages (see 7.2).
- Opening a window **pushes** history. Changing focus **replaces** it. Back walks a window stack, not focus changes (see 7.3).
- The News folder page shows the list plus the latest post's **teaser**, not the full article (see 9).
- Work happens on `main`, not a branch.

## 3. Out of scope

- The final sitemap. The toolkit lets it be decided later.
- Accounts, server-side user state, push notifications.
- Rewriting Octanaut.
- A Decap-editable desktop layout (see 5.7).

## 4. Architecture

- Astro in **static** output mode. No adapter and no database. This replaces both the Node and Cloudflare adapters and the D1/R2 setup.
- Content lives in `src/content/` as Markdown with front matter, read through Astro content collections with the glob loader. Existing files in `src/articles`, `src/work`, `src/projects`, `src/artwork` and `src/content-source/pages` move there.
- A body is Markdown by default. Work, artwork and some project files contain raw HTML bodies; those carry `body_format: html` and are rendered as-is. The format is explicit, never guessed at render time.
- Decap is served from `public/admin/` and edits the same files in git. A commit triggers a rebuild.
- Everything dynamic is produced at build time: routes, sitemap, redirects, the updates feed, the RSS feed.
- Client JavaScript is plain TypeScript that enhances server-rendered HTML: the window manager, state and notifications. No UI framework runs on the site.
- No island framework is needed on the site. Octanaut is a separate static build in an iframe.

Consequence: a notification can only appear after a new build is deployed. That is acceptable for a blog and portfolio.

## 5. The desktop tree toolkit

### 5.1 Single source of truth

One typed file, `src/desktop/tree.ts`, describes everything on the desktop. It is the only place you edit to add, move or remove an item. Everything below is derived from it:

- URLs and static route generation
- the desktop icons and each folder's contents
- window titles, breadcrumbs and `<title>`
- the sitemap, the redirect list and the updates feed
- the mobile home grid and the no-JS navigation

### 5.2 Node types

| Type | What it is | Window view |
|---|---|---|
| `folder` | Contains other nodes | `icons` grid |
| `collection` | A folder whose children come from a content collection | `icons`, `list` or `reader` |
| `app` | A page or embed with its own content | `page` or `embed` |
| `link` | Points to an external site or another node. Not a window. | none |

Views are registered in one place (`src/desktop/views/`). Adding a view means adding a component and a name; nodes then refer to it by name.

### 5.3 Shared node fields

`id` (unique), `title`, `icon`, `path` (URL segment, defaults to the id), `summary` (used for description and the no-JS list), `defaultOpen` (opens on first visit), `onDesktop` (icon on the desktop surface rather than only inside its parent), `order`, `notify` (include in the updates feed) and `size` (default window geometry).

### 5.4 Sketch of the API

This is a sketch of intent, not final code.

```ts
export default defineDesktop([
  folder("disk", {
    title: "Matt HD", icon: "disk", defaultOpen: true,
    children: [
      app("about", { title: "About", content: "about" }),
      collection("news", {
        title: "News", icon: "news", notify: true, view: "reader",
        source: "articles",           // Astro content collection
      }),
      collection("work", { title: "Work", icon: "folder", source: "work", view: "icons" }),
      folder("tools", { title: "Tools", children: [
        app("octanaut", { title: "Octanaut", embed: "/octanaut/", minWidth: 1024 }),
      ]}),
    ],
  }),
]);
```

`app()` takes exactly one content source: `content` (a Markdown entry in the `pages` collection), `component` (an Astro component name registered in `src/desktop/views/`) or `embed` (a same-origin URL, which requires `minWidth`). The type rejects zero sources and rejects two.

The root of the tree is a folder node (`disk`) rendered at `/apps/`. Top-level nodes are its children, so `onDesktop` applies to children and breadcrumbs start from the root title.

### 5.5 Routing

One catch-all route, `src/pages/apps/[...path].astro`, builds its paths from the tree. A folder is `/apps/<path>/`, an app is `/apps/<path>/`, and a collection entry is `/apps/<path>/<slug>/`. Nesting depth is not limited. The tree is validated at build time, and the build fails on:

- duplicate ids or paths
- a collection whose source does not exist
- a path that clashes with a content slug
- an embed whose minimum width is missing
- an `app()` with zero or two content sources
- an icon name that is not in the icon registry
- a path that collides with a reserved route: `admin`, `octanaut`, `feed.xml`, `sitemap.xml`, `updates.json`, `_redirects`
- an `embed` that is not same-origin
- a `reader` or `list` view over a collection whose schema lacks `title`, `date` or `description`
- duplicate `order` values at the same level
- a `link` node with a view

### 5.6 Adding things

- A new folder: one `folder()` entry.
- A new folder fed by content: one `collection()` entry plus a Decap collection.
- A new app: one `app()` entry plus a page component or an embed URL.
- Nothing else needs touching: no routes, no sitemap, no redirect list.

### 5.7 What stays in code

The tree is code, not a CMS-editable file, because apps are code and the build validates the structure. Decap edits content only. Making folder titles or order editable in Decap is possible later through a small content collection that the tree reads. It is out of scope now.

## 6. URLs and redirects

- Canonical form uses a **trailing slash**, for example `/apps/news/blog-title/`. Astro's `trailingSlash: "always"` with directory build format makes this the most robust option on a static host.
- Redirects are written to `_redirects` at build time from the tree plus a hand-written legacy list:
  - `/articles/<slug>/` to `/apps/news/<slug>/`, status 301
  - `/work/<slug>/` to `/apps/work/<slug>/`, status 301
  - `/articles/`, `/work/` and `/projects/` to their app folders
  - the existing date-based legacy redirects stay, and their targets are updated to the new URLs so there are no redirect chains
- `/desktop` and `/desktop?window=<id>` cannot be handled by `_redirects`, because it does not match query strings. Instead a generated static page at `/desktop/` contains an inline script mapping every tree id to its path, plus a `<noscript>` list of the same links and a canonical URL of `/`. No edge function is needed.
- `/` renders the desktop with the default windows. `/apps/` is the Matt HD folder.
- The RSS feed (`/feed.xml`) links to the new URLs.

## 7. Window contract and window manager

### 7.1 Markup

Every window is a `<section data-window>` with `id`, `data-app`, `data-url`, `data-title` and `data-view`, labelled by its title. The window content is plain HTML. This extends the existing `Window.astro`, which already supplies the chrome variants, close and zoom buttons, and `role="region"` labelling.

The window chrome title is never a heading. It names the region through `aria-labelledby`, so a page has one `<h1>` (see 9 and 12).

### 7.2 Server rendering

- The server renders the shell, the desktop icons and **only the window the URL points to**, open and focused. `/` renders the default windows.
- Other apps' windows are not in the HTML. Their icons are real `<a href>` links.
- A build-time fragment route, `src/pages/windows/[...path].astro`, renders the same window markup without the shell, `<head>`, navigation or other windows. Paths mirror the tree exactly: `/windows/<path>/` for a node and `/windows/<path>/<slug>/` for a collection entry. Fragments are `noindex`, canonicalised to their `/apps/` page and excluded from the sitemap.
- Both routes render the same component, so a window looks identical whether it arrived with the page or was fetched.

### 7.3 Client behaviour

- The client intercepts plain primary-button clicks (no modifier keys, same origin, a tree URL). It fetches the matching `/windows/…` fragment, inserts it and calls `history.pushState`. If the fetch fails, it does a normal navigation.
- Middle-click, Cmd/Ctrl-click and "open in new tab" use the real link and are never intercepted.
- Opening a window pushes one history entry. Changing focus replaces the current entry, so Back never walks through focus changes.
- Back closes the most recently opened window. A stack of open window ids is kept in state and in the history entry.
- `popstate` reconciles the open set with the entry's stack: missing windows are fetched and inserted, extra windows are removed, the top of the stack is focused.
- The window manager (extending `src/scripts/desktop.ts`) handles drag, resize, zoom, close, focus and z-order.
- Windows never leave the viewport and never cover the menu bar.

## 8. State and notifications

### 8.1 Stored state

One `localStorage` key, `desktop:v1`:

- open windows: id, URL, x, y, width, height
- the open window stack and the focused window
- per-app `baseline` timestamp and a set of read slugs

A version mismatch resets to defaults. Reads and writes are wrapped so blocked or failing storage degrades to first-visit behaviour without errors.

### 8.2 Load order

1. The server renders the shell and the URL's window.
2. The client reads saved state. With none, it opens the `defaultOpen` windows. With some, it restores them by fetching their `/windows/…` fragments concurrently.
3. The URL's window is opened and focused on top.
4. Restored windows are placed by CSS before they appear and fade in, so nothing moves after first paint. Animation is disabled under `prefers-reduced-motion`.
5. Windows referring to nodes that no longer exist are dropped.
6. One failed fragment fetch drops that window only. The rest still restore.

### 8.3 Notifications

- `/apps/updates.json` is generated at build time from tree nodes marked `notify`. It lists the latest item date and recent slugs per app.
- On first visit the baseline is set to the latest date, so a new visitor sees nothing as unread.
- Unread means published after the baseline and not in the read set. Opening an item marks it read. A "Mark all read" action sets the baseline to now.
- Visible effects: a badge with a count on the News icon, bold unread rows in the list, and one short in-app notice such as "2 new posts in News".
- The notice is `role="status"`, can be dismissed, does not disappear on its own timer, and is not the only way to learn about new posts.
- If the feed fails to load, the notice is skipped and nothing else changes.

## 9. News app

- URL `/apps/news/` shows the list and the latest post's teaser: title, date and description, linking to the post. It does not reproduce the article body.
- `/apps/news/<slug>/` shows the full post. It is server-rendered and canonical.
- The list contains every post as a real link, so all posts are crawlable from the folder page.
- On narrow screens the list and reader are two steps (see 11).
- On a post page the reader pane is the page's primary content: one `<h1>` (the post title) and an `<article>`. On the folder page the `<h1>` is "News".

## 10. Octanaut

- Built from `~/Dev/Octanaut/app` (`npm run build`) and copied into `public/octanaut/` by a sync script run before the site build. The repos stay separate.
- `/apps/octanaut/` is server-rendered with a title, a description, feature summary, system requirements and a link to open the tracker full-screen. The iframe `src` is set when the window opens, not on page load.
- The iframe has a `title`. The raw `/octanaut/` document is `noindex` and canonicalised to `/apps/octanaut/`, so there is no duplicate content.
- During window drag and resize an overlay sits over the iframe so pointer events are not swallowed.
- The iframe is not sandboxed without `allow-same-origin`, because Octanaut keeps its own IndexedDB state.
- **Keyboard trap prevention:** Octanaut must provide a reserved key (for example `F6` or `Ctrl+Shift+Esc`, to be chosen) that posts a message to the parent. The desktop listens for that message on a known origin and moves focus to the window's title bar. This needs a small change in Octanaut.
- Octanaut keeps its own IndexedDB state. The desktop stores only whether the window is open and where it sits.
- Below its 1024px minimum width the icon opens a "needs a larger screen" message instead.

## 11. Mobile PDA layout

- Breakpoint around 720px, matching the current CSS. The same HTML and URLs; layout switches by CSS, plus a small amount of JavaScript for the switcher.
- The focused window fills the screen. A PDA bar provides Home, Back and an app switcher listing the other open windows.
- Desktop icons become a home-screen grid.
- News is two steps. The list shows first; choosing a post opens it and updates the URL.
- Dragging and resizing are disabled. Geometry is kept in saved state so returning to a wide screen restores the layout.
- Page zoom is not disabled. Layout works in portrait and landscape.

## 12. SEO requirements

- Every route has a unique `<title>` and meta description, a self-referencing canonical URL (no query strings), Open Graph and Twitter tags, and an entry in `sitemap.xml`. The sitemap is generated from the tree and content.
- One `<h1>` per page: the focused window's content title. On a collection entry that is the entry title; on a folder or app page it is the node title. Window chrome titles are not headings. Other windows use `h2`.
- All navigation uses real `<a href>` links. The desktop icons, folder grids, News list and breadcrumbs all work without JavaScript.
- The primary content is visible in the initial HTML, not hidden and not loaded by JavaScript.
- Structured data: `Article` for news posts, `BreadcrumbList` derived from the tree, `WebSite` and `Person` on the home page.
- Redirects are 301s with no chains. Old URLs keep their rankings.
- Octanaut's raw document is `noindex` and canonicalised to the app page.
- 404 returns a real 404 status, with links back to the folders.
- Core Web Vitals targets: LCP under 2.5s, CLS under 0.05, INP under 200ms. Window restore must not shift layout.
- Fonts: self-host rather than load from Google Fonts. Preload only those used above the fold.

## 13. Accessibility requirements

Target: WCAG 2.2 AA.

- **Structure:** a skip link; a `<nav>` for the desktop icons and PDA bar; `<main>` wraps the focused window's content. DOM order matches visual and focus order.
- **Windows:** `role="region"` with an accessible name from the title (as now). They are not modal dialogs, because several can be open and the page behind them remains usable.
- **Focus:** opening a window moves focus to its heading or container (`tabindex="-1"`). Closing returns focus to the icon that opened it, or to the next window. Focus order never skips controls.
- **Announcements:** a polite live region announces "opened", "closed" and "restored" with the window title. Notifications use `role="status"`.
- **No dragging-only features (2.5.7):** moving, resizing and reordering icons all have a keyboard and single-pointer alternative. A window menu offers Move and Resize with arrow keys, plus Zoom and Close.
- **Targets (2.5.8):** at least 24 by 24 CSS pixels. The current 15px close and zoom boxes need a larger hit area, with the visual size unchanged.
- **Keyboard:** Escape closes the focused window unless an embed has captured it. No keyboard traps (2.1.2), including in the Octanaut iframe (see 10). Shortcuts can be turned off or remapped (2.1.4).
- **Visual:** visible focus indicators on every control (3:1 against the background and not clipped by window edges). Text contrast 4.5:1. The 1-bit retro palette passes by design, but the coloured chrome variants (for example the yellow title) must be checked. Information is never carried by colour alone, so unread uses bold plus a label such as "unread" for screen readers.
- **Motion:** respect `prefers-reduced-motion`. Respect `prefers-contrast` where it is cheap to do so.
- **Reflow and zoom:** works at 320px width and 400% zoom without two-dimensional scrolling, apart from Octanaut, which is exempt as a tool with a larger-screen message.
- **No-JS:** everything is reachable through links and `<noscript>` navigation derived from the tree.

## 14. Removals and migration

Remove:

- EmDash: the `emdash` and `@emdash-cms/cloudflare` dependencies, both Astro integration blocks, the `emdash:*` scripts, `emdash-env.d.ts`, `.emdash/`, `data*.db*`, `src/live.config.ts`, `src/scripts/migrate-legacy-content.mjs`, and the `getEmDashCollection` and `getEmDashEntry` calls in `index`, `desktop`, `[slug]`, `articles`, `work`, `projects`, `about`, `404` and `feed.xml`.
- The Node and Cloudflare adapters, `astro.config.local.mjs`, `wrangler.jsonc`, `wrangler.preview.jsonc` and `.wrangler/`. Re-add deployment config for the chosen static host.
- React: `@astrojs/react`, `react`, `react-dom` and `react()` in the Astro configs.
- htmx: the unpkg script in `BaseLayout.astro` and the `.htmx-request` rules in `main.css`.
- `?window=` query state and the `/desktop` page, which are replaced by path routes. `/desktop/` survives only as the generated legacy redirect page described in 6.
- `src/components/ui/` and the shadcn dependencies (`shadcn`, `cn`, `class-variance-authority`, `tw-animate-css`, `@data-slot/dropdown-menu`, `components.json`) if the site menu is rewritten without them. This is a separate decision and not required for phase 1.

Migrate:

- Markdown content moves into `src/content/` with collection schemas. The current front matter (title, description, date, image, tags, categories, featured, banner, link, logo, weight, status, text, theme, width) maps to the schema. Fields with no schema entry fail the build rather than being dropped silently.
- Artwork `.html` files become `.md` files with `body_format: html`, so every collection entry is one file type.
- Raw HTML bodies are marked `body_format: html`. The migration script reports every file whose body starts with an HTML block tag.
- Bodies still containing Liquid tags (`{% … %}`) are reported, not ported silently. Those tags currently render as literal text.
- Media from `uploads/` moves to `public/uploads/`, and EmDash media URLs are rewritten to the new path. `src/lib/content.ts` is kept where it is still useful (date helpers, `imageUrl`).

## 15. Phases

Each phase ends with a working, deployable site and gets its own implementation plan.

1. **Foundation:** content collections and Decap; remove EmDash, React and htmx; static build; the tree toolkit and catch-all route; the fragment route; redirects, sitemap and RSS. No window behaviour yet. Pages work as plain, accessible, indexable documents.
2. **Window manager:** window contract, fetch-and-insert, history and the window stack, drag/resize/zoom, keyboard alternatives, focus management and announcements.
3. **State and notifications:** `desktop:v1`, restore, updates feed, badges and unread styling.
4. **News app:** the list and reader view, unread handling.
5. **Mobile PDA:** home grid, PDA bar, switcher, two-step News.
6. **Octanaut:** build sync, embed window, focus escape, noindex and the small-screen message.

## 16. Testing and verification

- **No-JS check:** for every tree route, fetch the HTML and confirm status 200, one `<h1>`, canonical, title, description and that the content is present. A script walks the tree to do this.
- **Fragments:** every `/windows/…` path returns 200, `noindex`, and the same window markup as its `/apps/…` page.
- **Redirects:** every legacy URL returns a single 301 to a 200 page. No chains, no loops.
- **Tree validation:** build-time checks listed in 5.5, with tests for each failure.
- **Accessibility:** automated axe checks on representative routes (home, folder, news list, news post, Octanaut) at desktop and mobile widths; manual keyboard-only pass; a VoiceOver pass on macOS and iOS.
- **State:** unit tests for the state module (version mismatch, blocked storage, removed nodes, unread calculation, one failed fragment fetch).
- **Performance:** Lighthouse and WebPageTest runs on home and a news post against the targets in 12, plus a layout-shift check on restore with several saved windows.
- **Cross-browser:** Safari, Chrome, Firefox and iOS Safari, including drag on touch devices.

## 17. Risks and open questions

- **Decap authentication:** Decap needs a GitHub OAuth backend. On Cloudflare this means a small OAuth proxy, or a different host if you prefer. Decide the host before phase 1.
- **Host:** Cloudflare Pages is assumed, because `_redirects` is already in the repo. The `/desktop` query redirect is handled by the generated page, so no edge function is required.
- **Work and Projects:** `/work/` and `/projects/` are assumed to become folders under `/apps/`. Final placement depends on the sitemap you decide later, and the tree makes that cheap to change.
- **Content damage in the existing files:** raw HTML bodies and leftover Liquid tags (`{% assign %}`, `{% for %}` in `src/artwork/black-and-white.md`) mean some current pages render literal template text. Migration must report these rather than reproduce them. Deciding what each page should show is editorial work, not a mechanical move.
- **iframe for Octanaut:** needs the focus-escape change in Octanaut. If that proves awkward, mounting inline is the fallback, at the cost of ID and CSS namespacing.
- **Redirect-heavy migration:** any URL in the search index that is not covered by the redirect list will 404. The tree-generated list plus the existing legacy list should be diffed against the current sitemap before launch.
- **Fragments and tree growth:** every tree node produces two static pages (`/apps/…` and `/windows/…`). That is cheap now and should be watched if the tree grows into the hundreds.
