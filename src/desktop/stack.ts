export type WindowRef = {
  id: string;
  url: string;
  title: string;
  view: string;
};

export type StackState = {
  /** Open order: the last entry is the most recently opened. */
  windows: WindowRef[];
  focused: string | null;
};

export const emptyStack: StackState = { windows: [], focused: null };

const same = (a: WindowRef, b: WindowRef) => a.id === b.id;

export function openWindow(state: StackState, win: WindowRef): StackState {
  const existing = state.windows.find((item) => same(item, win));
  const windows = existing
    ? [...state.windows.filter((item) => !same(item, win)), win]
    : [...state.windows, win];
  return { windows, focused: win.id };
}

export function focusWindow(state: StackState, id: string): StackState {
  if (!state.windows.some((win) => win.id === id)) return state;
  return { ...state, focused: id };
}

export function closeWindow(state: StackState, id: string): StackState {
  const windows = state.windows.filter((win) => win.id !== id);
  if (!windows.length) return { windows: [], focused: null };
  if (state.focused !== id) return { ...state, windows };
  return { windows, focused: windows[windows.length - 1].id };
}

export function focusedRef(state: StackState): WindowRef | null {
  return state.windows.find((win) => win.id === state.focused) ?? null;
}

export function reconcile(current: StackState, next: StackState) {
  const nextIds = new Set(next.windows.map((win) => win.id));
  const currentIds = new Set(current.windows.map((win) => win.id));
  return {
    state: next,
    toOpen: next.windows.filter((win) => !currentIds.has(win.id)),
    toClose: current.windows.filter((win) => !nextIds.has(win.id)).map((win) => win.id),
    toFocus: next.focused,
  };
}

/**
 * Paint order: the focused window is last (on top), everything else keeps its
 * open order. The stack itself is not reordered, so Back still closes the most
 * recently opened window.
 */
export function zOrder(state: StackState): string[] {
  const rest = state.windows.filter((win) => win.id !== state.focused).map((win) => win.id);
  const focused = state.windows.find((win) => win.id === state.focused);
  return focused ? [...rest, focused.id] : rest;
}
