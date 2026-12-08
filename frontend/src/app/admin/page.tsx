"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import { useSession } from "@/lib/session";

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
  const [form, setForm] = useState(initialForm);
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
      setMessage(`Created "${result.lesson.title}" at /lessons/${result.lesson.slug}.`);
      setForm(initialForm);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not create the lesson.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <p className="text-slate-500">Checking administrator access…</p>;
  if (!user) {
    return <p>Please <Link className="font-semibold text-teal-800 underline" href="/login">log in</Link> with an administrator account.</p>;
  }
  if (user.role !== "ADMIN") {
    return <p role="alert" className="text-rose-800">Administrator access is required.</p>;
  }

  return (
    <section className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
      <p className="text-sm font-bold uppercase tracking-[0.15em] text-teal-700">Administrator</p>
      <h1 className="mt-2 text-3xl font-bold text-slate-900">Create a lesson</h1>
      <p className="mt-3 text-sm leading-6 text-slate-600">Choose a lesson track. Free accounts can read the Free track; Pro and Premium accounts can read all tracks. New lessons receive a short starter quiz.</p>
      <form className="mt-7 grid gap-4 sm:grid-cols-2" onSubmit={submit}>
        <label className="text-sm font-semibold text-slate-700">
          Title
          <input className="field mt-2" required minLength={3} maxLength={160} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
        </label>
        <label className="text-sm font-semibold text-slate-700">
          URL slug
          <input className="field mt-2" required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" minLength={3} maxLength={80} placeholder="safe-clinic-practice" value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} />
        </label>
        <label className="text-sm font-semibold text-slate-700">
          Category
          <input className="field mt-2" required minLength={2} maxLength={80} value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} />
        </label>
        <label className="text-sm font-semibold text-slate-700">
          Required plan
          <select className="field mt-2" value={form.requiredPlan} onChange={(event) => setForm({ ...form, requiredPlan: event.target.value })}>
            <option value="FREE">Free</option>
            <option value="PRO">Pro</option>
            <option value="PREMIUM">Premium</option>
          </select>
        </label>
        <label className="text-sm font-semibold text-slate-700 sm:col-span-2">
          Short description
          <textarea className="field mt-2 min-h-20" required minLength={10} maxLength={500} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
        </label>
        <label className="text-sm font-semibold text-slate-700 sm:col-span-2">
          Lesson content
          <textarea className="field mt-2 min-h-56" required minLength={20} maxLength={30000} value={form.content} onChange={(event) => setForm({ ...form, content: event.target.value })} />
        </label>
        {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800 sm:col-span-2">{error}</p>}
        {message && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800 sm:col-span-2">{message}</p>}
        <button type="submit" disabled={submitting} className="button-primary px-4 py-3 sm:col-span-2">
          {submitting ? "Creating…" : "Create lesson"}
        </button>
      </form>
    </section>
  );
}
