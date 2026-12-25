"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";

import LoadingOverlay from "@/components/LoadingOverlay";
import {
  api,
  type StyleQuizAnswers,
  type StyleQuizConfigResponse,
  type StyleQuizResponse,
} from "@/lib/api";
import {
  FALLBACK_QUIZ_STEPS,
  isQuizComplete,
  saveStyleProfile,
  type QuizStepId,
} from "@/lib/style";

export default function StyleQuizPage() {
  const router = useRouter();
  const [steps, setSteps] = useState(FALLBACK_QUIZ_STEPS);
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Partial<StyleQuizAnswers>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get<StyleQuizConfigResponse>("/api/ai/style-quiz")
      .then((res) => {
        if (res.steps.length > 0) {
          setSteps(res.steps);
          setStepIndex(0);
          setAnswers({});
        }
      })
      .catch(() => setSteps(FALLBACK_QUIZ_STEPS));
  }, []);

  const currentStep = steps[stepIndex];
  const progress = ((stepIndex + 1) / steps.length) * 100;

  const selectedValue = useMemo(() => {
    if (!currentStep) return undefined;
    return answers[currentStep.id];
  }, [answers, currentStep]);

  const chooseOption = (stepId: QuizStepId, value: string) => {
    setAnswers((prev) => ({ ...prev, [stepId]: value }));
    setError("");
  };

  const goNext = async () => {
    if (!selectedValue) { setError("Please select an option to continue."); return; }
    if (stepIndex < steps.length - 1) { setStepIndex((v) => v + 1); return; }
    if (!isQuizComplete(answers, steps)) { setError("Please complete every question."); return; }

    setLoading(true);
    setError("");
    try {
      const res = await api.post<StyleQuizResponse>("/api/ai/style-quiz", answers as StyleQuizAnswers);
      saveStyleProfile(res.profile);
      router.push("/products?style=personalized");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Style analysis failed");
    } finally {
      setLoading(false);
    }
  };

  const goBack = () => {
    if (stepIndex === 0) return;
    setStepIndex((v) => v - 1);
    setError("");
  };

  if (!currentStep) return null;

  return (
    <>
      <LoadingOverlay
        visible={loading}
        message="Analyzing your style..."
        submessage="Building your personalized shopping profile"
      />

      <main className="mx-auto max-w-2xl px-6 py-16">
        {/* Header */}
        <div className="mb-8 text-center">
          <span className="mb-3 inline-block rounded-full border border-slate-200 px-3 py-1 text-[10px] font-medium uppercase tracking-widest text-slate-400 dark:border-slate-700">
            AI Style Quiz
          </span>
          <h1 className="mb-2 text-[26px] font-medium text-slate-950 dark:text-white">
            Discover your signature style
          </h1>
          <p className="text-[13px] text-slate-500">
            Answer 5 quick questions to unlock intelligent recommendations and search.
          </p>
        </div>

        {/* Progress bar */}
        <div className="mb-8 h-1 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-slate-950 transition-all duration-300 dark:bg-white"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-slate-200 p-6 dark:border-slate-800 sm:p-8">
          <p className="mb-1 text-[10px] font-medium uppercase tracking-widest text-slate-400">
            Question {stepIndex + 1} of {steps.length}
          </p>
          <h2 className="mb-6 text-[18px] font-medium text-slate-950 dark:text-white">
            {currentStep.title}
          </h2>

          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-[12px] text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-400">
              {error}
            </div>
          )}

          {/* Options grid */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {currentStep.options.map((option) => {
              const active = selectedValue === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => chooseOption(currentStep.id, option.value)}
                  className={`rounded-xl border px-4 py-3.5 text-left transition ${
                    active
                      ? "border-slate-950 bg-slate-950 text-white dark:border-white dark:bg-white dark:text-slate-950"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-500"
                  }`}
                >
                  <p className="mb-0.5 text-[13px] font-medium">{option.label}</p>
                  <p className={`text-[12px] ${active ? "text-white/60 dark:text-slate-950/60" : "text-slate-400"}`}>
                    {option.hint}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Navigation */}
          <div className="mt-6 flex items-center justify-between">
            <button
              type="button"
              onClick={goBack}
              disabled={stepIndex === 0 || loading}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-4 py-2.5 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>
            <button
              type="button"
              onClick={goNext}
              disabled={loading}
              className="rounded-lg bg-slate-950 px-5 py-2.5 text-[13px] font-medium text-white transition hover:bg-slate-800 disabled:opacity-60 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
            >
              {stepIndex === steps.length - 1 ? "Reveal my style" : "Continue"}
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-[13px] text-slate-500">
          Already have a profile?{" "}
          <Link
            href="/products"
            style={{ textDecoration: "none" }}
            className="font-medium text-slate-950 transition hover:opacity-70 dark:text-white"
          >
            Browse products
          </Link>
        </p>
      </main>
    </>
  );
}