import { expect, test } from "vitest";
import { VIEW_NAMES } from "../../src/desktop/views/names";

test("every view name in the contract is registered", () => {
  expect([...VIEW_NAMES].sort()).toEqual(["embed", "icons", "list", "page", "reader"]);
});
