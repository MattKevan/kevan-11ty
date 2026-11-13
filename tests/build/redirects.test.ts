import { expect, test } from "vitest";
import { assertNoChains } from "../../src/integrations/redirects";

const rule = (from: string, to: string) => ({ from, to, status: 301 });

test("a target that is another redirect source is a chain", () => {
  expect(() => assertNoChains([rule("/a/", "/b/"), rule("/b/", "/c/")])).toThrow(/chain/);
});

test("a wildcard source also catches chains", () => {
  expect(() => assertNoChains([rule("/a/*", "/b/:splat"), rule("/b/x/", "/c/")])).toThrow(/chain/);
});

test("independent rules pass", () => {
  expect(() => assertNoChains([rule("/a/", "/b/"), rule("/c/", "/d/")])).not.toThrow();
});
