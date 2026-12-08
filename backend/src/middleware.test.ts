import assert from "node:assert/strict";
import test from "node:test";
import { Plan } from "@prisma/client";
import { hasLessonAccess, hasPlan } from "./middleware.js";

test("lesson access requires the lesson plan or a higher plan", () => {
  assert.equal(hasPlan(Plan.FREE, Plan.FREE), true);
  assert.equal(hasPlan(Plan.FREE, Plan.PRO), false);
  assert.equal(hasPlan(Plan.PRO, Plan.FREE), true);
  assert.equal(hasPlan(Plan.PRO, Plan.PRO), true);
  assert.equal(hasPlan(Plan.PRO, Plan.PREMIUM), false);
  assert.equal(hasPlan(Plan.PREMIUM, Plan.PREMIUM), true);
});

test("Pro and Premium can open every lesson track; Free only opens Free lessons", () => {
  assert.equal(hasLessonAccess(Plan.FREE, Plan.FREE), true);
  assert.equal(hasLessonAccess(Plan.FREE, Plan.PRO), false);
  assert.equal(hasLessonAccess(Plan.FREE, Plan.PREMIUM), false);
  assert.equal(hasLessonAccess(Plan.PRO, Plan.PREMIUM), true);
  assert.equal(hasLessonAccess(Plan.PREMIUM, Plan.PREMIUM), true);
});
