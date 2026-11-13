import interact from "interactjs";
import { shouldIntercept } from "./link-rules";
import {
  closeWindow as closeInStack,
  focusWindow as focusInStack,
  openWindow as openInStack,
  zOrder,
  type StackState,
  type WindowRef,
} from "../desktop/stack";

type ManagedWindow = {
  el: HTMLElement;
  x: number;
  y: number;
  w: number;
  h: number;
  maximized: boolean;
  previous?: { x: number; y: number; w: number; h: number };
  opener: HTMLElement | null;
  keyMode: "move" | "resize" | null;
};

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const desktop = document.querySelector<HTMLElement>("[data-desktop]");
if (desktop) initDesktop(desktop);

function initDesktop(desktop: HTMLElement) {
  if (desktop.hasAttribute("data-desktop-ready")) return;
  desktop.setAttribute("data-desktop-ready", "");

  const host = desktop.querySelector<HTMLElement>("[data-window-host]");
  if (!host) return;

  const wins = new Map<string, ManagedWindow>();
  const announcer = document.querySelector<HTMLElement>("[data-window-announcer]");
  let stack: StackState = { windows: [], focused: null };

  const announce = (message: string) => {
    if (announcer) announcer.textContent = message;
  };

  const refFor = (el: HTMLElement): WindowRef => ({
    id: el.dataset.windowId ?? "",
    url: el.dataset.url ?? window.location.pathname,
    title: el.dataset.windowTitle ?? el.dataset.windowId ?? "Window",
    view: el.dataset.view ?? "",
  });

  const apply = (win: ManagedWindow) => {
    win.el.style.left = `${win.x}px`;
    win.el.style.top = `${win.y}px`;
    win.el.style.width = `${win.w}px`;
    win.el.style.height = `${win.h}px`;
  };

  const paintZ = () => {
    zOrder(stack).forEach((id, index) => {
      const win = wins.get(id);
      if (!win) return;
      win.el.style.zIndex = String(10 + index);
      win.el.toggleAttribute("data-active", id === stack.focused);
    });
  };

  // Desktop icons use click-to-select, click-again (or double-click) to open.
  let selectedIcon: HTMLElement | null = null;

  const clearSelection = () => {
    if (!selectedIcon) return;
    selectedIcon.classList.remove("is-selected");
    selectedIcon.removeAttribute("aria-current");
    selectedIcon = null;
  };

  const selectIcon = (icon: HTMLElement) => {
    if (selectedIcon === icon) return;
    clearSelection();
    icon.classList.add("is-selected");
    icon.setAttribute("aria-current", "true");
    selectedIcon = icon;
    const label = icon.querySelector(".os-icon-label")?.textContent?.trim() ?? "Icon";
    announce(`${label} selected. Click again or press Enter to open.`);
  };

  const syncUrl = (mode: "push" | "replace") => {
    const ref = stack.windows.find((item) => item.id === stack.focused);
    const url = ref?.url ?? "/";
    if (window.location.pathname === url) return;
    const state = { windows: stack.windows, focused: stack.focused };
    if (mode === "push") window.history.pushState(state, "", url);
    else window.history.replaceState(state, "", url);
  };

  const focusWindow = (id: string, mode: "push" | "replace" = "replace") => {
    const win = wins.get(id);
    if (!win) return;
    stack = focusInStack(stack, id);
    paintZ();
    if (mode === "push") syncUrl("push");
    else syncUrl("replace");
  };

  const openWindow = (id: string, opener?: HTMLElement | null) => {
    const win = wins.get(id);
    if (!win) return;

    const wasHidden = win.el.hidden;
    const alreadyFocused = !wasHidden && stack.focused === id;
    win.el.hidden = false;
    if (opener) win.opener = opener;
    stack = openInStack(stack, refFor(win.el));
    paintZ();
    syncUrl(alreadyFocused ? "replace" : "push");

    if (wasHidden) {
      win.el.focus({ preventScroll: true });
      announce(`${win.el.dataset.windowTitle ?? id} window opened`);
    }
  };

  const closeWindow = (id: string) => {
    const win = wins.get(id);
    if (!win || win.el.hidden) return;

    const hadFocus = win.el.contains(document.activeElement);
    win.el.hidden = true;
    win.el.removeAttribute("data-active");
    stack = closeInStack(stack, id);
    paintZ();
    syncUrl("replace");

    if (hadFocus) {
      const next = stack.focused ? wins.get(stack.focused) : null;
      if (next) next.el.focus({ preventScroll: true });
      else win.opener?.focus({ preventScroll: true });
    }
    announce(`${win.el.dataset.windowTitle ?? id} window closed`);
  };

  const maximizeWindow = (id: string) => {
    const win = wins.get(id);
    if (!win) return;

    if (win.maximized && win.previous) {
      Object.assign(win, win.previous);
      win.previous = undefined;
      win.maximized = false;
      win.el.removeAttribute("data-maximized");
      announce(`${win.el.dataset.windowTitle ?? id} window restored`);
    } else {
      win.previous = { x: win.x, y: win.y, w: win.w, h: win.h };
      win.x = 0;
      win.y = 0;
      win.w = host.clientWidth;
      win.h = host.clientHeight;
      win.maximized = true;
      win.el.setAttribute("data-maximized", "");
      announce(`${win.el.dataset.windowTitle ?? id} window zoomed`);
    }

    apply(win);
    focusWindow(id);
  };

  const menuFor = (el: HTMLElement) => el.querySelector<HTMLElement>("[data-window-menu-panel]");
  const menuButtonFor = (el: HTMLElement) => el.querySelector<HTMLElement>("[data-window-menu]");

  const closeMenus = (except?: HTMLElement) => {
    document.querySelectorAll<HTMLElement>("[data-window-menu-panel]").forEach((panel) => {
      if (panel === except) return;
      panel.classList.add("hidden");
      const win = panel.closest<HTMLElement>("[data-window]");
      const button = win ? menuButtonFor(win) : null;
      button?.setAttribute("aria-expanded", "false");
    });
  };

  const setKeyMode = (id: string, mode: "move" | "resize" | null) => {
    const win = wins.get(id);
    if (!win) return;
    win.keyMode = mode;
    if (mode) {
      win.el.focus({ preventScroll: true });
      announce(
        mode === "move"
          ? "Move mode. Use the arrow keys to move the window, Escape to finish."
          : "Resize mode. Use the arrow keys to resize the window, Escape to finish.",
      );
    }
  };

  const register = (el: HTMLElement) => {
    const id = el.dataset.windowId;
    if (!id || wins.has(id)) return;

    const win: ManagedWindow = {
      el,
      x: Number.parseFloat(el.style.left) || 0,
      y: Number.parseFloat(el.style.top) || 0,
      w: Number.parseFloat(el.style.width) || 640,
      h: Number.parseFloat(el.style.height) || 440,
      maximized: false,
      opener: null,
      keyMode: null,
    };
    wins.set(id, win);

    const dragHandle = el.querySelector<HTMLElement>("[data-window-drag]");
    if (dragHandle) {
      interact(dragHandle).draggable({
        ignoreFrom: "a, button, input, select, textarea",
        listeners: {
          start: () => focusWindow(id),
          move: (event) => {
            if (win.maximized) return;
            win.x = clamp(win.x + event.dx, 0, Math.max(0, host.clientWidth - win.w));
            win.y = clamp(win.y + event.dy, 0, Math.max(0, host.clientHeight - win.h));
            apply(win);
          },
        },
      });
    }

    interact(el).resizable({
      edges: { top: false, left: false, bottom: true, right: true },
      modifiers: [interact.modifiers.restrictSize({ min: { width: 280, height: 180 } })],
      listeners: {
        move: (event) => {
          if (win.maximized) return;
          win.w = Math.round(event.rect.width);
          win.h = Math.round(event.rect.height);
          apply(win);
        },
      },
    });

    el.addEventListener("pointerdown", () => focusWindow(id), { passive: true });
    el.addEventListener("focusin", () => focusWindow(id));

    el.querySelectorAll<HTMLElement>("[data-window-close]").forEach((button) =>
      button.addEventListener("click", () => closeWindow(id)),
    );
    el.querySelectorAll<HTMLElement>("[data-window-maximize]").forEach((button) =>
      button.addEventListener("click", () => maximizeWindow(id)),
    );

    menuButtonFor(el)?.addEventListener("click", (event) => {
      event.stopPropagation();
      const panel = menuFor(el);
      if (!panel) return;
      const willOpen = panel.classList.contains("hidden");
      closeMenus(panel);
      panel.classList.toggle("hidden", !willOpen);
      menuButtonFor(el)?.setAttribute("aria-expanded", String(willOpen));
      if (willOpen) panel.querySelector<HTMLElement>("[data-window-action]")?.focus();
    });

    el.querySelectorAll<HTMLElement>("[data-window-action]").forEach((button) =>
      button.addEventListener("click", () => {
        const action = button.dataset.windowAction;
        closeMenus();
        if (action === "close") closeWindow(id);
        else if (action === "zoom") maximizeWindow(id);
        else if (action === "move" || action === "resize") setKeyMode(id, action);
      }),
    );

    el.addEventListener("keydown", (event) => {
      if (!win.keyMode) return;
      if (event.key === "Escape" || event.key === "Enter") {
        event.preventDefault();
        event.stopPropagation();
        win.keyMode = null;
        announce("Finished.");
        return;
      }

      const step = event.shiftKey ? 1 : 10;
      const dx = event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0;
      const dy = event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0;
      if (!dx && !dy) return;

      event.preventDefault();
      if (win.keyMode === "move") {
        win.x = clamp(win.x + dx, 0, Math.max(0, host.clientWidth - win.w));
        win.y = clamp(win.y + dy, 0, Math.max(0, host.clientHeight - win.h));
        announce(`Moved to ${Math.round(win.x)}, ${Math.round(win.y)}.`);
      } else {
        win.w = Math.max(280, win.w + dx);
        win.h = Math.max(180, win.h + dy);
        announce(`Resized to ${Math.round(win.w)} by ${Math.round(win.h)}.`);
      }
      apply(win);
    });

    if (!el.hidden) {
      stack = openInStack(stack, refFor(el));
    }
  };

  const fetchWindow = async (url: string, opener: HTMLElement | null) => {
    const fragmentUrl = url.replace(/^\/apps\//, "/windows/");
    const response = await fetch(fragmentUrl, { headers: { Accept: "text/html" } });
    if (!response.ok) throw new Error(`Fragment ${fragmentUrl} returned ${response.status}`);

    const doc = new DOMParser().parseFromString(await response.text(), "text/html");
    const source = doc.querySelector<HTMLElement>("[data-window]");
    if (!source) throw new Error(`Fragment ${fragmentUrl} has no window`);

    const existingId = source.dataset.windowId;
    if (existingId && wins.has(existingId)) {
      openWindow(existingId, opener);
      return;
    }

    const el = document.importNode(source, true);
    el.hidden = false;
    host.append(el);
    register(el);
    const id = el.dataset.windowId;
    if (id) openWindow(id, opener);
  };

  host.querySelectorAll<HTMLElement>("[data-window]").forEach(register);
  stack = { windows: stack.windows, focused: stack.focused ?? stack.windows.at(-1)?.id ?? null };
  paintZ();
  window.history.replaceState(
    { windows: stack.windows, focused: stack.focused },
    "",
    window.location.href,
  );

  document.addEventListener("click", (event) => {
    const target = event.target as Element | null;
    const icon = target?.closest<HTMLElement>("[data-selectable]");

    if (!icon) clearSelection();

    // A pointer click selects; a second click on the selected icon opens it.
    // Keyboard activation (detail 0) opens straight away.
    if (icon && event.detail !== 0 && selectedIcon !== icon) {
      event.preventDefault();
      selectIcon(icon);
      return;
    }

    const link = target?.closest<HTMLAnchorElement>("a[href]");
    if (!link) return;

    const intercept = shouldIntercept({
      button: event.button,
      metaKey: event.metaKey,
      ctrlKey: event.ctrlKey,
      shiftKey: event.shiftKey,
      altKey: event.altKey,
      defaultPrevented: event.defaultPrevented,
      href: link.getAttribute("href"),
      target: link.getAttribute("target"),
      download: link.hasAttribute("download"),
      siteOrigin: window.location.origin,
    });
    if (!intercept) return;

    const url = new URL(link.href, window.location.origin);
    const byUrl = [...wins.values()].find((win) => win.el.dataset.url === url.pathname);
    const id = link.dataset.openWindow ?? (url.pathname.replace(/^\/apps\//, "").replace(/\/$/, "") || "disk");
    event.preventDefault();

    if (byUrl) openWindow(byUrl.el.dataset.windowId ?? id, link);
    else if (wins.has(id)) openWindow(id, link);
    else fetchWindow(url.pathname, link).catch(() => window.location.assign(url.pathname));
  });

  document.addEventListener("click", (event) => {
    if (!(event.target as Element)?.closest("[data-window-menu]")) closeMenus();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      const openMenu = document.querySelector<HTMLElement>("[data-window-menu-panel]:not(.hidden)");
      if (openMenu) {
        event.preventDefault();
        const win = openMenu.closest<HTMLElement>("[data-window]");
        closeMenus();
        if (win) menuButtonFor(win)?.focus();
        return;
      }
    }

    if (event.key !== "Escape" || !stack.focused) return;
    const win = wins.get(stack.focused);
    if (!win || win.el.hidden || win.keyMode) return;
    event.preventDefault();
    closeWindow(stack.focused);
  });

  window.addEventListener("popstate", (event) => {
    const next = event.state as { windows?: WindowRef[]; focused?: string | null } | null;
    if (!next?.windows) return;

    const nextIds = new Set(next.windows.map((ref) => ref.id));
    for (const id of [...wins.keys()]) {
      if (nextIds.has(id)) continue;
      const win = wins.get(id);
      if (win) win.el.hidden = true;
    }

    stack = { windows: next.windows, focused: next.focused ?? null };
    paintZ();

    const missing = next.windows.filter((ref) => !wins.has(ref.id));
    Promise.all(
      missing.map((ref) => fetchWindow(ref.url, null).catch(() => undefined)),
    ).then(() => {
      if (stack.focused) {
        const win = wins.get(stack.focused);
        win?.el.focus({ preventScroll: true });
      }
    });
  });
}
