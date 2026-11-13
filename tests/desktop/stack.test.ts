import { expect, test } from "vitest";
import {
  closeWindow,
  emptyStack,
  focusWindow,
  focusedRef,
  openWindow,
  reconcile,
  zOrder,
} from "../../src/desktop/stack";

const win = (id: string) => ({ id, url: `/apps/${id}/`, title: id, view: "icons" });

test("opening adds a window and focuses it", () => {
  const state = openWindow(emptyStack, win("a"));
  expect(state.windows.map((w) => w.id)).toEqual(["a"]);
  expect(state.focused).toBe("a");
});

test("opening the same window twice moves it without duplicating", () => {
  let state = openWindow(emptyStack, win("a"));
  state = openWindow(state, win("b"));
  state = openWindow(state, win("a"));
  expect(state.windows.map((w) => w.id)).toEqual(["b", "a"]);
});

test("focusing replaces the focused id without reordering", () => {
  let state = openWindow(emptyStack, win("a"));
  state = openWindow(state, win("b"));
  state = focusWindow(state, "a");
  expect(state.focused).toBe("a");
  expect(state.windows.map((w) => w.id)).toEqual(["a", "b"]);
});

test("closing the focused window falls back to the last remaining", () => {
  let state = openWindow(emptyStack, win("a"));
  state = openWindow(state, win("b"));
  state = closeWindow(state, "b");
  expect(state.windows.map((w) => w.id)).toEqual(["a"]);
  expect(state.focused).toBe("a");
});

test("closing the last window leaves nothing focused", () => {
  const state = closeWindow(openWindow(emptyStack, win("a")), "a");
  expect(state).toEqual({ windows: [], focused: null });
});

test("focusedRef returns the focused window", () => {
  const state = openWindow(emptyStack, win("a"));
  expect(focusedRef(state)?.url).toBe("/apps/a/");
});

test("reconcile reports what to open, close and focus", () => {
  const current = openWindow(openWindow(emptyStack, win("a")), win("b"));
  const next = openWindow(emptyStack, win("b"));
  const result = reconcile(current, next);
  expect(result.toOpen).toEqual([]);
  expect(result.toClose).toEqual(["a"]);
  expect(result.toFocus).toBe("b");
});

test("z-order puts the focused window last without reordering the stack", () => {
  let state = openWindow(openWindow(emptyStack, win("a")), win("b"));
  state = focusWindow(state, "a");
  expect(zOrder(state)).toEqual(["b", "a"]);
  expect(state.windows.map((w) => w.id)).toEqual(["a", "b"]);
});
