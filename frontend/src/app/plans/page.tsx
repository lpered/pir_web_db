"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { useSession } from "@/lib/session";
import { useI18n } from "@/lib/i18n";
import { LocaleLink } from "@/components/locale-link";

const plans = [
  {
    id: "FREE",
    name: "Free",
    description: "A welcoming start for independent learners.",
    features: ["3 introductory lessons", "Progress tracking", "Upgrade any time"],
  },
  {
    id: "PRO",
    name: "Pro",
    description: "Build your practical clinic knowledge.",
    features: ["All 9 lessons", "Quizzes and saved scores", "Lesson PDF downloads"],
  },
  {
    id: "PREMIUM",
    name: "Premium",
    description: "A deeper learning path for growing teams.",
    features: ["Everything in Pro", "Learning workshops", "Completion certificate"],
  },
];

export default function PlansPage() {
  const { user, loading } = useSession();
  const { t, formatCurrency } = useI18n();
  const [billingError, setBillingError] = useState("");
  const [portalLoading, setPortalLoading] = useState(false);

  async function openBillingPortal() {
    setBillingError("");
    setPortalLoading(true);
    try {
      const session = await api<{ url: string }>("/api/billing/portal", { method: "POST" });
      window.location.assign(session.url);
    } catch (reason) {
      setBillingError(reason instanceof Error ? reason.message : t("Could not open billing settings."));
    } finally {
      setPortalLoading(false);
    }
  }

  return (
    <div className="py-4">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-sm font-bold uppercase tracking-[0.15em] text-teal-700">{t("Simple plans")}</p>
        <h1 className="mt-3 text-4xl font-black tracking-tight text-slate-900">{t("Start free. Upgrade for €5/month.")}</h1>
        <p className="mt-4 leading-7 text-slate-600">{t("Free and Pro are free plans. Premium is a recurring paid subscription.")}</p>
      </div>
      <div className="mt-10 grid gap-5 lg:grid-cols-3">
        {plans.map((plan) => (
          <section key={plan.id} className={`flex flex-col rounded-3xl border bg-white p-6 shadow-sm ${plan.id === "PRO" ? "border-teal-500 ring-2 ring-teal-100" : "border-slate-200"}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">{t(plan.name)}</h2>
                <p className="mt-2 min-h-12 text-sm leading-6 text-slate-600">{t(plan.description)}</p>
              </div>
              {plan.id === "PRO" && <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">{t("Popular")}</span>}
            </div>
            <p className="mt-5 text-4xl font-black text-slate-900">
              {formatCurrency(plan.id === "PREMIUM" ? 5 : 0)}
              <span className="ml-1 text-sm font-medium text-slate-500">
                {plan.id === "PREMIUM" ? t("/ month") : t("forever")}
              </span>
            </p>
            <ul className="mt-6 flex-1 space-y-3 text-sm text-slate-700">
              {plan.features.map((feature) => <li key={feature} className="flex gap-2"><span className="font-bold text-teal-700">✓</span>{t(feature)}</li>)}
            </ul>
            {loading ? (
              <span className="button-secondary mt-7 px-4 py-3">{t("Loading…")}</span>
            ) : !user ? (
              <LocaleLink href="/register" className="button-primary mt-7 px-4 py-3">{t("Create an account")}</LocaleLink>
            ) : (
              user.plan === plan.id ? (
                <span className="button-secondary mt-7 px-4 py-3 text-center">{t("Current plan")}</span>
              ) : (
                <LocaleLink href={`/checkout?plan=${plan.id}`} className="button-primary mt-7 px-4 py-3">
                  {t("Choose {{plan}}", { plan: t(plan.name) })}
                </LocaleLink>
              )
            )}
          </section>
        ))}
      </div>
      {user?.hasBillingProfile && (
        <div className="mt-8 text-center">
          <button onClick={openBillingPortal} disabled={portalLoading} className="button-secondary px-5 py-3">
            {portalLoading ? t("Opening billing…") : t("Manage subscription and invoices")}
          </button>
          {billingError && <p role="alert" className="mt-3 text-sm text-rose-700">{billingError}</p>}
        </div>
      )}
    </div>
  );
}
