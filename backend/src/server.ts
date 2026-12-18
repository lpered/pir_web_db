import bcrypt from "bcryptjs";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { Plan, Prisma } from "@prisma/client";
import jwt from "jsonwebtoken";
import Stripe from "stripe";
import { z } from "zod";
import { assertAuthConfig, clearAuthCookie, setAuthCookie } from "./auth.js";
import { loadLesson, hasLessonAccess, hasPlan, requireAdmin, requireAuth, requireLessonAccess } from "./middleware.js";
import { makePdf } from "./pdf.js";
import { prisma } from "./prisma.js";
import {
  createBillingPortalSession,
  createPremiumCheckoutSession,
  getStripeClient,
  hasPremiumSubscriptionAccess,
  processStripeEvent,
  StripeConfigurationError,
} from "./stripe.js";

const app = express();
const port = Number(process.env.PORT ?? 4000);
const frontendOrigin = process.env.FRONTEND_ORIGIN;

assertAuthConfig();
if (!frontendOrigin) {
  throw new Error("FRONTEND_ORIGIN must be set to the frontend's exact browser origin.");
}
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be a valid TCP port.");
}

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: frontendOrigin, credentials: true }));

type AsyncHandler = (req: express.Request, res: express.Response) => Promise<void>;
const asyncRoute = (handler: AsyncHandler): express.RequestHandler => (req, res, next) => {
  void handler(req, res).catch(next);
};

app.post(
  "/api/stripe/webhook",
  express.raw({ type: "application/json", limit: "1mb" }),
  asyncRoute(async (req, res) => {
    const signature = req.header("stripe-signature");
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!webhookSecret) {
      res.status(503).json({ error: "Stripe webhooks are not configured on the server." });
      return;
    }
    if (!signature || !Buffer.isBuffer(req.body)) {
      res.status(400).json({ error: "A Stripe signature and raw request body are required." });
      return;
    }

    let event: Stripe.Event;
    try {
      event = getStripeClient().webhooks.constructEvent(req.body, signature, webhookSecret);
    } catch (error) {
      if (error instanceof Stripe.errors.StripeSignatureVerificationError || error instanceof SyntaxError) {
        res.status(400).json({ error: "The Stripe webhook signature or payload is invalid." });
        return;
      }
      throw error;
    }

    await processStripeEvent(event);
    res.json({ received: true });
  }),
);

app.use(express.json({ limit: "128kb" }));
app.use(cookieParser());

const accountSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(8).max(128),
}).strict();

const publicUser = (user: {
  id: string;
  email: string;
  plan: Plan;
  role: string;
  stripeCustomerId?: string | null;
}) => ({
  id: user.id,
  email: user.email,
  plan: user.plan,
  role: user.role,
  hasBillingProfile: Boolean(user.stripeCustomerId),
});

app.get(
  "/health",
  asyncRoute(async (_req, res) => {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ok" });
  }),
);

app.get("/api/plans", (_req, res) => {
  res.json([
    { id: Plan.FREE, name: "Free", price: 0, currency: "EUR", features: ["3 introductory lessons"] },
    { id: Plan.PRO, name: "Pro", price: 0, currency: "EUR", features: ["All 9 lessons", "Quizzes", "PDF downloads"] },
    { id: Plan.PREMIUM, name: "Premium", price: 1, currency: "EUR", interval: "month", features: ["Everything in Pro", "Workshops", "Certificates"] },
  ]);
});

app.post(
  "/api/auth/register",
  asyncRoute(async (req, res) => {
    const input = accountSchema.parse(req.body);
    const email = input.email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(input.password, 12);
    try {
      const user = await prisma.user.create({
        data: { email, passwordHash },
        select: { id: true, email: true, plan: true, role: true },
      });
      setAuthCookie(res, user.id);
      res.status(201).json({ user: publicUser(user) });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        res.status(409).json({ error: "An account with that email already exists." });
        return;
      }
      throw error;
    }
  }),
);

app.post(
  "/api/auth/login",
  asyncRoute(async (req, res) => {
    const input = accountSchema.parse(req.body);
    const user = await prisma.user.findUnique({
      where: { email: input.email.trim().toLowerCase() },
    });
    if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
      res.status(401).json({ error: "Email or password is incorrect." });
      return;
    }
    setAuthCookie(res, user.id);
    res.json({ user: publicUser(user) });
  }),
);

