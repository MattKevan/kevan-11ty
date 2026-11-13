export type IconName =
  | "disk"
  | "folder"
  | "doc"
  | "readme"
  | "about"
  | "app"
  | "news";

export type ViewName = "icons" | "list" | "reader" | "page" | "embed";

export type CollectionName =
  | "articles"
  | "work"
  | "projects"
  | "artwork"
  | "pages";

export type WindowSize = { width: number; height: number };

interface BaseNode {
  id: string;
  title: string;
  icon: IconName;
  /** URL segment. The root uses an empty path. */
  path: string;
  summary: string;
  order: number;
  onDesktop: boolean;
  defaultOpen: boolean;
  notify: boolean;
  size: WindowSize;
}

export type FolderNode = BaseNode & {
  kind: "folder";
  view: "icons";
  children: DesktopNode[];
};

export type CollectionNode = BaseNode & {
  kind: "collection";
  view: "icons" | "list" | "reader";
  source: CollectionName;
};

export type AppNode = BaseNode & {
  kind: "app";
  view: "page" | "embed";
  content?: string;
  component?: string;
  embed?: string;
  minWidth?: number;
};

export type LinkNode = BaseNode & {
  kind: "link";
  view: "none";
  href: string;
};

export type DesktopNode = FolderNode | CollectionNode | AppNode | LinkNode;

/** A node that occupies a URL and can be shown in a window. */
export type SupportedNode = Exclude<DesktopNode, LinkNode>;
