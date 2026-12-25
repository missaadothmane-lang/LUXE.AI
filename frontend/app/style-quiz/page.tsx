"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, RotateCcw, Sparkles } from "lucide-react";

import LoadingOverlay from "@/components/LoadingOverlay";
import {
  api,
  money,
  type Product,
  type StyleProfile,
  type StyleQuizAnswers,
  type StyleQuizConfigResponse,
  type StyleQuizResponse,
  type StyleQuizStep,
} from "@/lib/api";
import { saveStyleProfile } from "@/lib/style";

const SECTION_LABELS: Record<string, string> = {
  hoodies: "Haut",
  vestes: "Veste",
  pantalons: "Pantalon",
  accessoires: "Accessoires",
};

export default function StyleQuizPage() {
  const router = useRouter();
  const [steps, setSteps] = useState<StyleQuizStep[]>([]);
  const [configAttempt, setConfigAttempt] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Partial<StyleQuizAnswers>>({});
  const [resultProfile, setResultProfile] = useState<StyleProfile | null>(null);
  const [assembledPieces, setAssembledPieces] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api
      .get<StyleQuizConfigResponse>("/api/ai/style-quiz?collection=true")
      .then(({ steps }) => {
        if (steps.length === 0) throw new Error("Missing quiz steps");
        if (active) setSteps(steps);
      })
      .catch(() => {
        if (active) setError("Le quiz est temporairement indisponible.");
      });
    return () => { active = false; };
  }, [configAttempt]);

  const currentStep = steps[stepIndex];
  const selectedValue = currentStep && answers[currentStep.id];
  const isComplementStep = currentStep?.id === "outfit_categories";
  const outfitSections = [answers.primary_piece, ...(answers.outfit_categories ?? "").split(",")].filter(
    (section): section is string => Boolean(section),
  );
  const budgetLabel = steps.find((step) => step.id === "budget")?.options.find(
    (option) => option.value === answers.budget,
  )?.label;

  const chooseOption = (stepId: StyleQuizStep["id"], value: string) => {
    setAnswers((prev) => {
      if (stepId === "primary_piece") {
        return {
          ...prev,
          primary_piece: value,
          outfit_categories: (prev.outfit_categories ?? "").split(",").filter(
            (section) => section && section !== value,
          ).join(","),
        };
      }
      if (stepId !== "outfit_categories") {
        return { ...prev, [stepId]: value };
      }

      const selected = (prev.outfit_categories ?? "").split(",").filter(Boolean);
      const next = selected.includes(value)
        ? selected.filter((item) => item !== value)
        : [...selected, value];
      return { ...prev, outfit_categories: next.join(",") };
    });
    setError("");
  };

  const goNext = async () => {
    if (!currentStep) return;
    if (!selectedValue) { setError("Choisissez une option pour continuer."); return; }
    if (stepIndex < steps.length - 1) { setStepIndex((v) => v + 1); return; }
    if (!steps.every((step) => answers[step.id])) {
      setError("Répondez à toutes les questions.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await api.post<StyleQuizResponse>("/api/ai/style-quiz", answers);
      const recs = await api.post<Product[]>("/api/ai/recommendations", {
        profile: res.profile,
        limit: outfitSections.length,
        strict: true,
      });
      saveStyleProfile(res.profile);
      setAssembledPieces(recs);
      setResultProfile(res.profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : "L’analyse de votre style a échoué.");
    } finally {
      setLoading(false);
    }
  };

  const resetQuiz = () => {
    setResultProfile(null);
    setAssembledPieces([]);
    setStepIndex(0);
    setAnswers({});
    setError("");
  };

  const goBack = () => {
    if (stepIndex === 0) return;
    setStepIndex((v) => v - 1);
    setError("");
  };

  if (!currentStep) {
    return (
      <main className="mx-auto max-w-2xl space-y-4 px-6 py-16 text-center">
        <p role="status">{error || "Chargement du quiz…"}</p>
        {error && (
          <button type="button" onClick={() => {
            setError("");
            setConfigAttempt((attempt) => attempt + 1);
          }}>
            Réessayer
          </button>
        )}
      </main>
    );
  }

  const progress = ((stepIndex + 1) / steps.length) * 100;
  const options = isComplementStep
    ? currentStep.options.filter((option) => option.value !== answers.primary_piece)
    : currentStep.options;

  return (
    <>
      <LoadingOverlay
        visible={loading}
        message="Analyse de votre style…"
        submessage="Création de votre profil et de votre formule de tenue"
      />

      <main className="mx-auto max-w-2xl px-6 py-16">
        {/* Header */}
        <div className="mb-8 text-center">
          <span className="mb-3 inline-block rounded-full border border-slate-200 px-3 py-1 text-[10px] font-medium uppercase tracking-widest text-slate-400 dark:border-slate-700">
            QUIZ DE STYLE IA
          </span>
          <h1 className="mb-2 text-[26px] font-medium text-slate-950 dark:text-white">
            {resultProfile ? "Votre formule de style" : "Composez une tenue à votre image"}
          </h1>
          <p className="text-[13px] text-slate-500">
            {resultProfile
              ? assembledPieces.length > 0
                ? "Votre sélection est prête. Découvrez les pièces qui composent votre tenue."
                : "Modifiez vos réponses pour explorer une autre combinaison."
              : `${steps.length} questions pour définir votre style, votre occasion et les pièces de votre tenue.`}
          </p>
        </div>

        {resultProfile ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-950 sm:p-8">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-950 px-3 py-1 text-[11px] font-medium text-white dark:bg-white dark:text-slate-950">
                <Sparkles className="h-3 w-3" />
                {resultProfile.style_name}
              </span>
              <span className="text-[11px] font-medium text-slate-400">
                {budgetLabel}
              </span>
            </div>

            <p className="mb-5 text-[14px] leading-relaxed text-slate-700 dark:text-slate-300">
              {resultProfile.summary}
            </p>

            <div className="mb-5 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="mb-1 text-[10px] font-medium uppercase tracking-widest text-slate-400">
                    {assembledPieces.length > 0 ? "Votre tenue assemblée" : "Les rayons sélectionnés"}
                  </p>
                  <p className="text-[15px] font-medium text-slate-900 dark:text-white">
                    {outfitSections.map((section) => SECTION_LABELS[section]).join(" + ")}
                  </p>
                </div>
                {assembledPieces.length > 0 && (
                  <span className="rounded-full bg-slate-950 px-3 py-1 text-[11px] font-medium text-white dark:bg-white dark:text-slate-950">
                    Total : {money(assembledPieces.reduce((sum, item) => sum + item.price, 0))}
                  </span>
                )}
              </div>

              {assembledPieces.length > 0 ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {assembledPieces.map((piece) => (
                    <Link
                      key={piece.id}
                      href={`/products/${piece.id}`}
                      style={{ textDecoration: "none" }}
                      className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 transition hover:border-slate-400 dark:border-slate-700 dark:bg-slate-950"
                    >
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-900">
                        <Image
                          src={piece.image}
                          alt={piece.name}
                          fill
                          sizes="56px"
                          className="object-contain p-1"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                          {SECTION_LABELS[piece.store_section ?? ""] ?? piece.category}
                        </p>
                        <p className="truncate text-[13px] font-medium text-slate-950 dark:text-white">
                          {piece.name}
                        </p>
                        <p className="text-[12px] font-medium text-slate-600 dark:text-slate-300">
                          {money(piece.price)}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="mt-1 text-[12px] text-slate-500">
                  Aucune tenue disponible ne réunit tous vos choix dans ce budget.
                </p>
              )}
            </div>

            <div className="mb-6 flex flex-wrap gap-2">
              {(resultProfile.styles ?? []).map((styleTag) => (
                <span
                  key={styleTag}
                  className="rounded-full border border-slate-300 bg-slate-100 px-3 py-1 text-[11px] font-medium capitalize text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  Style : {styleTag}
                </span>
              ))}
              {resultProfile.categories.map((cat) => (
                <span
                  key={cat}
                  className="rounded-full border border-slate-200 px-3 py-1 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
                >
                  {cat}
                </span>
              ))}
              {resultProfile.gender && (
                <span className="rounded-full border border-slate-200 px-3 py-1 text-[11px] font-medium capitalize text-slate-600 dark:border-slate-700 dark:text-slate-300">
                  {resultProfile.gender}
                </span>
              )}
              {resultProfile.keywords.slice(0, 6).map((kw) => (
                <span
                  key={kw}
                  className="rounded-full border border-slate-200/80 px-2.5 py-1 text-[11px] text-slate-400 dark:border-slate-800"
                >
                  #{kw}
                </span>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              {assembledPieces.length === 0 && (
                <button type="button" onClick={() => setResultProfile(null)} className="text-[13px] underline">
                  Modifier mes réponses
                </button>
              )}
              <button
                type="button"
                onClick={resetQuiz}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-4 py-2.5 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Refaire le quiz
              </button>
              <button
                type="button"
                onClick={() => router.push(assembledPieces.length > 0 ? "/products?style=personalized" : "/products")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950 px-5 py-2.5 text-[13px] font-medium text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
              >
                {assembledPieces.length > 0 ? "Voir les pièces recommandées" : "Explorer la collection"}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <>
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
                Question {stepIndex + 1} sur {steps.length}
              </p>
              <h2 className="mb-6 text-[18px] font-medium text-slate-950 dark:text-white">
                {currentStep.title}
              </h2>
              {isComplementStep && (
                <p className="mb-4 text-[13px] text-slate-500">Choisissez un ou plusieurs rayons complémentaires.</p>
              )}

              {error && (
                <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-[12px] text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-400">
                  {error}
                </div>
              )}

              {/* Options grid */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {options.map((option) => {
                  const active = isComplementStep
                    ? (selectedValue ?? "").split(",").includes(option.value)
                    : selectedValue === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => chooseOption(currentStep.id, option.value)}
                      aria-pressed={active}
                      className={`rounded-xl border px-4 py-3.5 text-left transition ${
                        active
                          ? "border-slate-950 bg-slate-950 text-white dark:border-white dark:bg-white dark:text-slate-950"
                          : "border-slate-200 bg-white text-slate-700 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-500"
                      }`}
                    >
                      <p className="mb-0.5 text-[13px] font-medium">{option.label}</p>
                      {option.hint && (
                        <p className={`text-[12px] ${active ? "text-white/60 dark:text-slate-950/60" : "text-slate-400"}`}>
                          {option.hint}
                        </p>
                      )}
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
                  Retour
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  disabled={loading}
                  className="rounded-lg bg-slate-950 px-5 py-2.5 text-[13px] font-medium text-white transition hover:bg-slate-800 disabled:opacity-60 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
                >
                  {stepIndex === steps.length - 1 ? "Voir ma formule" : "Continuer"}
                </button>
              </div>
            </div>
          </>
        )}

        <p className="mt-6 text-center text-[13px] text-slate-500">
          Déjà un profil de style ?{" "}
          <Link
            href="/products"
            style={{ textDecoration: "none" }}
            className="font-medium text-slate-950 transition hover:opacity-70 dark:text-white"
          >
            Parcourir les produits
          </Link>
        </p>
      </main>
    </>
  );
}
