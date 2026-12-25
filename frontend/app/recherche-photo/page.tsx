"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, Camera } from "lucide-react";

import { apiFetch, money, type Product } from "@/lib/api";

import { preparePhoto } from "@/lib/prepare-photo";

type VisualSearchResults = {
  matches: Product[];
  alternative: Product | null;
};

export default function PhotoSearchPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [section, setSection] = useState("");
  const [budget, setBudget] = useState("");
  const [results, setResults] = useState<VisualSearchResults | null>(null);
  const displayedProducts = results?.alternative ? [results.alternative] : results?.matches ?? [];
  const [error, setError] = useState("");
  const [preparing, setPreparing] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    return () => { if (preview) URL.revokeObjectURL(preview); };
  }, [preview]);

  async function selectPhoto(photo: File | undefined) {
    setFile(null);
    setPreview("");
    setResults(null);
    setError("");
    if (!photo) return;
    setPreparing(true);
    try {
      const prepared = await preparePhoto(photo);
      setFile(prepared);
      setPreview(URL.createObjectURL(prepared));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de préparer cette photo.");
    } finally {
      setPreparing(false);
    }
  }

  async function search(maxPrice: string) {
    if (!file || !section || loading || preparing) return;
    setLoading(true);
    setError("");
    setResults(null);
    const body = new FormData();
    body.set("photo", file);
    body.set("section", section);
    if (maxPrice.trim()) body.set("max_price", maxPrice);

    try {
      setResults(await apiFetch<VisualSearchResults>("/api/ai/visual-search?include_alternative=true", {
        method: "POST",
        body,
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "La recherche a échoué.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <Link href="/products" className="inline-flex items-center gap-2 text-sm text-slate-600 hover:underline dark:text-slate-300">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Retour aux produits
      </Link>

      <h1 className="mt-6 text-3xl font-semibold tracking-tight">Trouver un look par photo</h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
        Importez une photo et choisissez le type de pièce à rechercher.
      </p>

      <form onSubmit={(event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        void search(budget);
      }} className="mt-6 max-w-xl rounded-2xl border border-slate-200 p-5 dark:border-slate-800">
        <fieldset disabled={loading || preparing} className="space-y-4">
          <div>
            <label htmlFor="look-photo" className="block text-sm font-medium">Photo d’inspiration</label>
            <input
              id="look-photo"
              type="file"
              accept="image/*,.jpg,.jpeg,.png,.webp,.avif"
              aria-describedby="photo-formats"
              className="mt-2 block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-slate-900"
              onChange={(event) => {
                const photo = event.target.files?.[0];
                if (photo) void selectPhoto(photo);
                event.target.value = "";
              }}
            />
            <p id="photo-formats" role="status" className="mt-1 text-xs text-slate-500">
              {preparing ? "Préparation de la photo…" : "La photo est redimensionnée dans votre navigateur avant l’envoi."}
            </p>
          </div>

          {preview && (
            <div className="relative h-40 overflow-hidden rounded-xl bg-slate-50 dark:bg-slate-900">
              <Image src={preview} alt="Aperçu de votre photo" fill unoptimized className="object-contain" />
            </div>
          )}

          <div>
            <label htmlFor="look-section" className="block text-sm font-medium">Type de pièce</label>
            <select
              id="look-section"
              value={section}
              onChange={(event) => {
                setSection(event.target.value);
                setResults(null);
              }}
              required
              className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="" disabled>Choisissez un type de pièce</option>
              <option value="pantalons">Pantalon</option>
              <option value="hoodies">Sweat ou hoodie</option>
              <option value="vestes">Veste ou manteau</option>
              <option value="accessoires">Accessoire</option>
            </select>
          </div>

          <div>
            <label htmlFor="look-budget" className="block text-sm font-medium">Prix maximum par article ($)</label>
            <input
              id="look-budget"
              type="number"
              inputMode="decimal"
              min="0"
              max="1000000"
              step="0.01"
              placeholder="Sans limite"
              value={budget}
              onChange={(event) => {
                setBudget(event.target.value);
                setResults(null);
              }}
              className="mt-2 w-full rounded-lg border border-slate-200 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
            />
          </div>

          <button
            type="submit"
            disabled={!file || !section || loading || preparing}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-slate-950"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            {loading ? "Recherche en cours…" : "Rechercher des pièces similaires"}
          </button>
        </fieldset>
        {error && <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-300">{error}</p>}
      </form>

      <section aria-live="polite" aria-busy={loading} className="mt-8">
        {results && displayedProducts.length === 0 && (
          <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
            <p>
              {budget.trim()
                ? "Aucun résultat avec ce prix maximum."
                : "Aucune pièce assez proche de cette photo dans le rayon sélectionné."}
            </p>
            {budget.trim() && (
              <button type="button" className="font-medium underline" onClick={() => {
                setBudget("");
                void search("");
              }}>
                Relancer sans prix maximum
              </button>
            )}
          </div>
        )}
        {displayedProducts.length > 0 && (
          <>
            <h2 className="mb-4 text-xl font-semibold">
              {results?.alternative ? "Alternative la plus proche" : "Articles similaires"}
            </h2>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
              {displayedProducts.map((product) => (
                <Link
                  key={product.id}
                  href={`/products/${product.id}`}
                  className="overflow-hidden rounded-xl border border-slate-200 hover:border-slate-400 dark:border-slate-800"
                >
                  <div className="relative aspect-[4/5] bg-slate-50 dark:bg-slate-900">
                    <Image
                      src={product.image}
                      alt=""
                      fill
                      sizes="(max-width: 767px) 50vw, (max-width: 1023px) 33vw, 25vw"
                      className="object-contain p-3"
                    />
                  </div>
                  <div className="p-3 text-sm">
                    <p className="font-medium">{product.name}</p>
                    <p className="mt-1 text-slate-600 dark:text-slate-400">{money(product.price)}</p>
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}
      </section>
    </main>
  );
}