app.post("/api/auth/logout", (_req, res) => {
  clearAuthCookie(res);
  res.status(204).end();
});

app.get(
  "/api/auth/me",
  requireAuth,
  (req, res) => {
    if (!req.user) {
      res.status(401).json({ error: "Please sign in to continue." });
      return;
    }
    res.json({ user: publicUser(req.user) });
  },
);

app.post(
  "/api/checkout",
  requireAuth,
  asyncRoute(async (req, res) => {
    const { plan } = z.object({ plan: z.nativeEnum(Plan) }).strict().parse(req.body);
    const user = req.user;
    if (!user) {
      res.status(401).json({ error: "Please sign in to continue." });
      return;
    }

    const subscriptionStatus = user.stripeSubscriptionStatus;
    const hasUnendedSubscription = subscriptionStatus !== null &&
      subscriptionStatus !== "canceled" &&
      subscriptionStatus !== "incomplete_expired";

    if (hasUnendedSubscription) {
      res.status(409).json({ error: "Manage or cancel your existing Premium subscription before changing plans." });
      return;
    }

    if (plan === Plan.PREMIUM) {
      const priceId = process.env.STRIPE_PREMIUM_PRICE_ID;
      if (!process.env.STRIPE_SECRET_KEY || !process.env.STRIPE_WEBHOOK_SECRET || !priceId) {
        res.status(503).json({ error: "Premium billing is not fully configured yet." });
        return;
      }
      const session = await createPremiumCheckoutSession({
        userId: user.id,
        email: user.email,
        stripeCustomerId: user.stripeCustomerId,
        frontendOrigin,
        priceId,
      });
      if (!session.url) {
        throw new Error("Stripe did not return a Checkout URL.");
      }
      res.json({ url: session.url });
      return;
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { plan },
      select: { id: true, email: true, plan: true, role: true, stripeCustomerId: true },
    });
    res.json({ user: publicUser(updated), message: "Your €0 plan is now active." });
  }),
);

app.post(
  "/api/billing/portal",
  requireAuth,
  asyncRoute(async (req, res) => {
    const user = req.user;
    if (!user) {
      res.status(401).json({ error: "Please sign in to continue." });
      return;
    }
    if (!user.stripeCustomerId) {
      res.status(404).json({ error: "No Stripe billing profile exists for this account." });
      return;
    }
    const session = await createBillingPortalSession({
      customerId: user.stripeCustomerId,
      frontendOrigin,
    });
    res.json({ url: session.url });
  }),
);

app.get(
  "/api/lessons",
  requireAuth,
  asyncRoute(async (req, res) => {
    const user = req.user;
    if (!user) {
      res.status(401).json({ error: "Please sign in to continue." });
      return;
    }
    const [lessons, progress] = await Promise.all([
      prisma.lesson.findMany({
        orderBy: { order: "asc" },
        select: { id: true, slug: true, title: true, category: true, description: true, requiredPlan: true, order: true },
      }),
      prisma.progress.findMany({ where: { userId: user.id }, select: { lessonId: true, completedAt: true } }),
    ]);
    const completedById = new Map(progress.map((item) => [item.lessonId, item.completedAt]));
    res.json({
      lessons: lessons.map((lesson) => ({
        ...lesson,
        locked: !hasLessonAccess(user.plan, lesson.requiredPlan),
        completedAt: completedById.get(lesson.id) ?? null,
      })),
    });
  }),
);

app.get(
  "/api/lessons/:slug",
  requireAuth,
  loadLesson,
  requireLessonAccess,
  asyncRoute(async (req, res) => {
    const lesson = req.lesson;
    const user = req.user;
    if (!lesson || !user) {
      res.status(404).json({ error: "Lesson not found." });
      return;
    }
    const progress = await prisma.progress.findUnique({
      where: { userId_lessonId: { userId: user.id, lessonId: lesson.id } },
      select: { completedAt: true },
    });
    res.json({
      lesson: {
        id: lesson.id,
        slug: lesson.slug,
        title: lesson.title,
        category: lesson.category,
        description: lesson.description,
        content: lesson.content,
        requiredPlan: lesson.requiredPlan,
        completedAt: progress?.completedAt ?? null,
      },
    });
  }),
);

