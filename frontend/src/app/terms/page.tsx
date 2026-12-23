import type { Metadata } from "next";
import { translate } from "@/lib/messages";
import { getRequestLocale } from "@/lib/request-locale";
import { LocaleLink } from "@/components/locale-link";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return {
    title: `${translate(locale, "Terms of Service")} | LearnLoop`,
    description: translate(locale, "Terms governing use of LearnLoop."),
    alternates: { languages: { en: "/en/terms", es: "/es/terms" } },
  };
}

export default async function TermsPage() {
  const locale = await getRequestLocale();
  const t = (key: string) => translate(locale, key);
  return (
    <article className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-10">
      <p className="text-sm font-bold uppercase tracking-[0.15em] text-teal-700">{t("Legal")}</p>
      <h1 className="mt-3 text-4xl font-black text-slate-900">{t("Terms of Service")}</h1>
      <p className="mt-3 text-sm text-slate-500">{t("Effective 18 December 2026")}</p>

      <div className="mt-8 space-y-7 leading-7 text-slate-700">
        <section>
          <h2 className="text-xl font-bold text-slate-900">{t("1. Provider")}</h2>
          <p className="mt-2">
            {t('LearnLoop operates this service ("LearnLoop", "we", or "us"). Questions can be sent to ')}
            <a className="font-semibold text-teal-800 hover:underline" href="mailto:hello@pirulais.com">hello@pirulais.com</a>.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-slate-900">{t("2. Subscription and payments")}</h2>
          <p className="mt-2">
            {t("LearnLoop offers a permanently free Starter plan and paid Pro and Advanced plans. Pro is €1/month or €10/year, and Advanced is €5/month or €50/year before applicable taxes. Prices may be localized by country and are shown in Paddle checkout. Pro and Advanced include a seven-day free trial. Paddle is the merchant of record and legal seller for paid LearnLoop subscriptions. Paddle accepts payment for the subscription and issues the sales invoice, while LearnLoop provides and operates the service. Paddle's checkout terms, accepted payment methods, taxes, and buyer policies apply to the purchase.")}
          </p>
          <p className="mt-3">
            {t("By purchasing a subscription, you authorize recurring charges at the applicable price until you cancel. The recurring price, billing interval, and any applicable tax are shown before payment is confirmed. Cancellation stops future renewals; it does not automatically refund a charge already made.")}
          </p>
          <p className="mt-3">
            {t("Paddle's legal information is available at")}
            {" "}
            <a className="font-semibold text-teal-800 hover:underline" href="https://www.paddle.com/legal/terms" target="_blank" rel="noopener noreferrer">
              paddle.com/legal/terms
            </a>.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-slate-900">{t("3. Account use")}</h2>
          <p className="mt-2">
            {t("You must provide accurate account information and keep your login credentials secure. You are responsible for activity under your account. Do not misuse the service, interfere with it, or attempt unauthorized access.")}
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-slate-900">{t("4. Learning content")}</h2>
          <p className="mt-2">
            {t("LearnLoop grants you a personal, limited, non-transferable right to access the learning content available to your plan. The content may not be resold, redistributed, or used to create competing services.")}
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-slate-900">{t("5. Cancellation and refunds")}</h2>
          <p className="mt-2">
            {t("You may cancel future renewals through the available subscription management process. Cancellation does not automatically refund an earlier charge. Refund requests are handled under our ")}
            <LocaleLink className="font-semibold text-teal-800 hover:underline" href="/refunds">{t("Refund Policy")}</LocaleLink>.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-slate-900">{t("6. Availability and changes")}</h2>
          <p className="mt-2">
            {t("We may update features or these terms. We will publish the updated terms on this page and update the effective date. Continued use after an update means you accept the revised terms where permitted by law.")}
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-slate-900">{t("7. Contact")}</h2>
          <p className="mt-2">
            {t("For terms, account, or service questions, contact ")}
            <a className="font-semibold text-teal-800 hover:underline" href="mailto:hello@pirulais.com">hello@pirulais.com</a>.
          </p>
        </section>
      </div>
    </article>
  );
}
