"use client";

import { useI18n } from "@/lib/i18n";

export function LocalizedFallback({ message }: { message: string }) {
  const { t } = useI18n();
  return <p className="text-center text-slate-500">{t(message)}</p>;
}
