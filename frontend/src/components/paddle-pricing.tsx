"use client";

import { initializePaddle, type Environments, type Paddle, type PricePreviewParams } from "@paddle/paddle-js";
import { useEffect, useState } from "react";
import { LocaleLink } from "@/components/locale-link";
import { useI18n } from "@/lib/i18n";
import { useSession } from "@/lib/session";

type BillingCycle = "month" | "year";
type PaidTierName = "Pro" | "Advanced";

export interface Tier {
  name: "Starter" | "Pro" | "Advanced";
  description: string;
  features: string[];
  priceId: { month: string; year: string };
  accessPlan: "FREE" | "PRO" | "PREMIUM";
}

export const tiers: Tier[] = [
  {
    name: "Starter",
    description: "A welcoming start for independent learners.",
    features: ["3 introductory lessons", "Progress tracking", "Upgrade any time"],
    priceId: { month: "", year: "" },
    accessPlan: "FREE",
  },
  {
    name: "Pro",
    description: "Build your practical clinic knowledge.",
    features: ["All 9 lessons", "Quizzes and saved scores", "Lesson PDF downloads"],
    priceId: {
      month: process.env.NEXT_PUBLIC_PADDLE_PRICE_PRO_MONTH ?? "",
      year: process.env.NEXT_PUBLIC_PADDLE_PRICE_PRO_YEAR ?? "",
    },
    accessPlan: "PRO",
  },
  {
    name: "Advanced",
    description: "A deeper learning path for growing teams.",
    features: ["Everything in Pro", "Learning workshops", "Completion certificate"],
    priceId: {
      month: process.env.NEXT_PUBLIC_PADDLE_PRICE_ADVANCED_MONTH ?? "",
      year: process.env.NEXT_PUBLIC_PADDLE_PRICE_ADVANCED_YEAR ?? "",
    },
    accessPlan: "PREMIUM",
  },
];

type PaddleConfig = {
  environment: Environments;
  token: string;
};

let paddlePromise: Promise<Paddle | undefined> | undefined;

function getPaddleConfig(): PaddleConfig {
  const environment = process.env.NEXT_PUBLIC_PADDLE_ENVIRONMENT;
  const token = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN;

  if (!environment) {
    throw new Error("NEXT_PUBLIC_PADDLE_ENVIRONMENT is not set.");
  }
  if (environment !== "sandbox" && environment !== "production") {
    throw new Error("NEXT_PUBLIC_PADDLE_ENVIRONMENT must be sandbox or production.");
  }
  if (!token) {
    throw new Error("NEXT_PUBLIC_PADDLE_CLIENT_TOKEN is not set.");
  }

  const expectedPrefix = environment === "sandbox" ? "test_" : "live_";
  if (!token.startsWith(expectedPrefix)) {
    throw new Error(`The Paddle client token must start with ${expectedPrefix} for the ${environment} environment.`);
  }

  return { environment, token };
}

async function getPaddle(): Promise<Paddle> {
  const config = getPaddleConfig();
  paddlePromise ??= initializePaddle(config);
  const paddle = await paddlePromise;
  if (!paddle) {
    throw new Error("Paddle.js could not be initialized.");
  }
  return paddle;
}

function priceIdFor(tier: Tier, cycle: BillingCycle): string {
  const priceId = tier.priceId[cycle];
  if (!priceId) {
    throw new Error(`Set the Paddle ${tier.name} ${cycle} price ID in the frontend environment.`);
  }
  return priceId;
}

