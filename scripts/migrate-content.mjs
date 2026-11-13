import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import matter from "gray-matter";

const root = "src/content";
const htmlStart = /^<(div|p|figure|img|section|table|ul|ol|blockquote)\b/i;

/** Remove fenced code blocks, where Liquid and HTML are documentation. */
function withoutFences(markdown) {
  return markdown.replace(/^```[\s\S]*?^```/gm, "").replace(/^~~~[\s\S]*?^~~~/gm, "");
}

/** True when a body contains Liquid outside a fenced code block. */
export function findLiquid(markdown) {
  return /\{\{|\{%/.test(withoutFences(markdown));
}

/** True when a body starts with raw HTML but does not declare the format. */
export function isUndeclaredHtml(data, markdown) {
  const firstLine = markdown.split("\n").find((line) => line.trim())?.trim() ?? "";
  return htmlStart.test(firstLine) && data.body_format !== "html";
}

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : path.endsWith(".md") ? [path] : [];
  });
}

function main() {
  const htmlBodies = [];
  const liquidBodies = [];

  for (const path of files(root)) {
    const { data, content } = matter(readFileSync(path, "utf8"));
    if (isUndeclaredHtml(data, content)) htmlBodies.push(path);
    if (findLiquid(content)) liquidBodies.push(path);
  }

  for (const path of htmlBodies) console.log(`HTML-BODY ${path}`);
  for (const path of liquidBodies) console.log(`LIQUID ${path}`);

  if (htmlBodies.length || liquidBodies.length) {
    console.log(
      `\n${htmlBodies.length} undeclared HTML bodies, ${liquidBodies.length} files with Liquid tags.`,
    );
    process.exit(1);
  }

  console.log("content bodies: ok");
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main();
