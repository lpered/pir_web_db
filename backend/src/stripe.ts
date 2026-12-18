import { randomInt } from "node:crypto";
import { Plan, Prisma } from "@prisma/client";
import Stripe from "stripe";
import { prisma } from "./prisma.js";

const stripeApiVersion = "2026-12-16.endive" satisfies Stripe.LatestApiVersion;

export class StripeConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StripeConfigurationError";
  }
}

let stripeClient: Stripe | undefined;

export function getStripeClient(): Stripe {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    throw new StripeConfigurationError("Stripe billing is not configured on the server.");
  }
  stripeClient ??= new Stripe(secretKey, { apiVersion: stripeApiVersion });
  return stripeClient;
}

function randomIntegrationIdentifier(): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz";
  const suffix = Array.from({ length: 8 }, () => alphabet[randomInt(alphabet.length)]).join("");
  return `learnloop-premium-${suffix}`;
}

export async function createPremiumCheckoutSession(input: {
  userId: string;
  email: string;
  stripeCustomerId: string | null;
  frontendOrigin: string;
  priceId: string;
}): Promise<Stripe.Checkout.Session> {
  const stripe = getStripeClient();
  const price = await stripe.prices.retrieve(input.priceId);
  if (!isValidPremiumPrice(price)) {
    throw new StripeConfigurationError("The configured Premium Stripe Price must be active, €1.00 EUR, and recurring monthly.");
  }

  const origin = input.frontendOrigin.replace(/\/+$/, "");
  const customerOptions = input.stripeCustomerId
    ? { customer: input.stripeCustomerId }
    : { customer_email: input.email };

  return stripe.checkout.sessions.create(
    {
      mode: "subscription",
      ...customerOptions,
      client_reference_id: input.userId,
      line_items: [{ price: input.priceId, quantity: 1 }],
      subscription_data: {
        metadata: { learnloopUserId: input.userId },
      },
      integration_identifier: randomIntegrationIdentifier(),
      success_url: `${origin}/checkout?plan=PREMIUM&checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/checkout?plan=PREMIUM&checkout=cancelled`,
    },
    { idempotencyKey: `learnloop-premium-${input.userId}-${Math.floor(Date.now() / 60_000)}` },
  );
}

export async function createBillingPortalSession(input: {
  customerId: string;
  frontendOrigin: string;
}): Promise<Stripe.BillingPortal.Session> {
  return getStripeClient().billingPortal.sessions.create({
    customer: input.customerId,
    return_url: `${input.frontendOrigin.replace(/\/+$/, "")}/plans`,
  });
}

export function hasPremiumSubscriptionAccess(status: string): boolean {
  return status === "active" || status === "trialing";
}

export function isValidPremiumPrice(
  price: {
    active: boolean;
    currency: string;
    unit_amount: number | null;
    recurring: { interval: string; interval_count: number } | null;
  },
): boolean {
  return price.active &&
    price.currency === "eur" &&
    price.unit_amount === 100 &&
    price.recurring?.interval === "month" &&
    price.recurring.interval_count === 1;
}

function stripeObjectId(value: string | { id: string } | null): string | null {
  return typeof value === "string" ? value : value?.id ?? null;
}

async function subscriptionForEvent(event: Stripe.Event): Promise<Stripe.Subscription | null> {
  const stripe = getStripeClient();
  switch (event.type) {
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.paused":
    case "customer.subscription.resumed": {
      const subscription = event.data.object as Stripe.Subscription;
      return stripe.subscriptions.retrieve(subscription.id);
    }
    case "customer.subscription.deleted":
      return event.data.object as Stripe.Subscription;
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.mode !== "subscription") return null;
      const subscriptionId = stripeObjectId(session.subscription);
      return subscriptionId ? stripe.subscriptions.retrieve(subscriptionId) : null;
    }
    case "checkout.session.async_payment_failed": {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.mode !== "subscription") return null;
      const subscriptionId = stripeObjectId(session.subscription);
      return subscriptionId ? stripe.subscriptions.retrieve(subscriptionId) : null;
    }
    case "invoice.paid":
    case "invoice.payment_failed": {
      const invoice = event.data.object as Stripe.Invoice;
      const customerId = stripeObjectId(invoice.customer);
      if (!customerId) return null;
      const user = await prisma.user.findUnique({
        where: { stripeCustomerId: customerId },
        select: { stripeSubscriptionId: true },
      });
      return user?.stripeSubscriptionId
        ? stripe.subscriptions.retrieve(user.stripeSubscriptionId)
        : null;
    }
    default:
      return null;
  }
}

async function syncSubscription(
  transaction: Prisma.TransactionClient,
  subscription: Stripe.Subscription,
): Promise<void> {
  const customerId = stripeObjectId(subscription.customer);
  if (!customerId) return;

  const metadataUserId = subscription.metadata.learnloopUserId;
  const [linkedUser, metadataUser] = await Promise.all([
    transaction.user.findUnique({
      where: { stripeCustomerId: customerId },
      select: {
        id: true,
        role: true,
        plan: true,
        stripeCustomerId: true,
        stripeSubscriptionId: true,
        stripeSubscriptionStatus: true,
      },
    }),
    metadataUserId
      ? transaction.user.findUnique({
          where: { id: metadataUserId },
          select: { id: true, role: true, plan: true, stripeCustomerId: true, stripeSubscriptionId: true, stripeSubscriptionStatus: true },
        })
      : Promise.resolve(null),
  ]);

  if (linkedUser && metadataUser && linkedUser.id !== metadataUser.id) {
    throw new Error("Stripe customer and subscription metadata point to different LearnLoop users.");
  }
  const user = linkedUser ?? metadataUser;
  if (!user) return;

  if (
    user.stripeSubscriptionId &&
    user.stripeSubscriptionId !== subscription.id &&
    hasPremiumSubscriptionAccess(user.stripeSubscriptionStatus ?? "")
  ) {
    return;
  }
  if (user.stripeCustomerId && user.stripeCustomerId !== customerId) {
    throw new Error("Stripe subscription customer does not match the linked LearnLoop user.");
  }

  await transaction.user.update({
    where: { id: user.id },
    data: {
      stripeCustomerId: customerId,
      stripeSubscriptionId: subscription.id,
      stripeSubscriptionStatus: subscription.status,
      plan: user.role === "ADMIN"
        ? user.plan
        : hasPremiumSubscriptionAccess(subscription.status) ? Plan.PREMIUM : Plan.FREE,
    },
  });
}

export async function processStripeEvent(event: Stripe.Event): Promise<void> {
  const subscription = await subscriptionForEvent(event);
  try {
    await prisma.$transaction(async (transaction) => {
      await transaction.processedStripeEvent.create({
        data: { eventId: event.id, eventType: event.type },
      });
      if (subscription) await syncSubscription(transaction, subscription);
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const alreadyProcessed = await prisma.processedStripeEvent.findUnique({
        where: { eventId: event.id },
        select: { eventId: true },
      });
      if (alreadyProcessed) return;
    }
    throw error;
  }
}