export function PaddlePricing({ countryCode }: { countryCode?: string }) {
  const { user, loading: sessionLoading } = useSession();
  const { locale, t } = useI18n();
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("month");
  const [prices, setPrices] = useState<Partial<Record<PaidTierName, string>>>({});
  const [pricesLoading, setPricesLoading] = useState(true);
  const [checkoutTier, setCheckoutTier] = useState<PaidTierName | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadPrices() {
      setPrices({});
      setPricesLoading(true);
      setError("");

      try {
        const paddle = await getPaddle();
        const priceIds: Record<PaidTierName, string> = {
          Pro: priceIdFor(tiers[1], billingCycle),
          Advanced: priceIdFor(tiers[2], billingCycle),
        };
        const request: PricePreviewParams = {
          items: Object.values(priceIds).map((priceId) => ({ priceId, quantity: 1 })),
        };
        if (countryCode) {
          request.address = { countryCode };
        }

        const preview = await paddle.PricePreview(request);
        const totalsByPriceId = new Map(
          preview.data.details.lineItems.map((item) => [item.price.id, item.formattedTotals.total]),
        );
        const nextPrices: Partial<Record<PaidTierName, string>> = {
          Pro: totalsByPriceId.get(priceIds.Pro),
          Advanced: totalsByPriceId.get(priceIds.Advanced),
        };

        if (!nextPrices.Pro || !nextPrices.Advanced) {
          throw new Error("Paddle did not return totals for every selected price.");
        }
        if (active) setPrices(nextPrices);
      } catch (reason) {
        if (active) {
          setPrices({});
          setError(reason instanceof Error ? reason.message : t("Could not load Paddle prices."));
        }
      } finally {
        if (active) setPricesLoading(false);
      }
    }

    void loadPrices();
    return () => { active = false; };
  }, [billingCycle, countryCode, t]);

  async function openCheckout(tierName: PaidTierName) {
    setError("");
    setCheckoutTier(tierName);
    try {
      const paddle = await getPaddle();
      const tier = tiers.find((candidate) => candidate.name === tierName);
      if (!tier) throw new Error(`Unknown plan: ${tierName}.`);

      paddle.Checkout.open({
        items: [{ priceId: priceIdFor(tier, billingCycle), quantity: 1 }],
        ...(user?.email ? { customer: { email: user.email } } : {}),
        settings: {
          displayMode: "overlay",
          variant: "one-page",
          locale: locale === "es" ? "es" : "en",
          successUrl: `${window.location.origin}/welcome`,
        },
      });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t("Could not open Paddle Checkout."));
    } finally {
      setCheckoutTier(null);
    }
  }

  return (
    <div className="py-4">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-sm font-bold uppercase tracking-[0.15em] text-teal-700">{t("Plans")}</p>
        <h1 className="mt-3 text-4xl font-black tracking-tight text-slate-900">{t("Choose your plan")}</h1>
        <p className="mt-4 leading-7 text-slate-600">{t("Start free, then upgrade whenever you need more.")}</p>
        <div className="mt-7 inline-flex rounded-xl bg-slate-100 p-1" role="group" aria-label={t("Billing period")}>
          {(["month", "year"] as const).map((cycle) => (
            <button
              key={cycle}
              type="button"
              onClick={() => setBillingCycle(cycle)}
              aria-pressed={billingCycle === cycle}
              className={`rounded-lg px-5 py-2 text-sm font-semibold ${billingCycle === cycle ? "bg-white text-teal-800 shadow-sm" : "text-slate-600"}`}
            >
              {t(cycle === "month" ? "Monthly" : "Yearly")}
            </button>
          ))}
        </div>
      </div>

      {error && <p role="alert" className="mx-auto mt-6 max-w-2xl rounded-xl bg-rose-50 p-4 text-sm text-rose-800">{error}</p>}

      <div className="mt-10 grid gap-5 lg:grid-cols-3">
        {tiers.map((tier) => {
          const paidTier = tier.name !== "Starter";
          const currentPlan = user?.plan === tier.accessPlan;
          const shownPrice = tier.name === "Starter"
            ? t("Free")
            : prices[tier.name as PaidTierName] ?? "—";
          const checkoutBusy = checkoutTier === tier.name;

          return (
            <section
              key={tier.name}
              className={`flex flex-col rounded-3xl border bg-white p-6 shadow-sm ${tier.name === "Pro" ? "border-teal-500 ring-2 ring-teal-100" : "border-slate-200"}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">{t(tier.name)}</h2>
                  <p className="mt-2 min-h-12 text-sm leading-6 text-slate-600">{t(tier.description)}</p>
                </div>
                {tier.name === "Pro" && (
                  <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">{t("Popular")}</span>
                )}
              </div>

              <p className="mt-5 text-4xl font-black text-slate-900" aria-live="polite">
                {shownPrice}
                <span className="ml-1 text-sm font-medium text-slate-500">
                  {paidTier ? t(billingCycle === "month" ? "/ month" : "/ year") : t("forever")}
                </span>
              </p>
              {paidTier && <p className="mt-2 text-sm font-semibold text-teal-800">{t("7-day free trial")}</p>}

              <ul className="mt-6 flex-1 space-y-3 text-sm text-slate-700">
                {tier.features.map((feature) => (
                  <li key={feature} className="flex gap-2">
                    <span className="font-bold text-teal-700" aria-hidden="true">✓</span>
                    <span>{t(feature)}</span>
                  </li>
                ))}
              </ul>

              {currentPlan ? (
                <span className="button-secondary mt-7 px-4 py-3 text-center">{t("Current plan")}</span>
              ) : tier.name === "Starter" ? (
                <LocaleLink href="/register" className="button-primary mt-7 px-4 py-3 text-center">
                  {t("Start free")}
                </LocaleLink>
              ) : (
                <button
                  type="button"
                  onClick={() => void openCheckout(tier.name as PaidTierName)}
                  disabled={pricesLoading || !prices[tier.name as PaidTierName] || checkoutBusy || sessionLoading}
                  className="button-primary mt-7 px-4 py-3 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {checkoutBusy ? t("Opening checkout…") : t("Subscribe")}
                </button>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
