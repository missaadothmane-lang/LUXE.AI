import type { StyleProfile, StyleQuizAnswers, StyleQuizStep } from "@/lib/api";

const STYLE_PROFILE_KEY = "style-profile";

export function getStyleProfile(): StyleProfile | null {
  if (typeof window === "undefined") {
    return null;
  }
  const raw = localStorage.getItem(STYLE_PROFILE_KEY);
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw) as StyleProfile;
  } catch {
    localStorage.removeItem(STYLE_PROFILE_KEY);
    return null;
  }
}

export function saveStyleProfile(profile: StyleProfile): void {
  localStorage.setItem(STYLE_PROFILE_KEY, JSON.stringify(profile));
  window.dispatchEvent(new Event("style-profile-changed"));
}

export function clearStyleProfile(): void {
  localStorage.removeItem(STYLE_PROFILE_KEY);
  window.dispatchEvent(new Event("style-profile-changed"));
}

export const FALLBACK_QUIZ_STEPS: StyleQuizStep[] = [
  {
    id: "aesthetic",
    title: "Which aesthetic feels most like you?",
    options: [
      { value: "minimalist", label: "Minimalist", hint: "Clean lines, quiet luxury" },
      { value: "bold", label: "Bold", hint: "Statement pieces, rich contrasts" },
      { value: "classic", label: "Classic", hint: "Timeless tailoring and heritage" },
      { value: "creative", label: "Creative", hint: "Design-forward and expressive" },
    ],
  },
  {
    id: "interest",
    title: "What do you shop for most?",
    options: [
      { value: "tech", label: "Tech", hint: "Watches, audio, accessories" },
      { value: "fashion", label: "Fashion", hint: "Apparel and signature looks" },
      { value: "beauty", label: "Beauty", hint: "Fragrance and refinement" },
      { value: "home", label: "Home", hint: "Modern living essentials" },
      { value: "sports", label: "Sports", hint: "Performance and activewear" },
    ],
  },
  {
    id: "budget",
    title: "What is your preferred budget range?",
    options: [
      { value: "accessible", label: "Accessible", hint: "Under $300" },
      { value: "premium", label: "Premium", hint: "$200 - $800" },
      { value: "luxury", label: "Luxury", hint: "$500+" },
    ],
  },
  {
    id: "occasion",
    title: "When do you usually shop?",
    options: [
      { value: "everyday", label: "Everyday", hint: "Daily essentials" },
      { value: "work", label: "Work", hint: "Professional polish" },
      { value: "evening", label: "Evening", hint: "Occasions and nights out" },
      { value: "travel", label: "Travel", hint: "Portable, versatile pieces" },
    ],
  },
  {
    id: "priority",
    title: "What matters most when you buy?",
    options: [
      { value: "quality", label: "Quality", hint: "Materials and craftsmanship" },
      { value: "design", label: "Design", hint: "Visual identity and form" },
      { value: "innovation", label: "Innovation", hint: "Technology and novelty" },
      { value: "comfort", label: "Comfort", hint: "Wearability and ease" },
    ],
  },
] ;

export const QUIZ_STEPS = FALLBACK_QUIZ_STEPS;

export type QuizStepId = keyof StyleQuizAnswers;

export function isQuizComplete(
  answers: Partial<StyleQuizAnswers>,
  steps: StyleQuizStep[] = FALLBACK_QUIZ_STEPS,
): answers is StyleQuizAnswers {
  return steps.every((step) => Boolean(answers[step.id]));
}
