import { LocaleLink } from "@/components/locale-link";
import { translate } from "@/lib/messages";
import { getRequestLocale } from "@/lib/request-locale";

export default async function WelcomePage() {
  const locale = await getRequestLocale();
  const t = (key: string) => translate(locale, key);

  return (
    <section className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
      <p className="text-sm font-bold uppercase tracking-[0.15em] text-teal-700">{t("Checkout complete")}</p>
      <h1 className="mt-3 text-3xl font-black text-slate-900">{t("Thanks for choosing LearnLoop")}</h1>
      <p className="mt-4 leading-7 text-slate-600">{t("Your Paddle checkout is complete. Sign in with the email you used at checkout to continue.")}</p>
      <LocaleLink href="/login" className="button-primary mt-7 inline-flex px-5 py-3">{t("Log in")}</LocaleLink>
    </section>
  );
}