app.post(
  "/api/lessons/:slug/complete",
  requireAuth,
  loadLesson,
  requireLessonAccess,
  asyncRoute(async (req, res) => {
    const lesson = req.lesson;
    const user = req.user;
    if (!lesson || !user) {
      res.status(404).json({ error: "Lesson not found." });
      return;
    }
    const progress = await prisma.progress.upsert({
      where: { userId_lessonId: { userId: user.id, lessonId: lesson.id } },
      create: { userId: user.id, lessonId: lesson.id },
      update: { completedAt: new Date() },
    });
    res.json({ completedAt: progress.completedAt });
  }),
);

const quizQuestionSchema = z.object({
  prompt: z.string().min(1).max(500),
  choices: z.array(z.string().min(1).max(250)).min(2).max(8),
  correctIndex: z.number().int().min(0),
}).refine((question) => question.correctIndex < question.choices.length, "Correct choice is out of range.");
const quizSchema = z.array(quizQuestionSchema).max(50);

function parseQuiz(value: Prisma.JsonValue) {
  return quizSchema.parse(value);
}

function canTakeQuiz(userPlan: Plan): boolean {
  return hasPlan(userPlan, Plan.PRO);
}

app.get(
  "/api/lessons/:slug/quiz",
  requireAuth,
  loadLesson,
  requireLessonAccess,
  (req, res) => {
    const lesson = req.lesson;
    const user = req.user;
    if (!lesson || !user) {
      res.status(404).json({ error: "Lesson not found." });
      return;
    }
    if (!canTakeQuiz(user.plan)) {
      res.status(403).json({ error: "Quizzes are available on Pro and Premium plans.", requiredPlan: Plan.PRO });
      return;
    }
    const questions = parseQuiz(lesson.quiz);
    res.json({
      questions: questions.map(({ prompt, choices }) => ({ prompt, choices })),
    });
  },
);

app.post(
  "/api/lessons/:slug/quiz",
  requireAuth,
  loadLesson,
  requireLessonAccess,
  asyncRoute(async (req, res) => {
    const lesson = req.lesson;
    const user = req.user;
    if (!lesson || !user) {
      res.status(404).json({ error: "Lesson not found." });
      return;
    }
    if (!canTakeQuiz(user.plan)) {
      res.status(403).json({ error: "Quizzes are available on Pro and Premium plans.", requiredPlan: Plan.PRO });
      return;
    }
    const answers = z.array(z.number().int().min(0).max(7)).max(50).parse(req.body.answers);
    const questions = parseQuiz(lesson.quiz);
    if (questions.length === 0 || answers.length !== questions.length) {
      res.status(400).json({ error: "Submit one answer for every quiz question." });
      return;
    }
    if (answers.some((answer, index) => answer >= questions[index].choices.length)) {
      res.status(400).json({ error: "An answer is outside the available choices." });
      return;
    }
    const score = answers.reduce(
      (total, answer, index) => total + Number(answer === questions[index].correctIndex),
      0,
    );
    const attempt = await prisma.quizAttempt.create({
      data: {
        userId: user.id,
        lessonSlug: lesson.slug,
        score,
        total: questions.length,
        answers: answers satisfies Prisma.InputJsonValue,
      },
    });
    res.json({ score: attempt.score, total: attempt.total, attemptId: attempt.id });
  }),
);

app.get(
  "/api/lessons/:slug/pdf",
  requireAuth,
  loadLesson,
  requireLessonAccess,
  (req, res) => {
    const lesson = req.lesson;
    const user = req.user;
    if (!lesson || !user) {
      res.status(404).json({ error: "Lesson not found." });
      return;
    }
    if (!canTakeQuiz(user.plan)) {
      res.status(403).json({ error: "PDF downloads are available on Pro and Premium plans.", requiredPlan: Plan.PRO });
      return;
    }
    const pdf = makePdf(lesson.title, [lesson.category, "", ...lesson.content.split("\n")]);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${lesson.slug}.pdf"`);
    res.send(pdf);
  },
);

