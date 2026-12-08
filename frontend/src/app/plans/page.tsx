"use client";

import Link from "next/link";
import { useSession } from "@/lib/session";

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
  return (
    <div className="py-4">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-sm font-bold uppercase tracking-[0.15em] text-teal-700">Simple plans</p>
        <h1 className="mt-3 text-4xl font-black tracking-tight text-slate-900">Learn more, pay €0</h1>
        <p className="mt-4 leading-7 text-slate-600">Every plan is a dummy checkout. No card, payment provider, or hidden charge.</p>
      </div>
      <div className="mt-10 grid gap-5 lg:grid-cols-3">
        {plans.map((plan) => (
          <section key={plan.id} className={`flex flex-col rounded-3xl border bg-white p-6 shadow-sm ${plan.id === "PRO" ? "border-teal-500 ring-2 ring-teal-100" : "border-slate-200"}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">{plan.name}</h2>
                <p className="mt-2 min-h-12 text-sm leading-6 text-slate-600">{plan.description}</p>
              </div>
              {plan.id === "PRO" && <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">Popular</span>}
            </div>
            <p className="mt-5 text-4xl font-black text-slate-900">€0<span className="ml-1 text-sm font-medium text-slate-500">forever</span></p>
            <ul className="mt-6 flex-1 space-y-3 text-sm text-slate-700">
              {plan.features.map((feature) => <li key={feature} className="flex gap-2"><span className="font-bold text-teal-700">✓</span>{feature}</li>)}
            </ul>
            {loading ? (
              <span className="button-secondary mt-7 px-4 py-3">Loading…</span>
            ) : !user ? (
              <Link href="/register" className="button-primary mt-7 px-4 py-3">Create an account</Link>
            ) : (
              <Link href={`/checkout?plan=${plan.id}`} className="button-primary mt-7 px-4 py-3">
                {user.plan === plan.id ? "Current plan" : `Choose ${plan.name}`}
              </Link>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
