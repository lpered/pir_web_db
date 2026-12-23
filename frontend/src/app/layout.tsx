import { ClerkProvider } from "@clerk/nextjs";
import { enUS, esES } from "@clerk/localizations";
import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { LocaleLink } from "@/components/locale-link";
import { LocaleProvider } from "@/lib/i18n";
import { translate } from "@/lib/messages";
import { getRequestLocale } from "@/lib/request-locale";
import { SessionProvider } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return {
    title: translate(locale, "LearnLoop — Learn at your pace"),
    description: translate(locale, "A dental hygiene learning portal with practical lessons and progress tracking."),
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const localeHeader = (await headers()).get("x-learnloop-locale");
  const locale = localeHeader === "es" ? "es" : "en";

  return (
    <html lang={locale}>
      <body>
        <ClerkProvider localization={locale === "es" ? esES : enUS}>
          <LocaleProvider locale={locale}>
            <SessionProvider>
              <SiteHeader />
              <main className="mx-auto min-h-[calc(100vh-150px)] max-w-6xl px-5 py-10">{children}</main>
              <footer className="border-t border-slate-200 bg-white px-5 py-6 text-center text-sm text-slate-500">
                <div className="mx-auto max-w-6xl">
                  <p>{locale === "es" ? "LearnLoop · Formación en higiene dental" : "LearnLoop · Dental hygiene learning"}</p>
                  <nav className="mt-3 flex flex-wrap justify-center gap-5" aria-label={locale === "es" ? "Información legal" : "Legal"}>
                    <LocaleLink className="hover:text-teal-700" href="/terms">{locale === "es" ? "Condiciones" : "Terms"}</LocaleLink>
                    <LocaleLink className="hover:text-teal-700" href="/privacy">{locale === "es" ? "Privacidad" : "Privacy"}</LocaleLink>
                    <LocaleLink className="hover:text-teal-700" href="/refunds">{locale === "es" ? "Reembolsos" : "Refunds"}</LocaleLink>
                  </nav>
                </div>
              </footer>
            </SessionProvider>
          </LocaleProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