app.get("/api/workshops", requireAuth, (req, res) => {
  if (!req.user || !hasPlan(req.user.plan, Plan.PREMIUM)) {
    res.status(403).json({ error: "Workshops are available on the Premium plan.", requiredPlan: Plan.PREMIUM });
    return;
  }
  res.json({
    workshops: [
      { id: "sterilisation-practice", title: "Reprocessing workflow practice", format: "Guided session" },
      { id: "endo-assisting", title: "Endodontic assisting in the operatory", format: "Team workshop" },
      { id: "clinic-safety", title: "Safety culture and communication", format: "Interactive workshop" },
    ],
  });
});

async function certificateStatus(userId: string) {
  const [total, completed] = await Promise.all([
    prisma.lesson.count(),
    prisma.progress.count({ where: { userId } }),
  ]);
  return { completed, total, eligible: total > 0 && completed === total };
}

app.get(
  "/api/certificates",
  requireAuth,
  asyncRoute(async (req, res) => {
    if (!req.user || !hasPlan(req.user.plan, Plan.PREMIUM)) {
      res.status(403).json({ error: "Certificates are available on the Premium plan.", requiredPlan: Plan.PREMIUM });
      return;
    }
    res.json(await certificateStatus(req.user.id));
  }),
);

app.get(
  "/api/certificates/download",
  requireAuth,
  asyncRoute(async (req, res) => {
    if (!req.user || !hasPlan(req.user.plan, Plan.PREMIUM)) {
      res.status(403).json({ error: "Certificates are available on the Premium plan.", requiredPlan: Plan.PREMIUM });
      return;
    }
    const status = await certificateStatus(req.user.id);
    if (!status.eligible) {
      res.status(403).json({
        error: "Complete every lesson to earn your certificate.",
        completed: status.completed,
        total: status.total,
      });
      return;
    }
    const pdf = makePdf("LearnLoop Certificate of Completion", [
      `Awarded to ${req.user.email}`,
      `Completed ${status.total} dental hygiene training lessons.`,
      `Issued ${new Date().toISOString().slice(0, 10)}`,
    ]);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", 'attachment; filename="learnloop-certificate.pdf"');
    res.send(pdf);
  }),
);

const newLessonSchema = z.object({
  slug: z.string().min(3).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().min(3).max(160),
  category: z.string().min(2).max(80),
  description: z.string().min(10).max(500),
  content: z.string().min(20).max(30000),
  requiredPlan: z.nativeEnum(Plan),
  quiz: quizSchema.optional(),
}).strict();

app.post(
  "/api/admin/lessons",
  requireAuth,
  requireAdmin,
  asyncRoute(async (req, res) => {
    const input = newLessonSchema.parse(req.body);
    const order = (await prisma.lesson.count()) + 1;
    const quiz = input.quiz ?? [{
      prompt: "Which guidance should you follow in the clinic?",
      choices: ["The approved clinic procedure", "An informal guess"],
      correctIndex: 0,
    }];
    const lesson = await prisma.lesson.create({
      data: {
        ...input,
        order,
        quiz: quiz satisfies Prisma.InputJsonValue,
      },
      select: { slug: true, title: true, requiredPlan: true },
    });
    res.status(201).json({ lesson });
  }),
);

app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (error instanceof StripeConfigurationError) {
    res.status(503).json({ error: error.message });
    return;
  }
  if (error instanceof z.ZodError) {
    res.status(400).json({ error: "Invalid request.", details: error.issues });
    return;
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    res.status(409).json({ error: "A record with that value already exists." });
    return;
  }
  if (error instanceof Stripe.errors.StripeError) {
    console.error("Stripe API request failed:", error.type, error.code);
    res.status(502).json({ error: "Stripe could not complete the billing request. Check the Stripe setup." });
    return;
  }
  if (error instanceof SyntaxError && "status" in error && error.status === 400) {
    res.status(400).json({ error: "Request body must be valid JSON." });
    return;
  }
  if (error instanceof jwt.JsonWebTokenError) {
    res.status(401).json({ error: "Invalid authentication token." });
    return;
  }
  console.error("API request failed:", error);
  res.status(500).json({ error: "An unexpected server error occurred." });
});

const server = app.listen(port, "0.0.0.0", () => {
  console.log(`LearnLoop API listening on port ${port}.`);
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.close(() => {
      void prisma.$disconnect().finally(() => process.exit(0));
    });
  });
}
