"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Heart,
  ShoppingBag,
  Star,
  Sparkles,
  ArrowRight,
  Check,
  Loader2,
} from "lucide-react";

import { api, money, type Product, type StyleProfile } from "@/lib/api";
import { computeMatchScore, getStyleProfile } from "@/lib/style";
import { addWishlistItem, removeWishlistItem, readWishlist } from "@/lib/wishlist";

export default function AiRecommendations() {
  const [products, setProducts] = useState<Product[]>([]);
  const [profile, setProfile] = useState<StyleProfile | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [loading, setLoading] = useState(true);

  // States for interactive behaviors
  const [wishlistIds, setWishlistIds] = useState<Set<number>>(new Set());
  const [addingToCartId, setAddingToCartId] = useState<number | null>(null);
  const [addedToCartId, setAddedToCartId] = useState<number | null>(null);

  // Sync wishlist items in real-time
  useEffect(() => {
    const loadWishlist = () => {
      const list = readWishlist();
      setWishlistIds(new Set(list.map((p) => p.id)));
    };
    loadWishlist();
    window.addEventListener("wishlist-changed", loadWishlist);
    return () => {
      window.removeEventListener("wishlist-changed", loadWishlist);
    };
  }, []);

  useEffect(() => {
    const syncProfile = () => {
      setProfile(getStyleProfile());
      setProfileLoaded(true);
    };
    const timer = window.setTimeout(syncProfile, 0);
    window.addEventListener("style-profile-changed", syncProfile);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("style-profile-changed", syncProfile);
    };
  }, []);

  useEffect(() => {
    if (!profileLoaded) {
      return;
    }

    const request = profile
      ? api.post<Product[]>("/api/ai/recommendations", {
          profile,
          limit: 4,
          strict: true,
        })
      : api.get<Product[]>("/api/ai/recommendations?limit=4");

    request
      .then(setProducts)
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [profile, profileLoaded]);

  const handleToggleWishlist = (product: Product, event?: React.MouseEvent) => {
    event?.preventDefault();
    event?.stopPropagation();
    if (wishlistIds.has(product.id)) {
      removeWishlistItem(product.id);
      setWishlistIds((prev) => {
        const next = new Set(prev);
        next.delete(product.id);
        return next;
      });
    } else {
      addWishlistItem(product);
      setWishlistIds((prev) => {
        const next = new Set(prev);
        next.add(product.id);
        return next;
      });
    }
  };

  const handleAddToCart = async (product: Product, event?: React.MouseEvent) => {
    event?.preventDefault();
    event?.stopPropagation();
    if (addingToCartId !== null) return;

    setAddingToCartId(product.id);
    try {
      await api.post("/cart", { product_id: product.id, quantity: 1 });
      setAddedToCartId(product.id);
      window.dispatchEvent(new Event("cart-changed"));
      setTimeout(() => {
        setAddedToCartId(null);
      }, 2000);
    } catch {
      alert("Please log in to add items to your cart.");
    } finally {
      setAddingToCartId(null);
    }
  };

  const getMatchScore = (product: Product) => `${computeMatchScore(product, profile)}%`;

  return (
    <section className="mx-auto max-w-6xl px-6 py-12">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-8">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-900 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800 mb-3 uppercase tracking-wider">
            <Sparkles className="h-3 w-3 text-slate-955 dark:text-slate-200 animate-pulse" />
            Neural Curation
          </span>
          <h2 className="text-[22px] font-medium text-slate-955 dark:text-white leading-tight">
            Recommended for You
          </h2>
          <p className="text-[13px] text-slate-500 mt-1">
            {profile
              ? `Curated based on your ${profile.style_name} profile`
              : "Take our style quiz to unlock personalized AI suggestions"}
          </p>
        </div>
        <Link
          href="/style-quiz"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-800 px-4 py-2 text-[12px] font-medium text-slate-700 dark:text-slate-350 hover:bg-slate-955 hover:text-white dark:hover:bg-white dark:hover:text-slate-955 transition shadow-sm cursor-pointer"
          style={{ textDecoration: "none" }}
        >
          {profile ? "Retake Quiz" : "Start Quiz"} <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Style Profile Dashboard widget */}
      {profile && (
        <div className="backdrop-blur-md bg-white/60 dark:bg-slate-900/40 border border-slate-200/50 dark:border-slate-800/60 rounded-2xl p-5 mb-8 shadow-sm">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 dark:border-slate-850 pb-3 mb-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-slate-955 text-gray dark:bg-gray dark:text-slate-955">
                {profile.style_name}
              </span>
              {profile.ai_powered && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  Vector Match
                </span>
              )}
            </div>
            <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
              Profile Summary
            </span>
          </div>
          <p className="text-xs text-slate-650 dark:text-slate-350 leading-relaxed font-normal mb-3.5">
            {profile.summary}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {profile.keywords.slice(0, 7).map((keyword) => (
              <span
                key={keyword}
                className="text-[10px] px-2.5 py-1 rounded-full bg-slate-55 dark:bg-slate-900 text-slate-600 dark:text-slate-450 border border-slate-200/60 dark:border-slate-800/80 font-medium"
              >
                #{keyword}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* CTA Teaser (If no profile exists) */}
      {!profile && !loading && (
        <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-925 to-slate-955 text-white rounded-2xl p-8 mb-8 shadow-md border border-slate-850">
          <div className="absolute top-0 right-0 -mt-12 -mr-12 h-44 w-44 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 -mb-12 -ml-12 h-44 w-44 rounded-full bg-slate-500/10 blur-3xl pointer-events-none" />

          <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-6 z-10">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 uppercase tracking-widest">
                <Sparkles className="h-3.5 w-3.5 animate-pulse" />
                Highly Personalized Picks
              </span>
              <h3 className="text-lg font-bold text-white leading-tight">
                Unlock Your Personal AI Style Profile
              </h3>
              <p className="text-[12px] text-slate-400 max-w-xl leading-relaxed">
                Take our 1-minute visual quiz. Our machine learning engine analyzes your budget, occasion preferences, and design taste to build a custom style profile and curate recommendations tailored just for you.
              </p>
            </div>
            <Link
              href="/style-quiz"
              className="inline-flex items-center gap-2 rounded-xl bg-white text-slate-955 px-5 py-3 text-[13px] font-bold hover:bg-slate-100 transition shadow-lg shrink-0 cursor-pointer"
              style={{ textDecoration: "none" }}
            >
              Start Style Quiz <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}

      {/* Recommendations Products Grid */}
      {loading ? (
        <div className="text-center py-16">
          <Loader2 className="h-8 w-8 text-slate-955 dark:text-white animate-spin mx-auto" />
          <p className="text-slate-400 text-xs mt-3">Loading AI recommendations...</p>
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-8 text-center text-slate-400 text-xs bg-slate-50/50 dark:bg-slate-900/10">
          No recommendations available yet. Try searching for products first.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((item) => {
            const isFavorite = wishlistIds.has(item.id);
            const isAdding = addingToCartId === item.id;
            const isAdded = addedToCartId === item.id;

            return (
              <div
                key={item.id}
                className="group relative flex flex-col rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-955 p-3.5 shadow-sm hover:shadow-md hover:border-slate-350 dark:hover:border-slate-700 transition-all duration-300"
              >
                {/* Product Image and badges */}
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-50 dark:bg-slate-900 rounded-xl mb-4 flex items-center justify-center">
                  <Link href={`/products/${item.id}`} className="absolute inset-0 z-0 flex items-center justify-center">
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-contain p-3 transition-transform duration-500 group-hover:scale-105"
                    />
                  </Link>

                  {/* AI Match Score Badge */}
                  <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-slate-955/80 text-white dark:bg-white/90 dark:text-slate-955 px-2.5 py-0.5 text-[9px] font-bold backdrop-blur-sm shadow-sm z-10 uppercase tracking-wider">
                    <Sparkles className="h-2.5 w-2.5 text-emerald-400 dark:text-emerald-600 animate-pulse" />
                    {getMatchScore(item)} Match
                  </span>

                  {/* Floating Wishlist Button */}
                  <button
                    type="button"
                    onClick={(e) => handleToggleWishlist(item, e)}
                    className="absolute top-2.5 right-2.5 h-7.5 w-7.5 rounded-full bg-white/95 dark:bg-slate-900/95 shadow-md border border-slate-100 dark:border-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500 hover:text-red-500 dark:hover:text-red-500 hover:scale-110 active:scale-95 transition cursor-pointer z-10"
                    aria-label={isFavorite ? "Remove from wishlist" : "Add to wishlist"}
                  >
                    <Heart
                      className={`h-4 w-4 transition-colors ${
                        isFavorite ? "text-red-500 fill-red-500" : ""
                      }`}
                    />
                  </button>
                </div>

                {/* Details */}
                <div className="flex-1 flex flex-col">
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">
                    {item.category}
                  </span>

                  <Link
                    href={`/products/${item.id}`}
                    className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1 hover:text-slate-600 dark:hover:text-slate-300 mt-0.5 transition"
                    style={{ textDecoration: "none" }}
                    title={item.name}
                  >
                    {item.name}
                  </Link>

                  {/* Stars Representation */}
                  <div className="flex items-center gap-1.5 mt-1.5">
                    <div className="flex items-center text-amber-500">
                      {[...Array(5)].map((_, i) => {
                        const starValue = i + 1;
                        const fill = starValue <= Math.round(item.rating);
                        return (
                          <Star
                            key={i}
                            className={`h-3 w-3 ${
                              fill
                                ? "fill-amber-500 text-amber-500"
                                : "text-slate-200 dark:text-slate-850"
                            }`}
                          />
                        );
                      })}
                    </div>
                    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                      {item.rating.toFixed(1)}
                    </span>
                  </div>
                </div>

                {/* Price and Actions footer */}
                <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-850 flex items-center justify-between">
                  <span className="text-[15px] font-bold text-slate-955 dark:text-white leading-none">
                    {money(item.price)}
                  </span>

                  <div className="flex gap-1.5">
                    {/* Add to Cart button */}
                    <button
                      type="button"
                      onClick={(e) => handleAddToCart(item, e)}
                      disabled={isAdding || item.stock <= 0}
                      className={`rounded-xl p-2 transition flex items-center justify-center h-8.5 w-8.5 cursor-pointer ${
                        isAdded
                          ? "bg-emerald-500 text-white"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-350 hover:bg-slate-955 hover:text-white dark:hover:bg-white dark:hover:text-slate-955"
                      }`}
                      title="Add to cart"
                    >
                      {isAdding ? (
                        <Loader2 className="h-4.5 w-4.5 animate-spin" />
                      ) : isAdded ? (
                        <Check className="h-4.5 w-4.5 stroke-[3px]" />
                      ) : (
                        <ShoppingBag className="h-4.5 w-4.5" />
                      )}
                    </button>

                    <Link
                      href={`/products/${item.id}`}
                      className="rounded-xl bg-slate-955 dark:bg-white text-white dark:text-slate-955 px-3 py-1.5 text-xs font-bold transition hover:bg-slate-850 dark:hover:bg-slate-100 flex items-center gap-1 cursor-pointer"
                      style={{ textDecoration: "none" }}
                    >
                      Details <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
