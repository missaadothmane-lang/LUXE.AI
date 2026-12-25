import type { Product, StyleProfile, StyleQuizAnswers, StyleQuizStep } from "@/lib/api";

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

export function formatBudgetLabel(profile: StyleProfile): string {
  if (profile.min_price <= 0 && profile.max_price >= 1_000_000) {
    return "Any Budget";
  }
  if (profile.min_price <= 0) {
    return `Up to $${Math.round(profile.max_price)}`;
  }
  if (profile.max_price >= 1_000_000) {
    return `$${Math.round(profile.min_price)}+`;
  }
  return `$${Math.round(profile.min_price)} - $${Math.round(profile.max_price)}`;
}

export function computeMatchScore(product: Product, profile: StyleProfile | null): number {
  if (!profile) {
    const ratingScore = Math.round(78 + Math.min(5, Math.max(0, product.rating)) * 3.5 + (product.featured ? 3 : 0));
    return Math.min(98, Math.max(75, ratingScore));
  }

  let score = 48;
  const categories = profile.categories ?? [];
  if (categories.length === 0 || categories.some((c) => c.toLowerCase() === product.category.toLowerCase())) {
    score += 24;
  }

  const text = `${product.name} ${product.description} ${product.category} ${product.store_gender ?? ""} ${product.store_section ?? ""}`.toLowerCase();
  let keywordHits = 0;
  for (const kw of profile.keywords ?? []) {
    if (kw && text.includes(kw.toLowerCase())) {
      keywordHits += 1;
    }
  }
  score += Math.min(18, keywordHits * 4);

  if (product.price >= profile.min_price && product.price <= profile.max_price) {
    score += 8;
  }

  if (profile.gender === "homme" || profile.gender === "femme") {
    const pGender = (product.store_gender ?? "").toLowerCase();
    if (pGender === profile.gender) score += 6;
    else if (pGender === "mixte") score += 3;
    else if (pGender) score -= 12;
  }

  if (product.rating >= 4.7) score += 2;
  return Math.min(99, Math.max(55, Math.round(score)));
}

export const OUTFIT_CATEGORIES_STEP: StyleQuizStep = {
  id: "outfit_categories",
  title: "Quels éléments souhaitez-vous intégrer à votre tenue ? (Choisissez au moins deux)",
  options: [
    { value: "hoodies", label: "Haut", hint: "Sweat, hoodie ou haut décontracté" },
    { value: "vestes", label: "Veste", hint: "Une couche supplémentaire pour structurer la tenue" },
    { value: "pantalons", label: "Pantalon", hint: "La pièce qui équilibre votre silhouette" },
    { value: "accessoires", label: "Accessoires", hint: "La touche finale de votre look" },
  ],
};

export const FALLBACK_QUIZ_STEPS: StyleQuizStep[] = [
  {
    id: "aesthetic",
    title: "Quel style vous ressemble le plus ?",
    options: [
      { value: "classic", label: "Classique", hint: "Coupes intemporelles et belles matières" },
      { value: "sporty", label: "Sportif", hint: "Confort et vêtements techniques" },
      { value: "minimalist", label: "Minimaliste", hint: "Lignes épurées et élégance discrète" },
      { value: "streetwear", label: "Streetwear", hint: "Volumes amples et esprit urbain" },
      { value: "bold", label: "Audacieux", hint: "Pièces fortes et contrastes assumés" },
      { value: "creative", label: "Créatif", hint: "Design original et détails singuliers" },
    ],
  },
  {
    id: "interest",
    title: "Quelle catégorie vous intéresse le plus ?",
    options: [
      { value: "Fashion", label: "Mode", hint: "Vêtements et pièces signature" },
      { value: "Sports", label: "Sport", hint: "Performance et vêtements actifs" },
      { value: "Electronics", label: "Électronique", hint: "Montres, audio et accessoires" },
      { value: "Beauty", label: "Beauté", hint: "Parfums et soins" },
      { value: "Home", label: "Maison", hint: "Objets et essentiels du quotidien" },
      { value: "Books", label: "Livres", hint: "Architecture et design" },
      { value: "all", label: "Toutes les catégories", hint: "Explorer tout le catalogue" },
    ],
  },
  {
    id: "budget",
    title: "Quel est votre budget préféré ?",
    options: [
      { value: "accessible", label: "Accessible", hint: "Jusqu’à 150 $" },
      { value: "premium", label: "Premium", hint: "De 150 à 350 $" },
      { value: "luxury", label: "Luxe", hint: "À partir de 350 $" },
      { value: "budget:0:max", label: "Tous budgets", hint: "Toutes les gammes de prix" },
    ],
  },
  {
    id: "occasion",
    title: "Pour quelle occasion cherchez-vous une tenue ?",
    options: [
      { value: "everyday", label: "Quotidien", hint: "Essentiels faciles à porter" },
      { value: "work", label: "Travail", hint: "Une allure soignée et professionnelle" },
      { value: "sport", label: "Sport", hint: "Mouvement et entraînement" },
      { value: "evening", label: "Soirée", hint: "Sorties et occasions spéciales" },
      { value: "travel", label: "Voyage", hint: "Pièces pratiques et polyvalentes" },
    ],
  },
  {
    id: "gender",
    title: "Pour qui composez-vous cette tenue ?",
    options: [
      { value: "all", label: "Mixte", hint: "Afficher les pièces homme, femme et mixtes" },
      { value: "homme", label: "Homme", hint: "Privilégier les pièces homme et mixtes" },
      { value: "femme", label: "Femme", hint: "Privilégier les pièces femme et mixtes" },
    ],
  },
  OUTFIT_CATEGORIES_STEP,
];



export const QUIZ_STEPS = FALLBACK_QUIZ_STEPS;

export type QuizStepId = keyof StyleQuizAnswers;

export function isQuizComplete(
  answers: Partial<StyleQuizAnswers>,
  steps: StyleQuizStep[] = FALLBACK_QUIZ_STEPS,
): answers is StyleQuizAnswers {
  return steps.every((step) => Boolean(answers[step.id]));
}
