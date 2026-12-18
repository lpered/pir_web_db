"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import { useSession } from "@/lib/session";
import { useI18n } from "@/lib/i18n";
import { LocaleLink } from "@/components/locale-link";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const { refresh } = useSession();
  const { locale, t } = useI18n();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const isRegister = mode === "register";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api(`/api/auth/${mode}`, {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      await refresh();
      router.push(`/${locale}`);
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t("Could not authenticate."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
      <p className="text-sm font-bold uppercase tracking-[0.15em] text-teal-700">{t(isRegister ? "Start learning" : "Welcome back")}</p>
      <h1 className="mt-2 text-3xl font-bold text-slate-900">{t(isRegister ? "Create your account" : "Log in to LearnLoop")}</h1>
      <p className="mt-3 text-sm leading-6 text-slate-600">
        {t(isRegister ? "Your account starts on the Free plan. No payment details needed." : "Pick up where you left off in your learning journey.")}
      </p>
      <form className="mt-7 space-y-4" onSubmit={submit}>
        <label className="block text-sm font-semibold text-slate-700">
          {t("Email")}
          <input className="field mt-2" type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <label className="block text-sm font-semibold text-slate-700">
          {t("Password")}
          <input className="field mt-2" type="password" autoComplete={isRegister ? "new-password" : "current-password"} required minLength={8} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} />
          {isRegister && <span className="mt-1 block text-xs font-normal text-slate-500">{t("Use at least 8 characters.")}</span>}
        </label>
        {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
        <button className="button-primary w-full px-4 py-3" type="submit" disabled={submitting}>
          {submitting ? t("Please wait…") : isRegister ? t("Create account") : t("Log in")}
        </button>
      </form>
      <p className="mt-5 text-center text-sm text-slate-600">
        {t(isRegister ? "Already have an account? " : "New to LearnLoop? ")}
        <LocaleLink className="font-semibold text-teal-800 hover:underline" href={isRegister ? "/login" : "/register"}>
          {t(isRegister ? "Log in" : "Create an account")}
        </LocaleLink>
      </p>
    </div>
  );
}
