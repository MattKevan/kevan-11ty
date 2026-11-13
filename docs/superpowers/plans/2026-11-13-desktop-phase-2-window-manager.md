# Desktop Phase 2 (Window Manager) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the desktop behave like a window manager: open any app without a page load, keep a window stack in history, drag, resize, zoom and close windows with pointer and keyboard.

**Architecture:** One plain-TypeScript controller (`src/scripts/desktop.ts`) enhances the server-rendered shell. Pure decisions live in `src/desktop/stack.ts` and `src/scripts/link-rules.ts` so they can be unit-tested. Opening a window fetches its `/windows/…` fragment, extracts `[data-window]` and inserts it. History holds the whole stack: open pushes, focus replaces, Back reconciles.

**Tech Stack:** Astro static output, TypeScript, interactjs, Vitest.

**Spec:** `docs/superpowers/specs/2026-11-12-desktop-apps-design.md`

## Global Constraints

- No framework. Plain TypeScript only.
- No `localStorage` in this phase; state is history state only (phase 3 adds persistence).
- Windows are `role="region"`, never modal. Escape closes the focused window.
- Every pointer action has a keyboard equivalent: Move, Resize, Zoom and Close in a window menu.
- Interactive targets are at least 24×24 CSS pixels, visually unchanged.
- The URL always reflects the focused window. Open = `pushState`, focus = `replaceState`.
- Fragment fetches never block the first paint and degrade to normal navigation on failure.
- `npm test && npm run build` green before each commit.

## Review Focus

- A modified click (Cmd/Ctrl/Shift/Alt), middle click, `download`, `target="_blank"` or an off-site link must navigate normally and never be intercepted.
- A fragment fetch that 404s or returns no `[data-window]` must fall back to `location.assign`, not leave a dead click.
- Opening the same window twice must not duplicate it; it focuses and moves to the top.
- Back with three windows open must close only the most recently opened one, not all of them.
- Escape while a window menu is open must close the menu, not the window.

---

### Task 1: Window markup contract

**Files:** `src/components/desktop/Window.astro`, `src/components/desktop/DesktopPage.astro`, `src/pages/apps/[...path].astro`, `src/pages/index.astro`

**Interfaces:** `Window` props gain `app?`, `url?`, `view?`; renders `data-app`, `data-url`, `data-view`. Adds `data-window-menu` button and `[data-window-menu-panel]`.

- [ ] Add the data attributes from the node and route.
- [ ] Wrap close/zoom in 24px buttons with a 15px visual box; add a menu button.
- [ ] Build; assert `dist/apps/news/index.html` contains `data-url="/apps/news/"` and `data-view="reader"`.
- [ ] Commit.

### Task 2: Window stack logic

**Files:** `src/desktop/stack.ts`, `tests/desktop/stack.test.ts`

**Interfaces:** `WindowRef = { id; url; title; view }`; `StackState = { windows: WindowRef[]; focused: string | null }`; `openWindow`, `focusWindow`, `closeWindow`, `focusedRef`, `reconcile`.

- [ ] Tests: opening adds; opening twice moves without duplicating; focus replaces the focused id; closing the focused window falls back to the last remaining; closing the last leaves `focused: null`; reconcile reports `toOpen`/`toClose`/`toFocus`.
- [ ] Implement; run; commit.

### Task 3: Link interception rules

**Files:** `src/scripts/link-rules.ts`, `tests/desktop/link-rules.test.ts`

**Interfaces:** `shouldIntercept(info: ClickInfo, siteOrigin: string): boolean`.

- [ ] Tests: plain left click on `/apps/` intercepts; modifiers, middle click, off-site, `download`, `target` do not.
- [ ] Implement; run; commit.

### Task 4: Controller

**Files:** `src/scripts/desktop.ts`, `src/components/desktop/DesktopPage.astro`

**Interfaces:** exports nothing; runs on `[data-desktop]`. Uses `stack.ts` and `link-rules.ts`.

- [ ] Register existing windows; initialise `history.replaceState` with the current stack.
- [ ] Intercept clicks, fetch `/windows/…`, extract `[data-window]`, insert, register, focus, `pushState`.
- [ ] `popstate` reconciles the stack.
- [ ] Drag/resize/zoom/close, focus on open, focus return on close, announcements.
- [ ] Window menu with Move/Resize (arrow keys), Zoom, Close; Escape closes menu first.
- [ ] Load the script from `DesktopPage`; build; commit.

### Task 5: Verification

**Files:** `scripts/check-routes.mjs`, `tests/build/window-contract.test.ts`

- [ ] Assert every app page has `data-window`, `data-url`, `data-view` and a 24px menu button.
- [ ] Run `npm test && npm run build`; commit.
