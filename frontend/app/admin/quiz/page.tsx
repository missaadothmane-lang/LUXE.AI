"use client";

import { useEffect, useState } from "react";
import { 
  Sparkles, 
  Save, 
  HelpCircle, 
  Settings, 
  CheckCircle, 
  AlertTriangle,
  ChevronRight,
  Info,
  RefreshCw,
  Loader2
} from "lucide-react";

import { Skeleton } from "@/components/Card";
import Toast from "@/components/Toast";
import { api, apiFetch, type User, type StyleQuizStep, type StyleQuizOption } from "@/lib/api";

type AdminQuizResponse = {
  steps: StyleQuizStep[];
  use_gemini: boolean;
  has_gemini_key: boolean;
};

export default function AdminQuizPage() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoaded, setAuthLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const [steps, setSteps] = useState<StyleQuizStep[]>([]);
  const [useGemini, setUseGemini] = useState(false);
  const [hasGeminiKey, setHasGeminiKey] = useState(false);
  const [selectedStepIndex, setSelectedStepIndex] = useState(0);

  const isAdmin = user?.role?.toUpperCase() === "ADMIN";

  // Fetch auth status
  useEffect(() => {
    apiFetch<User>("/auth/me")
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setAuthLoaded(true));
  }, []);

  // Fetch active configurations
  const loadSettings = () => {
    setLoading(true);
    setError("");
    api
      .get<AdminQuizResponse>("/api/ai/admin/settings/quiz")
      .then((res) => {
        setSteps(res.steps);
        setUseGemini(res.use_gemini);
        setHasGeminiKey(res.has_gemini_key);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Unable to load quiz configurations");
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    if (!authLoaded) return;
    if (isAdmin) {
      loadSettings();
    } else {
      setLoading(false);
    }
  }, [authLoaded, isAdmin]);

  const handleSave = async () => {
    setSaving(true);
    setError("");
    try {
      const payload = {
        steps,
        use_gemini: useGemini,
      };
      await api.put("/api/ai/admin/settings/quiz", payload);
      setToast("Quiz configuration saved successfully");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save quiz configuration");
    } finally {
      setSaving(false);
    }
  };

  const handleStepTitleChange = (val: string) => {
    setSteps((prev) =>
      prev.map((step, idx) =>
        idx === selectedStepIndex ? { ...step, title: val } : step
      )
    );
  };

  const handleOptionChange = (optIdx: number, field: keyof StyleQuizOption, val: string) => {
    setSteps((prev) =>
      prev.map((step, idx) => {
        if (idx !== selectedStepIndex) return step;
        const newOptions = step.options.map((opt, oIdx) =>
          oIdx === optIdx ? { ...opt, [field]: val } : opt
        );
        return { ...step, options: newOptions };
      })
    );
  };

  const activeStep = steps[selectedStepIndex];

  if (!authLoaded || loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-slate-900 dark:text-white" />
        <p className="mt-4 text-[13px] font-medium text-slate-500 dark:text-slate-400">
          Loading configurations...
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300">
        Login with an admin account to configure settings.
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-400">
        Admin access required.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-1 text-[10px] font-medium uppercase tracking-widest text-slate-400 font-mono">
            AI Services
          </p>
          <h1 className="text-[22px] font-medium text-slate-950 dark:text-white">
            Quiz AI Configurator
          </h1>
        </div>
        <div className="flex gap-2">
          <button
            onClick={loadSettings}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Reload
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-950 px-4 text-[13px] font-medium text-white transition hover:bg-slate-800 disabled:opacity-60 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "Saving..." : "Save Config"}
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700 dark:border-red-400/30 dark:bg-red-400/10 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Main Settings Grid */}
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        
        {/* Left: Configuration Panel */}
        <div className="space-y-6">
          
          {/* Card 1: AI Toggle (Gemini) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-[15px] font-medium text-slate-950 dark:text-white flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-purple-500" />
                  AI-Powered Style Analysis
                </h2>
                <p className="mt-1 text-[13px] text-slate-500 dark:text-slate-400 max-w-lg">
                  Use Gemini AI to dynamically build a personalized customer profile (e.g. style summary, search keywords, category recommendations) from their quiz answers.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUseGemini(!useGemini)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  useGemini ? "bg-slate-950 dark:bg-white" : "bg-slate-200 dark:bg-slate-800"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out dark:bg-slate-900 ${
                    useGemini ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            {/* API Key Status Indicator */}
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50/50 p-3 dark:border-slate-800/60 dark:bg-slate-900/40">
              {hasGeminiKey ? (
                <div className="flex items-center gap-1.5 text-[12px] text-emerald-600 dark:text-emerald-400 font-medium">
                  <CheckCircle className="h-4 w-4" />
                  Gemini API Key is Active
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-[12px] text-amber-600 dark:text-amber-500 font-medium">
                  <AlertTriangle className="h-4 w-4" />
                  Gemini API Key is missing from environment variables (.env). AI will fall back to local rule-based logic.
                </div>
              )}
            </div>
          </div>

          {/* Card 2: Interactive Step Options Editor */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950">
            <h2 className="text-[15px] font-medium text-slate-950 dark:text-white flex items-center gap-1.5 mb-4">
              <Settings className="h-4 w-4 text-blue-500" />
              Customize Quiz Steps
            </h2>

            {/* Steps tabs navigation */}
            <div className="mb-6 flex overflow-x-auto border-b border-slate-100 dark:border-slate-800 pb-px gap-1">
              {steps.map((step, idx) => (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => setSelectedStepIndex(idx)}
                  className={`border-b-2 px-3 py-2 text-[13px] font-medium transition whitespace-nowrap ${
                    selectedStepIndex === idx
                      ? "border-slate-900 text-slate-950 dark:border-white dark:text-white"
                      : "border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                  }`}
                >
                  {idx + 1}. {step.id.charAt(0).toUpperCase() + step.id.slice(1)}
                </button>
              ))}
            </div>

            {activeStep && (
              <div className="space-y-5">
                {/* Step Title Input */}
                <div>
                  <label className="mb-1.5 block text-[12px] font-medium text-slate-600 dark:text-slate-400">
                    Question/Title
                  </label>
                  <input
                    type="text"
                    value={activeStep.title}
                    onChange={(e) => handleStepTitleChange(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-[13px] text-slate-950 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-slate-500 dark:focus:ring-slate-800"
                  />
                </div>

                {/* Step Options Sub-list */}
                <div>
                  <h3 className="mb-3 text-[12px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 font-mono">
                    Option Choices ({activeStep.options.length})
                  </h3>
                  <div className="space-y-4">
                    {activeStep.options.map((opt, optIdx) => (
                      <div
                        key={opt.value}
                        className="rounded-xl border border-slate-100 bg-slate-50/30 p-4 dark:border-slate-800 dark:bg-slate-900/20"
                      >
                        <div className="mb-2 flex items-center justify-between">
                          <span className="text-[12px] font-medium text-slate-400">
                            Option {optIdx + 1} (Value: <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px] font-mono text-slate-600 dark:bg-slate-800 dark:text-slate-400">{opt.value}</code>)
                          </span>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-[11px] font-medium text-slate-500">
                              Display Label
                            </label>
                            <input
                              type="text"
                              value={opt.label}
                              onChange={(e) => handleOptionChange(optIdx, "label", e.target.value)}
                              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[12px] text-slate-950 outline-none transition focus:border-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-medium text-slate-500">
                              Hint/Description
                            </label>
                            <input
                              type="text"
                              value={opt.hint}
                              onChange={(e) => handleOptionChange(optIdx, "hint", e.target.value)}
                              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[12px] text-slate-950 outline-none transition focus:border-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Live Card Preview Panel */}
        <div className="space-y-6">
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950">
            <h2 className="text-[14px] font-medium text-slate-950 dark:text-white flex items-center gap-1.5 mb-4">
              <Info className="h-4 w-4 text-purple-400" />
              Live Quiz Preview
            </h2>

            {activeStep ? (
              <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-900/30">
                <span className="mb-1 inline-block rounded-full border border-slate-200 px-2 py-0.5 text-[9px] font-medium uppercase tracking-widest text-slate-400 dark:border-slate-700 font-mono">
                  Step {selectedStepIndex + 1} preview
                </span>
                
                <h3 className="mt-2 text-[15px] font-medium text-slate-950 dark:text-white">
                  {activeStep.title}
                </h3>

                <div className="mt-4 space-y-2">
                  {activeStep.options.map((option) => (
                    <div
                      key={option.value}
                      className="rounded-lg border border-slate-200 bg-white p-3 text-left transition hover:border-slate-400 dark:border-slate-700 dark:bg-slate-900"
                    >
                      <p className="text-[12px] font-medium text-slate-800 dark:text-slate-200">{option.label}</p>
                      <p className="text-[11px] text-slate-400">{option.hint}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex items-center justify-between text-[11px] text-slate-400">
                  <span>Progress: {((selectedStepIndex + 1) / steps.length * 100).toFixed(0)}%</span>
                  <span className="flex items-center gap-1 font-medium">
                    Preview only <ChevronRight className="h-3 w-3" />
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-center text-slate-400 py-10 text-[13px]">
                No steps configured yet.
              </div>
            )}
          </div>
        </div>

      </div>

      {toast && <Toast message={toast} onClose={() => setToast("")} />}
    </div>
  );
}
