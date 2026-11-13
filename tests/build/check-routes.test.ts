import { expect, test } from "vitest";
import { spawnSync } from "node:child_process";

test("the route checker passes on a built site", () => {
  const run = spawnSync("node", ["scripts/check-routes.mjs"], { encoding: "utf8" });
  expect(run.status, run.stdout + run.stderr).toBe(0);
});
