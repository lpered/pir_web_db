import type { Metadata } from "next";
import { translate } from "@/lib/messages";
import { getRequestLocale } from "@/lib/request-locale";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return {
    title: `${translate(locale, "Refund Policy")} | LearnLoop`,
    description: translate(locale, "LearnLoop refund window and request process."),
    alternates: { languages: { en: "/en/refunds", es: "/es/refunds" } },
  };
}

export default async function RefundPolicyPage() {
  const locale = await getRequestLocale();
  const t = (key: string) => translate(locale, key);
  return (
    <article className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-10">
      <p className="text-sm font-bold uppercase tracking-[0.15em] text-teal-700">{t("Legal")}</p>
      <h1 className="mt-3 text-4xl font-black text-slate-900">{t("Refund Policy")}</h1>
      <p className="mt-3 text-sm text-slate-500">{t("Effective 18 December 2026")}</p>

      <div className="mt-8 space-y-7 leading-7 text-slate-700">
        <section>
          <h2 className="text-xl font-bold text-slate-900">{t("Refund window")}</h2>
          <p className="mt-2">
            {t("LearnLoop offers refunds for a valid request made within 14 days of the original paid subscription charge.")}
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-slate-900">{t("How to request a refund")}</h2>
          <p className="mt-2">
            {t("Email ")}<a className="font-semibold text-teal-800 hover:underline" href="mailto:hello@pirulais.com">hello@pirulais.com</a>
            {t(" from the email address associated with your LearnLoop account. Include the date of purchase and the last four digits or billing identifier you have for the transaction.")}
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-slate-900">{t("Review and timing")}</h2>
          <p className="mt-2">
            {t("LearnLoop and Paddle will review the request and process an approved refund through Paddle using the original payment method. Refund arrival time depends on the payment provider or bank.")}
          </p>
          <p className="mt-3">
            {t("A refund ends or reverses paid plan access as applicable. Renewal charges can be eligible for review if a valid request is made within 14 days of the renewal charge. Refund eligibility may be limited where required by law. To stop future renewals, cancel the subscription before the next renewal date.")}
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-slate-900">{t("Questions")}</h2>
          <p className="mt-2">
            {t("Contact ")}<a className="font-semibold text-teal-800 hover:underline" href="mailto:hello@pirulais.com">hello@pirulais.com</a>
            {t(" for help with a refund or cancellation.")}
          </p>
        </section>
      </div>
    </article>
  );
}
