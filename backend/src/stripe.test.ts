import assert from "node:assert/strict";
import test from "node:test";
import { hasPremiumSubscriptionAccess, isValidPremiumPrice } from "./stripe.js";

test("Premium access follows paid subscription states only", () => {
  assert.equal(hasPremiumSubscriptionAccess("active"), true);
  assert.equal(hasPremiumSubscriptionAccess("trialing"), true);
  assert.equal(hasPremiumSubscriptionAccess("past_due"), false);
  assert.equal(hasPremiumSubscriptionAccess("incomplete"), false);
  assert.equal(hasPremiumSubscriptionAccess("canceled"), false);
});

test("Premium Price must be active, EUR 1.00, and monthly", () => {
  const price = {
    active: true,
    currency: "eur",
    unit_amount: 100,
    recurring: { interval: "month", interval_count: 1 },
  };
  assert.equal(isValidPremiumPrice(price), true);
  assert.equal(isValidPremiumPrice({ ...price, unit_amount: 200 }), false);
  assert.equal(isValidPremiumPrice({ ...price, currency: "gbp" }), false);
  assert.equal(isValidPremiumPrice({ ...price, recurring: { interval: "year", interval_count: 1 } }), false);
  assert.equal(isValidPremiumPrice({ ...price, active: false }), false);
});
