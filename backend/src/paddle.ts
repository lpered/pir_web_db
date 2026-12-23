import { Environment, Paddle, type EventEntity } from "@paddle/paddle-node-sdk";
import { Plan, Prisma, type User } from "@prisma/client";
import { prisma } from "./prisma.js";

export class PaddleConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PaddleConfigurationError";
  }
}

let paddleClient: { apiKey: string; environment: "sandbox" | "production"; client: Paddle } | undefined;

export function getPaddleClient(): Paddle {
  const apiKey = process.env.PADDLE_API_KEY;
  const environment = process.env.PADDLE_ENVIRONMENT;
  if (!apiKey) {
    throw new PaddleConfigurationError("PADDLE_API_KEY must be set on the server.");
  }
  if (environment !== "sandbox" && environment !== "production") {
    throw new PaddleConfigurationError("PADDLE_ENVIRONMENT must be explicitly set to sandbox or production.");
  }
  if (paddleClient && (paddleClient.apiKey !== apiKey || paddleClient.environment !== environment)) {
    throw new PaddleConfigurationError("Paddle credentials changed after initialization; restart the server to apply them.");
  }
  paddleClient ??= {
    apiKey,
    environment,
    client: new Paddle(apiKey, {
      environment: environment === "sandbox" ? Environment.sandbox : Environment.production,
    }),
  };
  return paddleClient.client;
}

export function getPaddleWebhookSecret(): string {
  const secret = process.env.PADDLE_WEBHOOK_SECRET;
  if (!secret) {
    throw new PaddleConfigurationError("PADDLE_WEBHOOK_SECRET must be set to the notification destination's signing secret.");
  }
  return secret;
}

export function hasPaddleSubscriptionAccess(status: string): boolean {
  return status === "active" ||
    status === "trialing" ||
    status === "paused" ||
    status === "past_due";
}

export function isNewerPaddleEvent(existing: Date | null | undefined, incoming: Date): boolean {
  return !existing || incoming.getTime() > existing.getTime();
}

function paddlePricePlans(): Map<string, Plan> {
  const configured: Array<[string | undefined, Plan]> = [
    [process.env.PADDLE_PRICE_PRO_MONTH, Plan.PRO],
    [process.env.PADDLE_PRICE_PRO_YEAR, Plan.PRO],
    [process.env.PADDLE_PRICE_ADVANCED_MONTH, Plan.PREMIUM],
    [process.env.PADDLE_PRICE_ADVANCED_YEAR, Plan.PREMIUM],
  ];
  if (configured.some(([priceId]) => !priceId)) {
    throw new PaddleConfigurationError(
      "Set all four PADDLE_PRICE_PRO_MONTH, PADDLE_PRICE_PRO_YEAR, PADDLE_PRICE_ADVANCED_MONTH, and PADDLE_PRICE_ADVANCED_YEAR server variables.",
    );
  }
  const priceIds = configured.map(([priceId]) => priceId!);
  if (new Set(priceIds).size !== priceIds.length) {
    throw new PaddleConfigurationError("Each paid Paddle plan and billing cycle must use a distinct price ID.");
  }
  return new Map(configured.map(([priceId, plan]) => [priceId!, plan]));
}

type CustomerSnapshot = { customerId: string; email: string };

function normalizeCustomer(customerId: string, email: string): CustomerSnapshot {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) {
    throw new Error(`Paddle customer ${customerId} has no email address.`);
  }
  return { customerId, email: normalizedEmail };
}

async function customerSnapshotForEvent(
  event: EventEntity,
  paddle: Paddle,
): Promise<CustomerSnapshot | null> {
  switch (event.eventType) {
    case "customer.created":
    case "customer.updated":
      return normalizeCustomer(event.data.id, event.data.email);
    case "subscription.created":
    case "subscription.updated":
    case "subscription.canceled": {
      const customerId = event.data.customerId;
      if (await prisma.paddleCustomer.findUnique({ where: { customerId }, select: { customerId: true } })) {
        return null;
      }
      const customer = await paddle.customers.get(customerId);
      return normalizeCustomer(customer.id, customer.email);
    }
    case "transaction.completed": {
      const customerId = event.data.customerId;
      if (!customerId || await prisma.paddleCustomer.findUnique({ where: { customerId }, select: { customerId: true } })) {
        return null;
      }
      const customer = await paddle.customers.get(customerId);
      return normalizeCustomer(customer.id, customer.email);
    }
    default:
      return null;
  }
}

