import { isIconName } from "./icons";
import type { DesktopNode, FolderNode } from "./types";

export type ProblemCode =
  | "duplicate-id"
  | "duplicate-path"
  | "invalid-slug"
  | "unknown-icon"
  | "reserved-path"
  | "unknown-collection"
  | "app-source-count"
  | "embed-not-same-origin"
  | "embed-missing-min-width"
  | "duplicate-order"
  | "link-with-view";

export type Problem = {
  code: ProblemCode;
  nodeId: string;
  message: string;
};

export type ValidationContext = {
  collections: readonly string[];
  reserved: readonly string[];
};

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const problem = (
  code: ProblemCode,
  nodeId: string,
  message: string,
): Problem => ({ code, nodeId, message });

/**
 * Walk the tree once and collect every structural problem. The build calls
 * `assertValidTree`; tests call this directly.
 */
export function validateTree(
  root: FolderNode,
  context: ValidationContext,
): Problem[] {
  const problems: Problem[] = [];
  const ids = new Set<string>();
  const paths = new Set<string>();

  const visit = (
    node: DesktopNode,
    ancestry: string[],
    depth: number,
    orders: Map<number, string>,
  ) => {
    if (ids.has(node.id)) {
      problems.push(problem("duplicate-id", node.id, `Duplicate id "${node.id}"`));
    }
    ids.add(node.id);

    const path = [...ancestry, node.path].filter(Boolean).join("/");
    if (path && paths.has(path)) {
      problems.push(problem("duplicate-path", node.id, `Duplicate path "/${path}/"`));
    }
    if (path) paths.add(path);

    if (!SLUG.test(node.id)) {
      problems.push(problem("invalid-slug", node.id, `${node.id} has an invalid id`));
    }

    const segments = [node.path, ...ancestry];
    for (const segment of segments) {
      if (!segment) continue;
      if (!SLUG.test(segment)) {
        problems.push(
          problem("invalid-slug", node.id, `${node.id} has the invalid path segment "${segment}"`),
        );
        break;
      }
    }
    // Reserved names only collide at the top level, where /apps/<name>/ would
    // shadow /admin/, /octanaut/ or a generated artifact.
    if (depth === 1 && context.reserved.includes(node.path)) {
      problems.push(
        problem("reserved-path", node.id, `${node.id} uses the reserved path "${node.path}"`),
      );
    }

    if (!isIconName(node.icon)) {
      problems.push(problem("unknown-icon", node.id, `${node.id} uses the unknown icon "${node.icon}"`));
    }

    const previous = orders.get(node.order);
    if (previous) {
      problems.push(
        problem("duplicate-order", node.id, `${node.id} and ${previous} share order ${node.order}`),
      );
    } else {
      orders.set(node.order, node.id);
    }

    if (node.kind === "link") {
      if (node.view !== "none") {
        problems.push(problem("link-with-view", node.id, `${node.id} is a link but has a view`));
      }
      return;
    }

    if (node.kind === "app") {
      const sources = [node.content, node.component, node.embed].filter(Boolean);
      if (sources.length !== 1) {
        problems.push(
          problem("app-source-count", node.id, `${node.id} needs exactly one of content, component or embed`),
        );
      }
      if (node.embed) {
        if (!node.minWidth) {
          problems.push(
            problem("embed-missing-min-width", node.id, `${node.id} embeds without a minWidth`),
          );
        }
        try {
          if (new URL(node.embed, "https://kevan.tv").origin !== "https://kevan.tv") {
            problems.push(
              problem("embed-not-same-origin", node.id, `${node.id} embeds an off-site URL`),
            );
          }
        } catch {
          problems.push(problem("embed-not-same-origin", node.id, `${node.id} has an invalid embed URL`));
        }
      }
    }

    if (node.kind === "collection" && !context.collections.includes(node.source)) {
      problems.push(
        problem("unknown-collection", node.id, `${node.id} reads the unknown collection "${node.source}"`),
      );
    }

    if (node.kind === "folder") {
      const childOrders = new Map<number, string>();
      for (const child of node.children) {
        visit(child, path ? path.split("/") : [], depth + 1, childOrders);
      }
    }
  };

  visit(root, [], 0, new Map());
  return problems;
}

export function assertValidTree(root: FolderNode, context: ValidationContext): void {
  const problems = validateTree(root, context);
  if (!problems.length) return;
  throw new Error(
    `Invalid desktop tree:\n${problems.map((p) => `- [${p.code}] ${p.message}`).join("\n")}`,
  );
}
