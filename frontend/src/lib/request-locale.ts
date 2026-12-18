import { headers } from "next/headers";
import type { Locale } from "@/lib/i18n";

export async function getRequestLocale(): Promise<Locale> {
  return (await headers()).get("x-learnloop-locale") === "es" ? "es" : "en";
}