async function upsertPaddleCustomer(
  transaction: Prisma.TransactionClient,
  snapshot: CustomerSnapshot,
  occurredAt: Date,
) {
  const existing = await transaction.paddleCustomer.findUnique({
    where: { customerId: snapshot.customerId },
  });
  if (existing && !isNewerPaddleEvent(existing.lastEventAt, occurredAt)) {
    return existing;
  }
  if (existing) {
    return transaction.paddleCustomer.update({
      where: { customerId: snapshot.customerId },
      data: { email: snapshot.email, lastEventAt: occurredAt },
    });
  }
  return transaction.paddleCustomer.create({
    data: { ...snapshot, lastEventAt: occurredAt },
  });
}

async function currentPlanForCustomer(
  transaction: Prisma.TransactionClient,
  customerId: string,
): Promise<Plan> {
  const subscriptions = await transaction.paddleSubscription.findMany({
    where: { customerId },
  });
  const accessSubscriptions = subscriptions.filter((subscription) =>
    hasPaddleSubscriptionAccess(subscription.status),
  );
  if (accessSubscriptions.length === 0) return Plan.FREE;

  const pricePlans = paddlePricePlans();
  let plan: Plan = Plan.FREE;
  for (const subscription of accessSubscriptions) {
    const subscriptionPlan = pricePlans.get(subscription.priceId);
    if (subscriptionPlan === Plan.PREMIUM) return Plan.PREMIUM;
    if (subscriptionPlan === Plan.PRO) plan = Plan.PRO;
  }
  return plan;
}

async function syncPaddleCustomerUser(
  transaction: Prisma.TransactionClient,
  customerId: string,
): Promise<void> {
  const customer = await transaction.paddleCustomer.findUniqueOrThrow({
    where: { customerId },
  });
  const [linkedUser, emailUser] = await Promise.all([
    transaction.user.findUnique({ where: { paddleCustomerId: customerId } }),
    transaction.user.findUnique({ where: { email: customer.email } }),
  ]);
  if (linkedUser && emailUser && linkedUser.id !== emailUser.id) {
    throw new Error("Paddle customer ID and email point to different LearnLoop users.");
  }
  const user = linkedUser ?? emailUser;
  if (!user) return;
  if (user.paddleCustomerId && user.paddleCustomerId !== customerId) {
    throw new Error("Paddle customer email matches a LearnLoop user linked to a different Paddle customer.");
  }
  await transaction.user.update({
    where: { id: user.id },
    data: {
      paddleCustomerId: customerId,
      plan: user.role === "ADMIN" ? user.plan : await currentPlanForCustomer(transaction, customerId),
    },
  });
}

function eventDate(occurredAt: string): Date {
  const date = new Date(occurredAt);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Paddle event has an invalid occurredAt value: ${occurredAt}.`);
  }
  return date;
}

function scheduledChangeDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Paddle subscription has an invalid scheduled change date: ${value}.`);
  }
  return date;
}

