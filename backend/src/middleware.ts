import { Plan } from "@prisma/client";
import type { RequestHandler } from "express";
import { getTokenFromRequest, readAuthToken } from "./auth.js";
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
  const token = getTokenFromRequest(req);
  if (typeof token !== "string") {
    res.status(401).json({ error: "Please sign in to continue." });
    return;
  }

  const userId = readAuthToken(token);
  if (!userId) {
    res.status(401).json({ error: "Your session has expired. Please sign in again." });
    return;
  }

  void prisma.user
    .findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        plan: true,
        role: true,
        stripeCustomerId: true,
        stripeSubscriptionStatus: true,
      },
    })
    .then((user) => {
      if (!user) {
        res.status(401).json({ error: "Your account could not be found." });
        return;
      }
      req.user = user;
      next();
    })
    .catch(next);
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
