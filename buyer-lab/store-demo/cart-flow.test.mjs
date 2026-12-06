import test from "node:test";
import assert from "node:assert/strict";
import { resolveCartAction } from "./cart-flow.mjs";

test("empty selection cannot proceed", () => {
  assert.equal(resolveCartAction([], new Map()), "empty");
});

test("no active offers routes the cart to a written quote", () => {
  assert.equal(resolveCartAction(["ARAZVERA-L2-ITEM-001"], new Map()), "quote");
});

test("a mixed offered and unoffered selection routes to a written quote", () => {
  const offers = new Map([["ARAZVERA-L2-ITEM-001", { price_minor: 1000 }]]);
  assert.equal(
    resolveCartAction(["ARAZVERA-L2-ITEM-001", "ARAZVERA-L3-ITEM-002"], offers),
    "quote"
  );
});

test("only a fully offered selection may continue to account checkout", () => {
  const offers = new Map([
    ["ARAZVERA-L2-ITEM-001", { price_minor: 1000 }],
    ["ARAZVERA-L3-ITEM-002", { price_minor: 2000 }]
  ]);
  assert.equal(
    resolveCartAction(["ARAZVERA-L2-ITEM-001", "ARAZVERA-L3-ITEM-002"], offers),
    "checkout"
  );
});

test("malformed offer state fails closed to a written quote", () => {
  assert.equal(resolveCartAction(["ARAZVERA-L2-ITEM-001"], {}), "quote");
});
