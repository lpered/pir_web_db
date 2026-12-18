"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";
import { useSession, type Plan } from "@/lib/session";
import { useI18n } from "@/lib/i18n";
import { LocaleLink } from "@/components/locale-link";

const validPlans: Plan[] = ["FREE", "PRO", "PREMIUM"];

export function CheckoutForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, loading, refresh } = useSession();
  const { locale, t, formatCurrency } = useI18n();
  const rawPlan = searchParams.get("plan")?.toUpperCase() ?? "FREE";
  const plan = validPlans.includes(rawPlan as Plan) ? rawPlan as Plan : null;
  const checkoutResult = searchParams.get("checkout");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [portalLoading, setPortalLoading] = useState(false);

  async function confirmPlan() {
    if (!plan) return;
    setError("");
    setSubmitting(true);
    try {
      if (plan === "PREMIUM") {
        const session = await api<{ url: string }>("/api/checkout", {
          method: "POST",
          body: JSON.stringify({ plan }),
        });
        window.location.assign(session.url);
        return;
      }
      await api("/api/checkout", { method: "POST", body: JSON.stringify({ plan }) });
      await refresh();
      router.push(`/${locale}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t("Could not activate this plan."));
    } finally {
      setSubmitting(false);
    }
  }

  async function manageBilling() {
    setError("");
    setPortalLoading(true);
    try {
      const session = await api<{ url: string }>("/api/billing/portal", { method: "POST" });
      window.location.assign(session.url);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t("Could not open billing settings."));
    } finally {
      setPortalLoading(false);
    }
  }

  if (loading) return <p className="text-center text-slate-500">{t("Checking your account…")}</p>;
  if (!user) {
    return (
      <section className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center">
        <h1 className="text-2xl font-bold">{t("Sign in to choose your plan")}</h1>
        <p className="mt-3 text-slate-600">{t("Your selection is free and does not ask for card details.")}</p>
        <LocaleLink href="/login" className="button-primary mt-6 px-5 py-3">{t("Log in")}</LocaleLink>
      </section>
    );
  }
  if (!plan) {
    return (
      <section className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center">
        <h1 className="text-2xl font-bold">{t("Choose a valid plan")}</h1>
        <LocaleLink href="/plans" className="button-primary mt-6 px-5 py-3">{t("See plans")}</LocaleLink>
      </section>
    );
  }

  if (user.plan === "PREMIUM" && plan === "PREMIUM") {
    return (
      <section className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-2xl font-bold">{t("Premium is active")}</h1>
        <p className="mt-3 text-slate-600">{t("Your account currently has Premium learning access.")}</p>
        {user.hasBillingProfile && (
          <button onClick={manageBilling} disabled={portalLoading} className="button-primary mt-6 px-5 py-3">
            {portalLoading ? t("Opening billing…") : t("Manage subscription and invoices")}
          </button>
        )}
        {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
        <LocaleLink href="/" className="mt-4 block text-sm font-semibold text-teal-800">{t("Return to learning")}</LocaleLink>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
      <p className="text-sm font-bold uppercase tracking-[0.15em] text-teal-700">
        {t(plan === "PREMIUM" ? "Secure paid checkout" : "Free plan checkout")}
      </p>
      <h1 className="mt-2 text-3xl font-bold text-slate-900">{t("Activate {{plan}}", { plan: t(plan[0] + plan.slice(1).toLowerCase()) })}</h1>
      <div className="my-7 rounded-2xl bg-teal-50 p-5">
        {plan === "PREMIUM" ? (
          <>
            <div className="flex justify-between text-slate-700"><span>{t("Premium subscription")}</span><strong>{formatCurrency(5)} / {t("month")}</strong></div>
            <div className="mt-3 flex justify-between border-t border-teal-100 pt-3 text-lg font-bold text-slate-900"><span>{t("Billing")}</span><span>{t("Monthly recurring")}</span></div>
          </>
        ) : (
          <>
            <div className="flex justify-between text-slate-700"><span>{t("Plan total")}</span><strong>{formatCurrency(0)}</strong></div>
            <div className="mt-3 flex justify-between border-t border-teal-100 pt-3 text-lg font-bold text-slate-900"><span>{t("Due today")}</span><span>{formatCurrency(0)}</span></div>
          </>
        )}
      </div>
      {checkoutResult === "success" && (
        <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
          {t("Thanks. We are confirming your subscription; Premium access will appear after payment is confirmed.")}
        </p>
      )}
      {checkoutResult === "cancelled" && (
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{t("Checkout was cancelled. You have not been charged.")}</p>
      )}
      {checkoutResult === "success" && (
        <button onClick={() => void refresh()} className="button-secondary mt-4 w-full px-4 py-3">
          {t("Refresh Premium access status")}
        </button>
      )}
      <p className="text-sm leading-6 text-slate-600">
        {plan === "PREMIUM"
          ? t("Your recurring payment and invoice are handled by the payment provider. You can manage or cancel the subscription from your billing portal.")
          : t("This free demonstration plan changes your learning access without collecting payment details.")}
      </p>
      {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {checkoutResult !== "success" && (
        <button onClick={confirmPlan} disabled={submitting} className="button-primary mt-6 w-full px-4 py-3">
          {submitting
            ? plan === "PREMIUM" ? t("Opening…") : t("Activating…")
            : plan === "PREMIUM" ? t("Continue to checkout") : t("Confirm free plan")}
        </button>
      )}
      <LocaleLink href="/plans" className="mt-4 block text-center text-sm font-semibold text-teal-800">{t("Back to plans")}</LocaleLink>
    </section>
  );
}
