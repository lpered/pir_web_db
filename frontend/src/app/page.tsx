"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useSession } from "@/lib/session";
import { useI18n } from "@/lib/i18n";
import { LocaleLink } from "@/components/locale-link";

type LessonSummary = {
  id: string;
  slug: string;
  title: string;
  category: string;
  description: string;
  requiredPlan: string;
  locked: boolean;
  completedAt: string | null;
};

type Workshop = { id: string; title: string; format: string };

const prettyPlan = (plan: string) => plan === "PREMIUM" ? "Advanced" : plan[0] + plan.slice(1).toLowerCase();

export default function HomePage() {
  const { user, loading } = useSession();
  const { t } = useI18n();
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [certificate, setCertificate] = useState<{ completed: number; total: number; eligible: boolean } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    let active = true;
    Promise.all([
      api<{ lessons: LessonSummary[] }>("/api/lessons"),
      user.plan === "PREMIUM" ? api<{ workshops: Workshop[] }>("/api/workshops") : Promise.resolve(null),
      user.plan === "PREMIUM" ? api<{ completed: number; total: number; eligible: boolean }>("/api/certificates") : Promise.resolve(null),
    ])
      .then(([lessonResult, workshopResult, certificateResult]) => {
        if (!active) return;
        setLessons(lessonResult.lessons);
        setWorkshops(workshopResult?.workshops ?? []);
        setCertificate(certificateResult);
        setError("");
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : t("Could not load your learning dashboard."));
      });
    return () => { active = false; };
  }, [user, t]);

  if (loading) return <p className="text-slate-500">{t("Loading your learning space…")}</p>;

  if (!user) {
    return (
      <div className="grid items-center gap-12 py-10 md:grid-cols-[1.1fr_0.9fr] md:py-20">
        <section>
          <p className="mb-4 text-sm font-bold uppercase tracking-[0.18em] text-teal-700">{t("A better way to grow")}</p>
          <h1 className="max-w-2xl text-5xl font-black leading-[1.08] tracking-tight text-slate-900 sm:text-6xl">
            {t("Learn good habits. Build confident care.")}
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
            {t("Short, practical dental hygiene lessons to help your clinic team learn at its own pace. Start with Starter for free, then choose Pro or Advanced.")}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <LocaleLink href="/register" className="button-primary px-5 py-3">{t("Create a free account")}</LocaleLink>
            <LocaleLink href="/plans" className="button-secondary px-5 py-3">{t("Explore plans")}</LocaleLink>
          </div>
          <p className="mt-4 text-sm text-slate-500">{t("Starter is free · Pro and Advanced include a 7-day trial")}</p>
        </section>
        <aside className="rounded-3xl bg-gradient-to-br from-teal-800 to-cyan-700 p-8 text-white shadow-xl shadow-teal-900/10">
          <div className="mb-8 inline-flex rounded-full bg-white/15 px-3 py-1 text-sm">{t("LearnLoop learning path")}</div>
          <div className="space-y-4">
            {["Sterilisation workflow", "Endodontic assisting", "Clinic safety"].map((item, index) => (
              <div key={item} className="flex items-center gap-4 rounded-2xl bg-white/10 p-4">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-sm font-bold text-teal-800">{index + 1}</span>
                <span className="font-semibold">{t(item)}</span>
              </div>
            ))}
          </div>
          <p className="mt-7 text-sm leading-6 text-teal-50">{t("Build knowledge in small steps, record completed lessons, and put safe clinic practices first.")}</p>
        </aside>
      </div>
    );
  }

  const completedCount = lessons.filter((lesson) => lesson.completedAt).length;
  return (
    <div className="space-y-10">
      <section className="flex flex-col justify-between gap-5 rounded-3xl bg-gradient-to-r from-teal-900 to-teal-700 p-7 text-white sm:flex-row sm:items-end sm:p-9">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.15em] text-teal-200">{t("Your learning dashboard")}</p>
          <h1 className="mt-2 text-3xl font-bold">{t("Welcome back")}</h1>
          <p className="mt-2 text-teal-100">{user.email} · {t(`${prettyPlan(user.plan)} plan`)}</p>
        </div>
        <LocaleLink
          href={user.hasBillingProfile ? "/account/billing" : "/plans"}
          className="button-secondary px-4 py-2.5"
        >
          {t(user.hasBillingProfile ? "Manage subscription and invoices" : "Manage plan")}
        </LocaleLink>
      </section>

      {error && <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-800">{error}</p>}
      <section>
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">{t("Your lessons")}</h2>
            <p className="mt-1 text-slate-600">{t("{{completed}} of {{total}} completed", { completed: completedCount, total: lessons.length })}</p>
          </div>
          {lessons.length > 0 && (
            <div className="hidden h-2 w-40 overflow-hidden rounded-full bg-slate-200 sm:block">
              <div className="h-full rounded-full bg-teal-600" style={{ width: `${(completedCount / lessons.length) * 100}%` }} />
            </div>
          )}
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {lessons.map((lesson) => (
            <article key={lesson.id} className={`rounded-2xl border bg-white p-5 shadow-sm ${lesson.locked ? "border-slate-200 opacity-80" : "border-teal-100"}`}>
              <div className="flex items-center justify-between gap-3">
                <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">{lesson.category}</span>
                {lesson.completedAt ? <span className="text-xs font-semibold text-emerald-700">{t("Completed")}</span> : null}
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-900">{lesson.title}</h3>
              <p className="mt-2 min-h-12 text-sm leading-6 text-slate-600">{lesson.description}</p>
              {lesson.locked ? (
                <div className="mt-5 flex items-center justify-between gap-3">
                  <span className="text-sm text-slate-500">{t("Requires {{plan}}", { plan: t(prettyPlan(lesson.requiredPlan)) })}</span>
                  <LocaleLink href="/plans" className="button-primary px-3 py-2 text-sm">{t("Upgrade")}</LocaleLink>
                </div>
              ) : (
                <LocaleLink href={`/lessons/${lesson.slug}`} className="mt-5 inline-flex font-semibold text-teal-800 hover:text-teal-600">
                  {t(lesson.completedAt ? "Review lesson →" : "Open lesson →")}
                </LocaleLink>
              )}
            </article>
          ))}
        </div>
      </section>

      {user.plan === "PREMIUM" && (
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-xl font-bold">{t("Premium workshops")}</h2>
            <div className="mt-4 space-y-3">
              {workshops.map((workshop) => <p key={workshop.id} className="rounded-xl bg-slate-50 p-3 text-sm">{workshop.title} <span className="text-slate-500">· {workshop.format}</span></p>)}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-xl font-bold">{t("Certificate")}</h2>
            <p className="mt-3 text-slate-600">
              {certificate ? t("{{completed}} of {{total}} lessons completed.", { completed: certificate.completed, total: certificate.total }) : t("Loading completion status…")}
            </p>
            {certificate?.eligible ? (
              <a href={`${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:33009"}/api/certificates/download`} className="button-primary mt-4 px-4 py-2.5">{t("Download certificate")}</a>
            ) : <p className="mt-3 text-sm text-slate-500">{t("Complete every lesson to earn your certificate.")}</p>}
          </div>
        </section>
      )}
    </div>
  );
}
