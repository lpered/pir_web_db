import assert from "node:assert/strict";
import test from "node:test";
import {
  getPaddleClient,
  hasPaddleSubscriptionAccess,
  isNewerPaddleEvent,
} from "./paddle.js";

test("Paddle access grants active, trialing, paused, and past-due subscriptions", () => {
  for (const status of ["active", "trialing", "paused", "past_due"]) {
    assert.equal(hasPaddleSubscriptionAccess(status), true, `${status} should grant access`);
  }
  for (const status of ["canceled", "inactive", "unknown"]) {
    assert.equal(hasPaddleSubscriptionAccess(status), false, `${status} should not grant access`);
  }
});

test("Paddle event ordering rejects duplicate and stale events", () => {
  const existing = new Date("2026-03-01T10:00:00.000Z");
  assert.equal(isNewerPaddleEvent(existing, new Date("2026-03-01T10:00:00.000Z")), false);
  assert.equal(isNewerPaddleEvent(existing, new Date("2026-03-01T09:59:59.000Z")), false);
  assert.equal(isNewerPaddleEvent(existing, new Date("2026-03-01T10:00:01.000Z")), true);
  assert.equal(isNewerPaddleEvent(null, existing), true);
});

test("Paddle client refuses to guess the environment", () => {
  const originalApiKey = process.env.PADDLE_API_KEY;
  const originalEnvironment = process.env.PADDLE_ENVIRONMENT;
  process.env.PADDLE_API_KEY = "test-placeholder";
  delete process.env.PADDLE_ENVIRONMENT;
  try {
    assert.throws(getPaddleClient, /PADDLE_ENVIRONMENT must be explicitly set/);
  } finally {
    if (originalApiKey === undefined) delete process.env.PADDLE_API_KEY;
    else process.env.PADDLE_API_KEY = originalApiKey;
    if (originalEnvironment === undefined) delete process.env.PADDLE_ENVIRONMENT;
    else process.env.PADDLE_ENVIRONMENT = originalEnvironment;
  }
});
