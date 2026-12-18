"use client";

import { useEffect, useState, type FormEvent } from "react";
import { api, downloadFile } from "@/lib/api";
import { useSession } from "@/lib/session";
import { useI18n } from "@/lib/i18n";
import { LocaleLink } from "@/components/locale-link";

type Lesson = {
  id: string;
  slug: string;
  title: string;
  category: string;
  description: string;
  content: string;
  requiredPlan: string;
  completedAt: string | null;
};

type Question = { prompt: string; choices: string[] };

export function LessonView({ slug }: { slug: string }) {
  const { user, loading } = useSession();
  const { t } = useI18n();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [score, setScore] = useState<{ score: number; total: number } | null>(null);
  const [error, setError] = useState("");
  const [quizError, setQuizError] = useState("");
  const [working, setWorking] = useState(false);

  useEffect(() => {
    if (!user) return;
    let active = true;
    api<{ lesson: Lesson }>(`/api/lessons/${encodeURIComponent(slug)}`)
      .then(async (result) => {
        if (!active) return;
        setLesson(result.lesson);
        if (user.plan !== "FREE") {
          try {
            const quiz = await api<{ questions: Question[] }>(`/api/lessons/${encodeURIComponent(slug)}/quiz`);
            if (active) setQuestions(quiz.questions);
          } catch (reason) {
            if (active) setQuizError(reason instanceof Error ? reason.message : t("Could not load the quiz."));
          }
        }
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : t("Could not load this lesson."));
      });
    return () => { active = false; };
  }, [slug, user, t]);

  if (loading) return <p className="text-slate-500">{t("Loading lesson…")}</p>;
  if (!user) {
    return (
      <section className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center">
        <h1 className="text-2xl font-bold">{t("Sign in to open this lesson")}</h1>
        <LocaleLink href="/login" className="button-primary mt-5 px-5 py-3">{t("Log in")}</LocaleLink>
      </section>
    );
  }

  async function completeLesson() {
    setWorking(true);
    setError("");
    try {
      const result = await api<{ completedAt: string }>(`/api/lessons/${encodeURIComponent(slug)}/complete`, { method: "POST" });
      setLesson((current) => current ? { ...current, completedAt: result.completedAt } : current);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t("Could not save your progress."));
    } finally {
      setWorking(false);
    }
  }

  async function submitQuiz(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setWorking(true);
    setQuizError("");
    try {
      const result = await api<{ score: number; total: number }>(`/api/lessons/${encodeURIComponent(slug)}/quiz`, {
        method: "POST",
        body: JSON.stringify({ answers: selected }),
      });
      setScore(result);
    } catch (reason) {
      setQuizError(reason instanceof Error ? reason.message : t("Could not submit the quiz."));
    } finally {
      setWorking(false);
    }
  }

  async function getPdf() {
    setWorking(true);
    setError("");
    try {
      await downloadFile(`/api/lessons/${encodeURIComponent(slug)}/pdf`, `${slug}.pdf`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t("Could not download the lesson."));
    } finally {
      setWorking(false);
    }
  }

  if (error && !lesson) {
    return (
      <section className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8">
        <h1 className="text-2xl font-bold">{t("This lesson is unavailable")}</h1>
        <p role="alert" className="mt-3 text-rose-800">{error}</p>
        <LocaleLink href="/plans" className="button-primary mt-5 px-4 py-2.5">{t("Explore plans")}</LocaleLink>
      </section>
    );
  }
  if (!lesson) return <p className="text-slate-500">{t("Loading lesson…")}</p>;

  return (
    <article className="mx-auto max-w-3xl">
      <LocaleLink href="/" className="text-sm font-semibold text-teal-800 hover:underline">{t("← Back to dashboard")}</LocaleLink>
      <header className="mt-5 rounded-3xl bg-gradient-to-br from-teal-900 to-teal-700 p-7 text-white sm:p-9">
        <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">{lesson.category}</span>
        <h1 className="mt-5 text-3xl font-black leading-tight sm:text-4xl">{lesson.title}</h1>
        <p className="mt-3 leading-7 text-teal-100">{lesson.description}</p>
      </header>
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="space-y-5 text-base leading-8 text-slate-700">
          {lesson.content.split("\n\n").map((paragraph, index) => <p key={index}>{paragraph}</p>)}
        </div>
        {error && <p role="alert" className="mt-5 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
        <div className="mt-7 flex flex-wrap gap-3 border-t border-slate-100 pt-5">
          <button onClick={completeLesson} disabled={working || Boolean(lesson.completedAt)} className="button-primary px-4 py-2.5">
            {lesson.completedAt ? t("Lesson completed ✓") : working ? t("Saving…") : t("Mark lesson complete")}
          </button>
          {user.plan !== "FREE" && <button onClick={getPdf} disabled={working} className="button-secondary px-4 py-2.5">{t("Download PDF")}</button>}
        </div>
      </div>

      {user.plan === "FREE" ? (
        <section className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-6">
          <h2 className="text-lg font-bold text-slate-900">{t("Want to check your knowledge?")}</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">{t("Pro and Premium unlock the full lesson library, quizzes, and PDF downloads.")}</p>
          <LocaleLink href="/plans" className="button-primary mt-4 px-4 py-2.5">{t("Explore plans")}</LocaleLink>
        </section>
      ) : (
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <h2 className="text-2xl font-bold text-slate-900">{t("Knowledge check")}</h2>
          {quizError && questions.length === 0 ? (
            <p role="alert" className="mt-4 text-sm text-rose-800">{quizError}</p>
          ) : questions.length === 0 ? (
            <p className="mt-4 text-slate-600">{t("This lesson does not have a quiz yet.")}</p>
          ) : score ? (
            <div className="mt-5 rounded-xl bg-teal-50 p-5">
              <p className="text-lg font-bold text-teal-900">{t("Your score: {{score}} / {{total}}", { score: score.score, total: score.total })}</p>
              <p className="mt-1 text-sm text-teal-800">{t("Your result has been saved to your account.")}</p>
            </div>
          ) : (
            <form onSubmit={submitQuiz} className="mt-5 space-y-6">
              {questions.map((question, questionIndex) => (
                <fieldset key={`${question.prompt}-${questionIndex}`}>
                  <legend className="font-semibold text-slate-800">{questionIndex + 1}. {question.prompt}</legend>
                  <div className="mt-3 space-y-2">
                    {question.choices.map((choice, choiceIndex) => (
                      <label key={choice} className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 text-sm text-slate-700 hover:bg-slate-50">
                        <input
                          type="radio"
                          name={`question-${questionIndex}`}
                          checked={selected[questionIndex] === choiceIndex}
                          onChange={() => setSelected((current) => {
                            const next = [...current];
                            next[questionIndex] = choiceIndex;
                            return next;
                          })}
                          required
                          className="mt-1 accent-teal-700"
                        />
                        {choice}
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
              {quizError && <p role="alert" className="text-sm text-rose-800">{quizError}</p>}
              <button type="submit" disabled={working || selected.length !== questions.length} className="button-primary px-4 py-2.5">
                {working ? t("Saving score…") : t("Submit answers")}
              </button>
            </form>
          )}
        </section>
      )}
    </article>
  );
}
