"use client";

import { SignInButton } from "@clerk/nextjs";
import { useState } from "react";
import { LocaleLink } from "@/components/locale-link";
import { api } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { useSession } from "@/lib/session";

export default function BillingAccountPage() {
  const { user, loading } = useSession();
  const { t } = useI18n();
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState("");

  async function openPortal() {
    setOpening(true);
    setError("");
    try {
      const { url } = await api<{ url: string }>("/api/billing/portal", { method: "POST" });
      window.location.assign(url);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t("Could not open billing portal."));
      setOpening(false);
    }
  }

  if (loading) {
    return <p className="text-slate-600">{t("Loading…")}</p>;
  }

  return (
    <section className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <h1 className="text-3xl font-bold text-slate-900">{t("Billing and account")}</h1>
      {!user ? (
        <div className="mt-5">
          <p className="text-slate-600">{t("Sign in to manage your billing.")}</p>
          <SignInButton mode="modal">
            <button className="button-primary mt-5 px-5 py-3" type="button">{t("Log in")}</button>
          </SignInButton>
        </div>
      ) : user.hasBillingProfile ? (
        <>
          <p className="mt-3 text-slate-600">{t("Manage subscription and invoices")}</p>
          <button
            className="button-primary mt-5 px-5 py-3 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={opening}
            onClick={() => void openPortal()}
            type="button"
          >
            {opening ? t("Opening billing…") : t("Open billing portal")}
          </button>
          {error && <p role="alert" className="mt-4 text-sm text-rose-700">{error}</p>}
        </>
      ) : (
        <div className="mt-3">
          <p className="text-slate-600">{t("There is no Paddle billing profile linked to this account yet.")}</p>
          <LocaleLink className="button-primary mt-5 inline-block px-5 py-3" href="/plans">
            {t("View plans")}
          </LocaleLink>
        </div>
      )}
    </section>
  );
}
