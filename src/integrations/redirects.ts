import { writeFileSync } from "node:fs";
import { join } from "node:path";
import type { AstroIntegration } from "astro";

type Rule = { from: string; to: string; status: number };

/** Legacy redirects that no tree node covers any more. */
const legacy: Rule[] = [
  { from: "/articles/*", to: "/apps/news/:splat", status: 301 },
  { from: "/work/*", to: "/apps/work/:splat", status: 301 },
  { from: "/projects/*", to: "/apps/projects/:splat", status: 301 },
  { from: "/artwork/*", to: "/apps/artwork/:splat", status: 301 },
  { from: "/articles/", to: "/apps/news/", status: 301 },
  { from: "/work/", to: "/apps/work/", status: 301 },
  { from: "/projects/", to: "/apps/projects/", status: 301 },
  { from: "/artwork/", to: "/apps/artwork/", status: 301 },
  { from: "/bbc/", to: "/", status: 301 },
  { from: "/bbc/*", to: "/", status: 301 },
  {
    from: "/2020/12/14/the-best-sites-for-public-domain-art-and-illustration/",
    to: "/apps/news/the-best-sites-for-public-domain-art-and-illustration/",
    status: 301,
  },
  {
    from: "/2021/12/17/training-stylegan-with-a-custom-dataset/",
    to: "/apps/news/training-stylegan-with-a-custom-dataset/",
    status: 301,
  },
  {
    from: "/2019/06/24/how-to-set-up-a-gopher-server-on-a-raspberry-pi/",
    to: "/apps/news/how-to-set-up-a-gopher-server-on-a-raspberry-pi/",
    status: 301,
  },
];

/** Fail when a redirect target is itself a redirect source. */
export function assertNoChains(rules: Rule[]): void {
  const sources = new Set(rules.map((rule) => rule.from.replace(/\*$/, "")));
  for (const rule of rules) {
    if (sources.has(rule.to)) {
      throw new Error(`Redirect chain: ${rule.from} → ${rule.to} is also a redirect source`);
    }
  }
}

export default function redirects(): AstroIntegration {
  return {
    name: "kevan-redirects",
    hooks: {
      "astro:build:done": ({ dir }) => {
        assertNoChains(legacy);
        const body = legacy.map((rule) => `${rule.from}  ${rule.to}  ${rule.status}`).join("\n");
        writeFileSync(join(dir.pathname, "_redirects"), `${body}\n`);
      },
    },
  };
}
