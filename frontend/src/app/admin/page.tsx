"use client";

import { useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import { useSession } from "@/lib/session";
import { useI18n } from "@/lib/i18n";
import { LocaleLink } from "@/components/locale-link";

const initialForm = {
  title: "",
  slug: "",
  category: "Clinic safety",
  description: "",
  content: "",
  requiredPlan: "FREE",
};

export default function AdminPage() {
  const { user, loading } = useSession();
  const { t } = useI18n();
  const [form, setForm] = useState({ ...initialForm, category: t("Clinic safety") });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    setSubmitting(true);
    try {
      const result = await api<{ lesson: { title: string; slug: string } }>("/api/admin/lessons", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setMessage(t('Created "{{title}}" at /lessons/{{slug}}.', { title: result.lesson.title, slug: result.lesson.slug }));
      setForm({ ...initialForm, category: t("Clinic safety") });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t("Could not create the lesson."));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <p className="text-slate-500">{t("Checking administrator access…")}</p>;
  if (!user) {
    return <p>{t("Please ")}<LocaleLink className="font-semibold text-teal-800 underline" href="/login">{t("log in")}</LocaleLink>{t(" with an administrator account.")}</p>;
  }
  if (user.role !== "ADMIN") {
    return <p role="alert" className="text-rose-800">{t("Administrator access is required.")}</p>;
  }

  return (
    <section className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
      <p className="text-sm font-bold uppercase tracking-[0.15em] text-teal-700">{t("Administrator")}</p>
      <h1 className="mt-2 text-3xl font-bold text-slate-900">{t("Create a lesson")}</h1>
      <p className="mt-3 text-sm leading-6 text-slate-600">{t("Choose a lesson track. Starter accounts can read the Starter track; Pro and Advanced accounts can read all tracks. New lessons receive a short starter quiz.")}</p>
      <form className="mt-7 grid gap-4 sm:grid-cols-2" onSubmit={submit}>
        <label className="text-sm font-semibold text-slate-700">
          {t("Title")}
          <input className="field mt-2" required minLength={3} maxLength={160} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
        </label>
        <label className="text-sm font-semibold text-slate-700">
          {t("URL slug")}
          <input className="field mt-2" required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" minLength={3} maxLength={80} placeholder="safe-clinic-practice" value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} />
        </label>
        <label className="text-sm font-semibold text-slate-700">
          {t("Category")}
          <input className="field mt-2" required minLength={2} maxLength={80} value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} />
        </label>
        <label className="text-sm font-semibold text-slate-700">
          {t("Required plan")}
          <select className="field mt-2" value={form.requiredPlan} onChange={(event) => setForm({ ...form, requiredPlan: event.target.value })}>
            <option value="FREE">{t("Starter")}</option>
            <option value="PRO">Pro</option>
            <option value="PREMIUM">{t("Advanced")}</option>
          </select>
        </label>
        <label className="text-sm font-semibold text-slate-700 sm:col-span-2">
          {t("Short description")}
          <textarea className="field mt-2 min-h-20" required minLength={10} maxLength={500} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
        </label>
        <label className="text-sm font-semibold text-slate-700 sm:col-span-2">
          {t("Lesson content")}
          <textarea className="field mt-2 min-h-56" required minLength={20} maxLength={30000} value={form.content} onChange={(event) => setForm({ ...form, content: event.target.value })} />
        </label>
        {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800 sm:col-span-2">{error}</p>}
        {message && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800 sm:col-span-2">{message}</p>}
        <button type="submit" disabled={submitting} className="button-primary px-4 py-3 sm:col-span-2">
          {submitting ? t("Creating…") : t("Create lesson")}
        </button>
      </form>
    </section>
  );
}
