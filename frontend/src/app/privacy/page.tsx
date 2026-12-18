import type { Metadata } from "next";
import { translate } from "@/lib/messages";
import { getRequestLocale } from "@/lib/request-locale";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return {
    title: `${translate(locale, "Privacy Policy")} | LearnLoop`,
    description: translate(locale, "How LearnLoop handles account, learning, and payment data."),
    alternates: { languages: { en: "/en/privacy", es: "/es/privacy" } },
  };
}

export default async function PrivacyPage() {
  const locale = await getRequestLocale();
  const t = (key: string) => translate(locale, key);
  return (
    <article className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-10">
      <p className="text-sm font-bold uppercase tracking-[0.15em] text-teal-700">{t("Legal")}</p>
      <h1 className="mt-3 text-4xl font-black text-slate-900">{t("Privacy Policy")}</h1>
      <p className="mt-3 text-sm text-slate-500">{t("Effective 18 December 2026")}</p>

      <div className="mt-8 space-y-7 leading-7 text-slate-700">
        <section>
          <h2 className="text-xl font-bold text-slate-900">{t("Who is responsible")}</h2>
          <p className="mt-2">
            {t("LearnLoop operates the service. For privacy questions or requests, contact")}
            {" "}<a className="font-semibold text-teal-800 hover:underline" href="mailto:hello@pirulais.com">hello@pirulais.com</a>.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-slate-900">{t("Account data")}</h2>
          <p className="mt-2">
            {t("We process account data you provide when you register or log in, primarily your email address and authentication information. We also maintain your subscription and plan status so the service can provide the access associated with your account.")}
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-slate-900">{t("Learning progress data")}</h2>
          <p className="mt-2">
            {t("We process learning progress data such as completed lessons, quiz attempts and scores, certificates, and workshop or lesson access. This data lets us show your dashboard, track progress, and enforce your plan's learning permissions.")}
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-slate-900">{t("Payment processing by Paddle")}</h2>
          <p className="mt-2">
            {t("Paddle acts as merchant of record and processes paid subscriptions, billing details, and checkout information on its systems. Payment card or account details are provided directly to Paddle. LearnLoop receives the minimum data needed to manage account access and billing, such as subscription or customer identifiers, purchase status, plan status, and transaction information.")}
          </p>
          <p className="mt-3">
            {t("Paddle may use payment data to provide checkout, prevent fraud, process refunds and chargebacks, calculate taxes, maintain compliance records, and meet legal obligations. Your use of Paddle checkout is also subject to ")}
            {" "}
            <a className="font-semibold text-teal-800 hover:underline" href="https://www.paddle.com/legal/privacy" target="_blank" rel="noopener noreferrer">
              {t("Paddle's Privacy Policy")}
            </a>.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-slate-900">{t("How data is used")}</h2>
          <p className="mt-2">
            {t("We use personal data to operate accounts, provide lessons and progress tracking, administer subscriptions, prevent abuse, respond to support requests, enforce our terms, and meet applicable legal obligations. Depending on the data and purpose, processing may be necessary to provide the service, based on your consent, in our legitimate interests, or required to comply with law.")}
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-slate-900">{t("Cookies and technical data")}</h2>
          <p className="mt-2">
            {t("LearnLoop uses essential cookies or browser storage for authentication and security. We do not use payment card details in this storage. Paddle may set its own cookies or use similar technologies while you complete checkout, under Paddle's own privacy notice.")}
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-slate-900">{t("Retention and sharing")}</h2>
          <p className="mt-2">
            {t("We retain account and learning data while your account remains active or as needed to operate the service and comply with legal requirements. We do not sell personal data. We share data only with service providers needed to operate LearnLoop, including Paddle for payment processing, and where required by law. Some information may be retained longer when needed for tax, accounting, fraud prevention, dispute resolution, or other legal obligations.")}
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-slate-900">{t("Security")}</h2>
          <p className="mt-2">
            {t("We use reasonable administrative and technical safeguards to protect account and learning data. No internet service can guarantee absolute security. Payment card data should be entered only through Paddle's secure checkout, not into LearnLoop forms.")}
          </p>
        </section>

        <section>
          <h2 className="text-xl font-bold text-slate-900">{t("Your choices")}</h2>
          <p className="mt-2">
            {t("You may request access, correction, or deletion of personal data, subject to applicable law and necessary recordkeeping. Contact")}
            {" "}<a className="font-semibold text-teal-800 hover:underline" href="mailto:hello@pirulais.com">hello@pirulais.com</a>.
          </p>
        </section>
      </div>
    </article>
  );
}
