import type { Lesson, Plan, Role, User } from "@prisma/client";

declare global {
  namespace Express {
    interface Request {
      user?: Pick<
        User,
        "id" | "email" | "plan" | "role" | "stripeCustomerId" | "stripeSubscriptionStatus" | "paddleCustomerId"
      >;
      lesson?: Lesson;
    }
  }
}

export {};
