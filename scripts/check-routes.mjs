import { existsSync, readFileSync } from "node:fs";

const site = "https://kevan.tv";
const failures = [];
let checked = 0;

const fail = (url, reason) => failures.push(`FAIL ${url} ${reason}`);
const pass = (url) => { checked++; console.log(`PASS ${url}`); };

const fileFor = (pathname) =>
  pathname.endsWith("/") ? `dist${pathname}index.html` : `dist${pathname}`;

const sitemap = readFileSync("dist/sitemap.xml", "utf8");
const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);

for (const url of urls) {
  const pathname = new URL(url).pathname;
  const file = fileFor(pathname);
  if (!existsSync(file)) { fail(url, "missing file"); continue; }
  const html = readFileSync(file, "utf8");

  const h1s = html.match(/<h1\b/g) ?? [];
  if (h1s.length !== 1) fail(url, `${h1s.length} h1 elements`);
  if (!/<title>[^<]+<\/title>/.test(html)) fail(url, "missing title");
  if (!/<meta name="description" content="[^"]+"/.test(html)) fail(url, "missing description");
  if (!/<link rel="canonical" href="[^"]+"/.test(html)) fail(url, "missing canonical");
  if (/rel="canonical" href="[^"]*\?/.test(html)) fail(url, "canonical has a query string");
  if (!html.includes("<main")) fail(url, "missing main");
  if (pathname.startsWith("/apps/")) {
    if (!html.includes("data-window")) fail(url, "missing window");
    if (!html.includes("data-url=")) fail(url, "missing data-url");
    if (!html.includes("data-view=")) fail(url, "missing data-view");
  }
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length >= 3 && !html.includes("prose")) fail(url, "entry has no body");

  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  if (canonical && canonical !== url) fail(url, `canonical points at ${canonical}`);
  if (!failures.some((entry) => entry.includes(` ${url} `))) pass(url);
}

// Window fragments mirror every app URL.
for (const url of urls) {
  const pathname = new URL(url).pathname;
  if (pathname === "/") continue;
  const windowPath = pathname.replace(/^\/apps\//, "/windows/");
  const file = fileFor(windowPath);
  if (!existsSync(file)) { fail(windowPath, "missing fragment"); continue; }
  const html = readFileSync(file, "utf8");
  if (!html.includes('name="robots" content="noindex"')) fail(windowPath, "not noindex");
  if (!html.includes("data-window")) fail(windowPath, "no window markup");
  if (html.includes("<nav")) fail(windowPath, "contains navigation");
  if (!failures.some((entry) => entry.includes(` ${windowPath} `))) pass(windowPath);
}

// Redirects: single hop, and every static target exists.
const redirects = readFileSync("dist/_redirects", "utf8")
  .split("\n")
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith("#"))
  .map((line) => line.split(/\s+/));

const exactSources = new Set(redirects.filter(([from]) => !from.endsWith("*")).map(([from]) => from));
const wildcardSources = redirects
  .filter(([from]) => from.endsWith("*"))
  .map(([from]) => from.slice(0, -1));
for (const [from, to] of redirects) {
  if (exactSources.has(to) || wildcardSources.some((prefix) => to.startsWith(prefix))) {
    fail(from, `redirect chain to ${to}`);
  }
  if (to.includes(":splat") || to === "/") continue;
  if (!existsSync(fileFor(to))) fail(from, `target ${to} is not built`);
}

console.log(`\n${checked} routes checked, ${failures.length} failures`);
for (const failure of failures) console.log(failure);
process.exit(failures.length ? 1 : 0);
