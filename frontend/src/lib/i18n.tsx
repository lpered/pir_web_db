"use client";

import { createContext, useCallback, useContext } from "react";
import { translate } from "@/lib/messages";

export type Locale = "en" | "es";

const LocaleContext = createContext<Locale>("en");

export function LocaleProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useI18n() {
  const locale = useContext(LocaleContext);
  const t = useCallback(
    (key: string, values?: Record<string, string | number>) => translate(locale, key, values),
    [locale],
  );
  const formatCurrency = useCallback(
    (amount: number) => new Intl.NumberFormat(locale === "es" ? "es-ES" : "en-IE", {
      style: "currency",
      currency: "EUR",
      maximumFractionDigits: 2,
    }).format(amount),
    [locale],
  );
  return {
    locale,
    t,
    formatCurrency,
  };
}
