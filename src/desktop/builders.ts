import type {
  AppNode,
  CollectionName,
  CollectionNode,
  DesktopNode,
  FolderNode,
  IconName,
  LinkNode,
  ViewName,
  WindowSize,
} from "./types";

interface BaseOptions {
  title: string;
  icon?: IconName;
  path?: string;
  summary?: string;
  order?: number;
  onDesktop?: boolean;
  defaultOpen?: boolean;
  notify?: boolean;
  size?: WindowSize;
}

const DEFAULTS = {
  icon: "doc" as IconName,
  summary: "",
  order: 0,
  onDesktop: false,
  defaultOpen: false,
  notify: false,
  size: { width: 640, height: 440 } as WindowSize,
};

function base(id: string, options: BaseOptions) {
  return {
    id,
    title: options.title,
    icon: options.icon ?? DEFAULTS.icon,
    path: options.path ?? id,
    summary: options.summary ?? DEFAULTS.summary,
    order: options.order ?? DEFAULTS.order,
    onDesktop: options.onDesktop ?? DEFAULTS.onDesktop,
    defaultOpen: options.defaultOpen ?? DEFAULTS.defaultOpen,
    notify: options.notify ?? DEFAULTS.notify,
    size: options.size ?? DEFAULTS.size,
  };
}

export function folder(
  id: string,
  options: BaseOptions & { children: DesktopNode[] },
): FolderNode {
  return {
    ...base(id, { icon: "folder", ...options }),
    kind: "folder",
    view: "icons",
    children: options.children,
  };
}

export function collection(
  id: string,
  options: BaseOptions & {
    source: CollectionName;
    view?: Extract<ViewName, "icons" | "list" | "reader">;
  },
): CollectionNode {
  return {
    ...base(id, options),
    kind: "collection",
    view: options.view ?? "icons",
    source: options.source,
  };
}

export function app(
  id: string,
  options: BaseOptions & {
    content?: string;
    component?: string;
    embed?: string;
    minWidth?: number;
  },
): AppNode {
  const { content, component, embed, minWidth, ...rest } = options;
  return {
    ...base(id, rest),
    kind: "app",
    view: embed ? "embed" : "page",
    content,
    component,
    embed,
    minWidth,
  };
}

export function link(
  id: string,
  options: BaseOptions & { href: string },
): LinkNode {
  const { href, ...rest } = options;
  return {
    ...base(id, rest),
    kind: "link",
    view: "none",
    href,
  };
}

/** The first node is the root of the desktop tree. */
export function defineDesktop(
  nodes: [FolderNode, ...DesktopNode[]],
): FolderNode {
  return nodes[0];
}
