"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSession } from "@/lib/session";
import { useI18n } from "@/lib/i18n";
import { LocaleLink } from "@/components/locale-link";
import { LocaleSwitcher } from "@/components/locale-switcher";

const planName = (plan: string) => plan[0] + plan.slice(1).toLowerCase();

export function SiteHeader() {
  const { user, loading, error: sessionError, logout } = useSession();
  const { locale, t } = useI18n();
  const router = useRouter();
  const [error, setError] = useState("");

  async function handleLogout() {
    setError("");
    try {
      await logout();
      router.push(`/${locale}`);
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t("Could not log out."));
    }
  }

  return (
    <header className="border-b border-slate-200 bg-white/90">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
        <LocaleLink href="/" className="text-xl font-extrabold tracking-tight text-teal-800">
          LearnLoop<span className="text-teal-500">.</span>
        </LocaleLink>
        <nav className="flex items-center gap-4 text-sm font-medium text-slate-600">
          <LocaleLink className="hover:text-teal-700" href="/plans">{t("Plans")}</LocaleLink>
          <LocaleLink className="hidden hover:text-teal-700 lg:inline" href="/terms">{t("Terms")}</LocaleLink>
          <LocaleLink className="hidden hover:text-teal-700 lg:inline" href="/privacy">{t("Privacy")}</LocaleLink>
          <LocaleLink className="hidden hover:text-teal-700 lg:inline" href="/refunds">{t("Refund")}</LocaleLink>
          {user && <LocaleLink className="hover:text-teal-700" href="/">{t("My learning")}</LocaleLink>}
          {user?.role === "ADMIN" && <LocaleLink className="hover:text-teal-700" href="/admin">{t("Admin")}</LocaleLink>}
          {loading ? (
            <span className="text-slate-400">{t("Loading…")}</span>
          ) : user ? (
            <>
              <span className="hidden rounded-full bg-teal-50 px-3 py-1 text-xs text-teal-800 sm:inline">
                {t(planName(user.plan))}
              </span>
              <button onClick={handleLogout} className="button-secondary px-3 py-2">{t("Log out")}</button>
            </>
          ) : (
            <>
              <LocaleLink className="hover:text-teal-700" href="/login">{t("Log in")}</LocaleLink>
              <LocaleLink className="button-primary px-3 py-2" href="/register">{t("Get started")}</LocaleLink>
            </>
          )}
          <LocaleSwitcher />
        </nav>
      </div>
      {(error || sessionError) && <p role="alert" className="mx-auto max-w-6xl px-5 pb-3 text-sm text-rose-700">{error || `${t("Session check failed:")} ${sessionError}`}</p>}
    </header>
  );
}
