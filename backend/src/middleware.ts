import { Plan } from "@prisma/client";
import type { RequestHandler } from "express";
import { getClerkUserId, getVerifiedClerkEmail } from "./auth.js";
import { linkPaddleCustomerToUser } from "./paddle.js";
import { prisma } from "./prisma.js";

const planLevel: Record<Plan, number> = {
  [Plan.FREE]: 0,
  [Plan.PRO]: 1,
  [Plan.PREMIUM]: 2,
};

export function hasPlan(userPlan: Plan, requiredPlan: Plan): boolean {
  return planLevel[userPlan] >= planLevel[requiredPlan];
}

export function hasLessonAccess(userPlan: Plan, lessonPlan: Plan): boolean {
  return userPlan !== Plan.FREE || lessonPlan === Plan.FREE;
}

export const requireAuth: RequestHandler = (req, res, next) => {
  void (async () => {
    const clerkUserId = await getClerkUserId(req);
    if (!clerkUserId) {
      res.status(401).json({ error: "Please sign in to continue." });
      return;
    }

    const email = await getVerifiedClerkEmail(clerkUserId);
    if (!email) {
      res.status(401).json({ error: "A verified email address is required." });
      return;
    }

    let user = await prisma.user.findUnique({
      where: { clerkUserId },
    });
    if (!user) {
      user = await prisma.user.findUnique({ where: { email } });
      if (user) {
        user = await prisma.user.update({
          where: { id: user.id },
          data: { clerkUserId },
        });
      } else {
        user = await prisma.user.create({
          data: { clerkUserId, email },
        });
      }
    }

    user = await linkPaddleCustomerToUser(user);
    req.user = user;
    next();
  })().catch(next);
};

export const requireAdmin: RequestHandler = (req, res, next) => {
  if (req.user?.role !== "ADMIN") {
    res.status(403).json({ error: "Administrator access is required." });
    return;
  }
  next();
};

export const loadLesson: RequestHandler = (req, res, next) => {
  void prisma.lesson
    .findUnique({ where: { slug: req.params.slug } })
    .then((lesson) => {
      if (!lesson) {
        res.status(404).json({ error: "Lesson not found." });
        return;
      }
      req.lesson = lesson;
      next();
    })
    .catch(next);
};

export const requireLessonAccess: RequestHandler = (req, res, next) => {
  if (!req.user || !req.lesson) {
    res.status(500).json({ error: "Lesson access could not be checked." });
    return;
  }
  if (!hasLessonAccess(req.user.plan, req.lesson.requiredPlan)) {
    res.status(403).json({
      error: "This lesson is locked for your plan.",
      requiredPlan: req.lesson.requiredPlan,
    });
    return;
  }
  next();
};
