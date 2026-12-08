"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";
import { useSession, type Plan } from "@/lib/session";

const validPlans: Plan[] = ["FREE", "PRO", "PREMIUM"];

export function CheckoutForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, loading, refresh } = useSession();
  const rawPlan = searchParams.get("plan")?.toUpperCase() ?? "FREE";
  const plan = validPlans.includes(rawPlan as Plan) ? rawPlan as Plan : null;
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function confirmPlan() {
    if (!plan) return;
    setError("");
    setSubmitting(true);
    try {
      await api("/api/checkout", { method: "POST", body: JSON.stringify({ plan }) });
      await refresh();
      router.push("/");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not activate this plan.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <p className="text-center text-slate-500">Checking your account…</p>;
  if (!user) {
    return (
      <section className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center">
        <h1 className="text-2xl font-bold">Sign in to choose your plan</h1>
        <p className="mt-3 text-slate-600">Your selection is free and does not ask for card details.</p>
        <Link href="/login" className="button-primary mt-6 px-5 py-3">Log in</Link>
      </section>
    );
  }
  if (!plan) {
    return (
      <section className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center">
        <h1 className="text-2xl font-bold">Choose a valid plan</h1>
        <Link href="/plans" className="button-primary mt-6 px-5 py-3">See plans</Link>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
      <p className="text-sm font-bold uppercase tracking-[0.15em] text-teal-700">Demo checkout</p>
      <h1 className="mt-2 text-3xl font-bold text-slate-900">Activate {plan[0] + plan.slice(1).toLowerCase()}</h1>
      <div className="my-7 rounded-2xl bg-teal-50 p-5">
        <div className="flex justify-between text-slate-700"><span>Plan total</span><strong>€0.00</strong></div>
        <div className="mt-3 flex justify-between border-t border-teal-100 pt-3 text-lg font-bold text-slate-900"><span>Due today</span><span>€0.00</span></div>
      </div>
      <p className="text-sm leading-6 text-slate-600">This demonstration only changes your learning access. No payment is collected and no card details are requested.</p>
      {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      <button onClick={confirmPlan} disabled={submitting} className="button-primary mt-6 w-full px-4 py-3">
        {submitting ? "Activating…" : "Confirm free plan"}
      </button>
      <Link href="/plans" className="mt-4 block text-center text-sm font-semibold text-teal-800">Back to plans</Link>
    </section>
  );
}