async function syncSubscription(
  transaction: Prisma.TransactionClient,
  event: Extract<EventEntity, { eventType: "subscription.created" | "subscription.updated" | "subscription.canceled" }>,
  occurredAt: Date,
): Promise<void> {
  const subscription = event.data;
  const existing = await transaction.paddleSubscription.findUnique({
    where: { subscriptionId: subscription.id },
  });
  if (!existing || isNewerPaddleEvent(existing.lastEventAt, occurredAt)) {
    if (subscription.items.length !== 1) {
      throw new Error(`Paddle subscription ${subscription.id} must contain exactly one price item.`);
    }
    const price = subscription.items[0].price;
    if (!price?.id || !price.productId) {
      throw new Error(`Paddle subscription ${subscription.id} does not contain a price and product ID.`);
    }
    await transaction.paddleSubscription.upsert({
      where: { subscriptionId: subscription.id },
      create: {
        subscriptionId: subscription.id,
        customerId: subscription.customerId,
        status: subscription.status,
        priceId: price.id,
        productId: price.productId,
        scheduledChangeAction: subscription.scheduledChange?.action ?? null,
        scheduledChangeAt: scheduledChangeDate(subscription.scheduledChange?.effectiveAt),
        lastEventAt: occurredAt,
      },
      update: {
        customerId: subscription.customerId,
        status: subscription.status,
        priceId: price.id,
        productId: price.productId,
        scheduledChangeAction: subscription.scheduledChange?.action ?? null,
        scheduledChangeAt: scheduledChangeDate(subscription.scheduledChange?.effectiveAt),
        lastEventAt: occurredAt,
      },
    });
  }
  await syncPaddleCustomerUser(transaction, subscription.customerId);
}

function isHandledEvent(event: EventEntity): boolean {
  return event.eventType === "customer.created" ||
    event.eventType === "customer.updated" ||
    event.eventType === "subscription.created" ||
    event.eventType === "subscription.updated" ||
    event.eventType === "subscription.canceled" ||
    event.eventType === "transaction.completed";
}

async function processHandledEvent(
  transaction: Prisma.TransactionClient,
  event: EventEntity,
  snapshot: CustomerSnapshot | null,
  occurredAt: Date,
): Promise<void> {
  if (snapshot) {
    await upsertPaddleCustomer(transaction, snapshot, occurredAt);
  }
  switch (event.eventType) {
    case "customer.created":
    case "customer.updated":
      await syncPaddleCustomerUser(transaction, event.data.id);
      return;
    case "subscription.created":
    case "subscription.updated":
    case "subscription.canceled":
      await syncSubscription(transaction, event, occurredAt);
      return;
    case "transaction.completed":
      if (event.data.customerId) {
        await syncPaddleCustomerUser(transaction, event.data.customerId);
      }
      return;
    default:
      return;
  }
}

export async function processPaddleEvent(event: EventEntity): Promise<void> {
  if (!isHandledEvent(event)) return;

  const paddle = getPaddleClient();
  const occurredAt = eventDate(event.occurredAt);
  const snapshot = await customerSnapshotForEvent(event, paddle);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      await prisma.$transaction(async (transaction) => {
        await transaction.processedPaddleEvent.create({
          data: { eventId: event.eventId, eventType: event.eventType },
        });
        await processHandledEvent(transaction, event, snapshot, occurredAt);
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
      return;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        const alreadyProcessed = await prisma.processedPaddleEvent.findUnique({
          where: { eventId: event.eventId },
          select: { eventId: true },
        });
        if (alreadyProcessed) return;
      }
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2034" &&
        attempt < 2
      ) {
        continue;
      }
      throw error;
    }
  }
}

export async function linkPaddleCustomerToUser(user: User): Promise<User> {
  if (user.paddleCustomerId) return user;
  const customer = await prisma.paddleCustomer.findFirst({
    where: { email: user.email.trim().toLowerCase() },
    orderBy: { createdAt: "desc" },
    select: { customerId: true },
  });
  if (!customer) return user;

  return prisma.$transaction(async (transaction) => {
    const currentUser = await transaction.user.findUniqueOrThrow({ where: { id: user.id } });
    if (currentUser.paddleCustomerId && currentUser.paddleCustomerId !== customer.customerId) {
      throw new Error("The authenticated user is already linked to a different Paddle customer.");
    }
    await syncPaddleCustomerUser(transaction, customer.customerId);
    return transaction.user.findUniqueOrThrow({ where: { id: user.id } });
  });
}

export async function createPaddlePortalSession(
  customerId: string,
  subscriptionIds: string[],
): Promise<string> {
  const session = await getPaddleClient().customerPortalSessions.create(
    customerId,
    subscriptionIds.length > 0 ? subscriptionIds : undefined,
  );
  const url = session.urls.general.overview;
  if (!url) throw new Error("Paddle did not return a customer portal URL.");
  return url;
}
