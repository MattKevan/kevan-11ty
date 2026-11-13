import { marked } from "marked";

/**
 * Render a content body. The format is declared in front matter, never guessed:
 * raw HTML bodies would otherwise be mangled by the Markdown parser.
 */
export function renderBody(body: string, format: "markdown" | "html"): string {
  if (format === "html") return body;
  return marked.parse(body, { breaks: true, gfm: true }) as string;
}
