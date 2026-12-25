"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  Heart,
  LayoutGrid,
  List,
  ShoppingCart,
  Trash2,
  Share2,
  Star,
  Plus,
  ArrowRight,
  Sparkles,
  ChevronRight
} from "lucide-react";

import Toast from "@/components/Toast";
import { apiFetch, money, type Product } from "@/lib/api";
import {
  clearWishlist,
  readWishlist,
  removeWishlistItem,
  addWishlistItem
} from "@/lib/wishlist";

function WishlistContent() {
  const searchParams = useSearchParams();
  const shareParam = searchParams.get("share");

  const [wishlist, setWishlist] = useState<Product[]>([]);
  const [sharedItems, setSharedItems] = useState<Product[]>([]);
  const [loadingShared, setLoadingShared] = useState(false);
  
  const [recommendations, setRecommendations] = useState<Product[]>([]);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  
  const [addingToCartId, setAddingToCartId] = useState<number | null>(null);
  const [addingAll, setAddingAll] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState<"success" | "error">("success");

  // Load wishlist
  const loadWishlist = () => {
    setWishlist(readWishlist());
  };

  useEffect(() => {
    const timer = window.setTimeout(loadWishlist, 0);
    window.addEventListener("wishlist-changed", loadWishlist);
    window.addEventListener("auth-changed", loadWishlist);
    
    // Load recommendations (Bestsellers) for empty state
    apiFetch<Product[]>("/products")
      .then((data) => {
        const featured = data.filter((p) => p.featured).slice(0, 4);
        setRecommendations(featured.length > 0 ? featured : data.slice(0, 4));
      })
      .catch(() => {});

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("wishlist-changed", loadWishlist);
      window.removeEventListener("auth-changed", loadWishlist);
    };
  }, []);

  // Load shared items if share param is active
  useEffect(() => {
    if (!shareParam) {
      setSharedItems([]);
      return;
    }

    const fetchSharedItems = async () => {
      setLoadingShared(true);
      const ids = shareParam.split(",").map(Number).filter((id) => !isNaN(id));
      try {
        const fetchPromises = ids.map((id) =>
          apiFetch<Product>(`/products/${id}`)
        );
        const results = await Promise.allSettled(fetchPromises);
        const products = results
          .filter((res): res is PromiseFulfilledResult<Product> => res.status === "fulfilled")
          .map((res) => res.value);
        setSharedItems(products);
      } catch {
        setToastType("error");
        setToastMessage("Impossible de charger les produits partagés.");
      } finally {
        setLoadingShared(false);
      }
    };

    fetchSharedItems();
  }, [shareParam]);

  const removeItem = (productId: number) => {
    setWishlist(removeWishlistItem(productId));
    setToastType("success");
    setToastMessage("Article supprimé de votre liste.");
  };

  const clearAll = () => {
    if (!window.confirm("Voulez-vous vider toute votre liste d'envies ?")) return;
    setWishlist([]);
    clearWishlist();
    setToastType("success");
    setToastMessage("Votre liste d'envies a été vidée.");
  };

  const handleAddToCart = async (product: Product) => {
    setAddingToCartId(product.id);
    try {
      await apiFetch("/cart", {
        method: "POST",
        body: JSON.stringify({ product_id: product.id, quantity: 1 }),
      });
      setToastType("success");
      setToastMessage(`"${product.name}" ajouté au panier !`);
      window.dispatchEvent(new Event("cart-changed"));
    } catch {
      setToastType("error");
      setToastMessage("Veuillez vous connecter pour ajouter des articles au panier.");
    } finally {
      setAddingToCartId(null);
    }
  };

  const handleAddAllToCart = async (itemsList: Product[]) => {
    const inStockItems = itemsList.filter((item) => item.stock > 0);
    if (inStockItems.length === 0) {
      setToastType("error");
      setToastMessage("Aucun article disponible en stock.");
      return;
    }

    setAddingAll(true);
    try {
      await Promise.all(
        inStockItems.map((item) =>
          apiFetch("/cart", {
            method: "POST",
            body: JSON.stringify({ product_id: item.id, quantity: 1 }),
          })
        )
      );
      setToastType("success");
      setToastMessage(`${inStockItems.length} articles ajoutés au panier !`);
      window.dispatchEvent(new Event("cart-changed"));
    } catch {
      setToastType("error");
      setToastMessage("Veuillez vous connecter pour ajouter des articles au panier.");
    } finally {
      setAddingAll(false);
    }
  };

  const handleShareWishlist = () => {
    if (wishlist.length === 0) return;
    const ids = wishlist.map((p) => p.id).join(",");
    const shareUrl = `${window.location.origin}/wishlist?share=${ids}`;
    
    navigator.clipboard.writeText(shareUrl)
      .then(() => {
        setToastType("success");
        setToastMessage("Lien de partage copié dans le presse-papiers !");
      })
      .catch(() => {
        setToastType("error");
        setToastMessage("Échec de la copie du lien.");
      });
  };

  const handleImportShared = () => {
    if (sharedItems.length === 0) return;
    let importedCount = 0;
    sharedItems.forEach((item) => {
      if (addWishlistItem(item)) {
        importedCount++;
      }
    });
    
    setToastType("success");
    setToastMessage(`${importedCount} articles importés dans votre liste d'envies !`);
  };

  const renderStockBadge = (stock: number) => {
    if (stock === 0) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-medium text-red-700 dark:bg-red-950/30 dark:text-red-400">
          Rupture de stock
        </span>
      );
    }
    if (stock <= 5) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700 dark:bg-amber-950/30 dark:text-amber-400">
          Plus que {stock} restants
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400">
        En stock
      </span>
    );
  };

  const activeItems = shareParam ? sharedItems : wishlist;
  const isSharedView = !!shareParam;

  if (isSharedView && loadingShared) {
    return (
      <div className="container py-24 text-center">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-900 border-t-transparent dark:border-white"></div>
        <p className="mt-4 text-sm text-slate-500">Chargement de la liste d&apos;envies partagée...</p>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50/30 dark:bg-slate-950/20 py-12">
      <div className="mx-auto max-w-6xl px-6">
        
        {/* Banner for Shared View */}
        {isSharedView && (
          <div className="mb-8 rounded-2xl bg-slate-950 p-6 text-white dark:bg-slate-900 border border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <span className="mb-2 inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-white">
                <Sparkles className="h-3 w-3" /> Liste Partagée
              </span>
              <h2 className="text-xl font-semibold">Une sélection a été partagée avec vous</h2>
              <p className="text-xs text-white/60 mt-1">Vous pouvez ajouter ces articles à votre propre liste d&apos;envies ou les commander directement.</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleImportShared}
                className="rounded-lg bg-white px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-slate-100 transition flex items-center gap-1.5"
              >
                <Plus className="h-4 w-4" /> Ajouter à ma liste
              </button>
              <button
                onClick={() => handleAddAllToCart(sharedItems)}
                disabled={addingAll}
                className="rounded-lg bg-white/10 border border-white/20 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/20 transition flex items-center gap-1.5 disabled:opacity-50"
              >
                <ShoppingCart className="h-4 w-4" /> Tout acheter
              </button>
            </div>
          </div>
        )}

        {/* Page Header */}
        <div className="mb-10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-slate-955 dark:text-white">
              {isSharedView ? "Liste d'Envies Partagée" : "Ma Liste d'Envies"}
            </h1>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
              {activeItems.length} article{activeItems.length > 1 ? "s" : ""} enregistré{activeItems.length > 1 ? "s" : ""}
            </p>
          </div>

          {activeItems.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
              {/* Layout Switcher */}
              <div className="flex items-center rounded-lg border border-slate-200/60 dark:border-slate-800 bg-white dark:bg-slate-950 p-1">
                <button
                  onClick={() => setViewMode("grid")}
                  className={`rounded-md p-1.5 transition ${
                    viewMode === "grid"
                      ? "bg-slate-100 dark:bg-slate-800 text-slate-950 dark:text-white"
                      : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-350"
                  }`}
                  aria-label="Vue Grille"
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setViewMode("list")}
                  className={`rounded-md p-1.5 transition ${
                    viewMode === "list"
                      ? "bg-slate-100 dark:bg-slate-800 text-slate-950 dark:text-white"
                      : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-350"
                  }`}
                  aria-label="Vue Liste"
                >
                  <List className="h-4 w-4" />
                </button>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2">
                {!isSharedView && (
                  <button
                    onClick={handleShareWishlist}
                    className="rounded-lg border border-slate-200/60 dark:border-slate-800 bg-white dark:bg-slate-950 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition flex items-center gap-1.5"
                    title="Partager cette liste"
                  >
                    <Share2 className="h-3.5 w-3.5" /> Partager
                  </button>
                )}
                <button
                  onClick={() => handleAddAllToCart(activeItems)}
                  disabled={addingAll}
                  className="rounded-lg bg-slate-955 dark:bg-white text-white dark:text-slate-955 px-3.5 py-2 text-xs font-semibold hover:bg-slate-850 dark:hover:bg-slate-100 transition flex items-center gap-1.5 disabled:opacity-50"
                >
                  <ShoppingCart className="h-3.5 w-3.5" /> Tout ajouter
                </button>
                {!isSharedView && (
                  <button
                    onClick={clearAll}
                    className="rounded-lg border border-red-200 dark:border-red-950/50 text-red-600 dark:text-red-400 px-3.5 py-2 text-xs font-semibold hover:bg-red-50 dark:hover:bg-red-950/30 transition flex items-center gap-1.5"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Vider
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Empty State */}
        {activeItems.length === 0 ? (
          <div className="space-y-12">
            <div className="rounded-2xl border border-slate-100 dark:border-slate-900 bg-white dark:bg-slate-950/40 p-12 text-center shadow-[0_4px_25px_-6px_rgba(0,0,0,0.03)] dark:shadow-none flex flex-col items-center">
              <div className="rounded-full bg-rose-50 dark:bg-rose-950/20 p-6 mb-5 animate-pulse">
                <Heart className="h-12 w-12 text-rose-500 fill-rose-500/20" />
              </div>
              <h3 className="text-lg font-semibold text-slate-950 dark:text-white">Votre liste d&apos;envies est vide</h3>
              <p className="text-xs text-slate-400 dark:text-slate-500 max-w-sm mt-1 mb-8">
                {isSharedView
                  ? "Aucun produit trouvé dans cette liste partagée ou le lien est invalide."
                  : "Parcourez nos collections exclusives et ajoutez vos coups de cœur pour les retrouver facilement plus tard."}
              </p>
              <Link
                href="/products"
                className="rounded-lg bg-slate-955 dark:bg-white text-white dark:text-slate-950 px-6 py-3 text-xs font-semibold transition hover:bg-slate-850 dark:hover:bg-slate-100 flex items-center gap-1"
              >
                Continuer mes achats <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {/* Recommendations Section */}
            {recommendations.length > 0 && (
              <div>
                <div className="mb-6 flex justify-between items-center">
                  <h3 className="text-base font-semibold text-slate-955 dark:text-white flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-amber-500 fill-amber-500/20" /> Sélection pour vous
                  </h3>
                  <Link href="/products" className="text-xs text-slate-400 hover:text-slate-955 dark:hover:text-white flex items-center transition">
                    Voir tout <ChevronRight className="h-3 w-3" />
                  </Link>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                  {recommendations.map((product) => (
                    <div
                      key={product.id}
                      className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-100 dark:border-slate-900 bg-white dark:bg-slate-950 p-4 transition-all duration-300 hover:shadow-[0_12px_25px_rgba(0,0,0,0.04)]"
                    >
                      <Link href={`/products/${product.id}`} className="relative aspect-[4/3] w-full overflow-hidden bg-slate-50 dark:bg-slate-900 rounded-xl mb-4 block">
                        <Image
                          src={product.image}
                          alt={product.name}
                          fill
                          sizes="(max-width: 640px) 50vw, 25vw"
                          className="object-contain p-4 transition-transform duration-500 group-hover:scale-105"
                        />
                      </Link>
                      <div className="flex-1 flex flex-col">
                        <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                          {product.category}
                        </span>
                        <Link
                          href={`/products/${product.id}`}
                          className="text-xs font-medium text-slate-955 dark:text-white line-clamp-1 hover:text-slate-600 dark:hover:text-slate-300 transition"
                        >
                          {product.name}
                        </Link>
                        <div className="mt-auto pt-3 flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-955 dark:text-white">
                            {money(product.price)}
                          </span>
                          <button
                            onClick={() => {
                              addWishlistItem(product);
                              setToastType("success");
                              setToastMessage(`"${product.name}" ajouté à votre liste d'envies !`);
                            }}
                            className="rounded-lg bg-slate-50 hover:bg-rose-50 hover:text-rose-500 dark:bg-slate-900 dark:hover:bg-rose-950/20 dark:hover:text-rose-400 p-2 transition"
                            title="Ajouter à la liste d'envies"
                          >
                            <Heart className="h-3.5 w-3.5 text-slate-450" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Products Grid or List View */
          <div className="space-y-6">
            {viewMode === "grid" ? (
              /* Grid Layout */
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {activeItems.map((product) => (
                  <div
                    key={product.id}
                    className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-[0_4px_25px_-6px_rgba(0,0,0,0.02)] transition-all duration-300 hover:-translate-y-1 hover:border-slate-200 hover:shadow-[0_12px_35px_-8px_rgba(0,0,0,0.05)] dark:border-slate-900 dark:bg-slate-950 dark:shadow-none dark:hover:border-slate-800"
                  >
                    {/* Action Overlay */}
                    <div className="absolute top-3 right-3 z-10 flex gap-1.5 opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <button
                        onClick={() => handleAddToCart(product)}
                        disabled={addingToCartId === product.id}
                        className="grid h-8 w-8 place-items-center rounded-full border border-slate-200/50 bg-white/90 backdrop-blur-md shadow-sm transition hover:scale-110 disabled:opacity-50 text-slate-700 dark:border-slate-800 dark:bg-slate-950/90 dark:text-white"
                        title="Ajouter au panier"
                      >
                        <ShoppingCart className="h-3.5 w-3.5" />
                      </button>
                      {!isSharedView && (
                        <button
                          onClick={() => removeItem(product.id)}
                          className="grid h-8 w-8 place-items-center rounded-full border border-red-100 bg-red-50/95 backdrop-blur-md shadow-sm transition hover:scale-110 text-red-500 dark:border-red-950/50 dark:bg-red-950/80 dark:text-red-400"
                          title="Supprimer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Image Container */}
                    <Link
                      href={`/products/${product.id}`}
                      className="relative aspect-[4/3] w-full overflow-hidden bg-slate-50/40 dark:bg-slate-900/30 border-b border-slate-100/60 dark:border-slate-900"
                    >
                      <Image
                        src={product.image}
                        alt={product.name}
                        fill
                        className="object-contain p-6 transition-transform duration-700 ease-out group-hover:scale-104"
                      />
                    </Link>

                    {/* Body Content */}
                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                          {product.category}
                        </span>
                        <span className="flex items-center gap-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400 stroke-amber-400" />
                          {product.rating.toFixed(1)}
                        </span>
                      </div>

                      <Link
                        href={`/products/${product.id}`}
                        className="mb-2 text-[14px] font-medium text-slate-950 hover:text-slate-600 dark:text-slate-100 dark:hover:text-white transition line-clamp-1"
                      >
                        {product.name}
                      </Link>

                      <div className="mb-4">
                        {renderStockBadge(product.stock)}
                      </div>

                      {/* Footer */}
                      <div className="mt-auto pt-4 border-t border-slate-100 dark:border-slate-900 flex items-center justify-between">
                        <span className="text-base font-semibold text-slate-955 dark:text-white">
                          {money(product.price)}
                        </span>
                        <Link
                          href={`/products/${product.id}`}
                          className="text-[11px] font-bold tracking-wider uppercase text-slate-955 dark:text-white hover:text-slate-600 dark:hover:text-slate-300 transition flex items-center gap-0.5"
                        >
                          Découvrir <ChevronRight className="h-3 w-3" />
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              /* List Layout */
              <div className="flex flex-col gap-4">
                {activeItems.map((product) => (
                  <div
                    key={product.id}
                    className="group relative flex flex-col sm:flex-row items-center gap-5 p-4 rounded-2xl border border-slate-100 bg-white shadow-[0_4px_20px_-6px_rgba(0,0,0,0.02)] transition-all duration-300 hover:border-slate-200 dark:border-slate-900 dark:bg-slate-950 dark:shadow-none"
                  >
                    {/* Image */}
                    <Link
                      href={`/products/${product.id}`}
                      className="relative h-24 w-24 sm:h-20 sm:w-20 shrink-0 overflow-hidden bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-100/80 dark:border-slate-900 block"
                    >
                      <Image
                        src={product.image}
                        alt={product.name}
                        fill
                        sizes="96px"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </Link>

                    {/* Middle Info */}
                    <div className="flex-1 min-w-0 text-center sm:text-left">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3 mb-1">
                        <Link
                          href={`/products/${product.id}`}
                          className="text-sm font-semibold text-slate-955 dark:text-white hover:text-slate-600 dark:hover:text-slate-350 transition line-clamp-1"
                        >
                          {product.name}
                        </Link>
                        <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider self-center sm:self-auto">
                          {product.category}
                        </span>
                      </div>
                      <div className="flex flex-wrap justify-center sm:justify-start items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-1">
                        <span className="flex items-center gap-0.5">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400 stroke-amber-400" />
                          {product.rating.toFixed(1)}
                        </span>
                        <span>•</span>
                        {renderStockBadge(product.stock)}
                      </div>
                    </div>

                    {/* Price and Actions */}
                    <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-4 w-full sm:w-auto border-t sm:border-t-0 pt-3 sm:pt-0 mt-2 sm:mt-0">
                      <div className="text-base font-semibold text-slate-955 dark:text-white">
                        {money(product.price)}
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleAddToCart(product)}
                          disabled={addingToCartId === product.id}
                          className="rounded-lg bg-slate-955 dark:bg-white text-white dark:text-slate-955 px-3.5 py-1.5 text-xs font-semibold hover:bg-slate-850 dark:hover:bg-slate-100 transition flex items-center gap-1 disabled:opacity-50"
                        >
                          <ShoppingCart className="h-3.5 w-3.5" /> Ajouter
                        </button>
                        {!isSharedView && (
                          <button
                            onClick={() => removeItem(product.id)}
                            className="rounded-lg p-2 border border-slate-200/50 dark:border-slate-800 text-slate-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/20 dark:hover:text-red-400 transition"
                            title="Supprimer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Back to wishlist link if in shared view */}
            {isSharedView && (
              <div className="mt-8 flex justify-center">
                <Link
                  href="/wishlist"
                  className="text-xs font-semibold text-slate-500 hover:text-slate-955 dark:hover:text-white flex items-center gap-1 transition"
                >
                  <ArrowRight className="h-3.5 w-3.5 rotate-180" /> Accéder à ma propre liste d&apos;envies
                </Link>
              </div>
            )}
          </div>
        )}
      </div>

      {toastMessage && (
        <Toast
          message={toastMessage}
          type={toastType}
          onClose={() => setToastMessage("")}
        />
      )}
    </main>
  );
}

export default function WishlistPage() {
  return (
    <Suspense fallback={
      <div className="container py-24 text-center text-slate-500">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-900 border-t-transparent dark:border-white"></div>
        <p className="mt-4 text-sm">Chargement de votre liste d&apos;envies...</p>
      </div>
    }>
      <WishlistContent />
    </Suspense>
  );
}

