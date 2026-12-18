"use client";

import { useI18n, type Locale } from "@/lib/i18n";

export function LocaleSwitcher() {
  const { locale } = useI18n();
  const otherLocale: Locale = locale === "en" ? "es" : "en";
  const flag = otherLocale === "es" ? "🇪🇸" : "🇬🇧";
  const label = locale === "en" ? "Switch language to Spanish" : "Cambiar idioma a inglés";

  function switchLocale() {
    const path = window.location.pathname.replace(/^\/(en|es)(?=\/|$)/, "") || "/";
    document.cookie = `learnloop_locale=${otherLocale}; path=/; max-age=31536000; samesite=lax`;
    window.location.assign(`/${otherLocale}${path}${window.location.search}`);
  }

  return (
    <button
      type="button"
      onClick={switchLocale}
      className="inline-flex h-9 w-10 items-center justify-center rounded-lg border border-slate-200 text-lg hover:bg-slate-50"
      aria-label={label}
      title={label}
      lang={otherLocale}
    >
      <span aria-hidden="true">{flag}</span>
    </button>
  );
}
