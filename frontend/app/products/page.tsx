"use client";

import ProductCutoutImage from "@/components/ProductCutoutImage";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { Camera, Search, Heart, Star } from "lucide-react";

import Toast from "@/components/Toast";
import Pagination from "@/components/Pagination";
import { api, money, type Category, type Product, type StyleProfile } from "@/lib/api";
import { isVisibleProductCategory } from "@/lib/categories";
import { clearStyleProfile, formatBudgetLabel, getStyleProfile } from "@/lib/style";
import { addWishlistItem, readWishlist } from "@/lib/wishlist";

export default function ProductsPage() {
  return (
    <Suspense fallback={<ProductsFallback />}>
      <ProductsContent />
    </Suspense>
  );
}

function ProductsFallback() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="h-72 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />
      ))}
    </div>
  );
}

function ProductsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [categoryList, setCategoryList] = useState<Category[]>([]);
  const [styleProfile, setStyleProfile] = useState<StyleProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState(() => searchParams.get("q") ?? "");
  const requestedCategory = searchParams.get("category") ?? "All";
  const catalogueCategory = isVisibleProductCategory(requestedCategory) ? requestedCategory : "All";
  const [activeCategory, setActiveCategory] = useState(catalogueCategory);
  const [toast, setToast] = useState("");
  const [wishlist, setWishlist] = useState<Set<number>>(new Set());
  const [isSemanticResult, setIsSemanticResult] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  const loadProducts = () => {
    setLoading(true);
    return api
      .get<Product[]>("/products")
      .then((res) => {
        setProducts(res);
        setIsSemanticResult(false);
      })
      .catch(() => {
        setProducts([]);
        setIsSemanticResult(false);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const refreshProfile = () => setStyleProfile(getStyleProfile());
    const refreshWishlist = () =>
      setWishlist(new Set(readWishlist().map((p) => p.id)));

    window.setTimeout(refreshProfile, 0);
    window.setTimeout(refreshWishlist, 0);
    window.addEventListener("style-profile-changed", refreshProfile);
    window.addEventListener("wishlist-changed", refreshWishlist);
    window.addEventListener("auth-changed", refreshWishlist);
    api.get<Category[]>("/api/categories").then(setCategoryList).catch(() => setCategoryList([]));

    return () => {
      window.removeEventListener("style-profile-changed", refreshProfile);
      window.removeEventListener("wishlist-changed", refreshWishlist);
      window.removeEventListener("auth-changed", refreshWishlist);
    };
  }, []);

  useEffect(() => {
    const queryParam = searchParams.get("q");
    const checkoutStatus = searchParams.get("checkout");
    window.setTimeout(() => setActiveCategory(catalogueCategory), 0);
    window.setTimeout(() => setQuery(queryParam ?? ""), 0);
    if (checkoutStatus === "success") {
      window.setTimeout(() => setToast("Order placed successfully! Continue shopping."), 0);
    }
  }, [searchParams, catalogueCategory]);

  useEffect(() => {
    const personalized = searchParams.get("style") === "personalized";
    const profile = styleProfile;

    if (!query.trim()) {
      if (personalized && profile) {
        const timer = window.setTimeout(() => {
          setLoading(true);
          api
            .post<Product[]>("/api/ai/recommendations", { profile, limit: 24, strict: true })
            .then((res) => {
              setProducts(res);
              setIsSemanticResult(true);
            })
            .catch(() => void loadProducts())
            .finally(() => setLoading(false));
        }, 0);
        return () => window.clearTimeout(timer);
      }
      const timer = window.setTimeout(() => void loadProducts(), 0);
      return () => window.clearTimeout(timer);
    }

    const timer = window.setTimeout(() => {
      setSearching(true);
      api
        .post<Product[]>("/api/ai/search", { q: query, profile })
        .then((res) => {
          setProducts(res);
          setIsSemanticResult(true);
        })
        .catch(() => void loadProducts())
        .finally(() => setSearching(false));
    }, 350);

    return () => window.clearTimeout(timer);
  }, [query, searchParams, styleProfile]);

  const categories = useMemo(() => {
    const names = categoryList.map((c) => c.name);
    const fromProducts = products
      .map((p) => p.category)
      .filter((name) => !names.includes(name));
    return ["All", ...names, ...Array.from(new Set(fromProducts))].filter(isVisibleProductCategory);
  }, [categoryList, products]);

  const visibleProducts = useMemo(() => {
    return products.filter((p) => {
      if (!isVisibleProductCategory(p.category)) return false;
      const matchesCategory = activeCategory === "All" || p.category === activeCategory;
      if (isSemanticResult) {
        return matchesCategory;
      }
      const matchesQuery = !query.trim() || `${p.name} ${p.category} ${p.store_gender ?? ""} ${p.store_section ?? ""}`
        .toLowerCase()
        .includes(query.toLowerCase());
      return matchesQuery && matchesCategory;
    });
  }, [products, query, activeCategory, isSemanticResult]);

  const [prevQuery, setPrevQuery] = useState(query);
  const [prevCategory, setPrevCategory] = useState(activeCategory);
  if (query !== prevQuery || activeCategory !== prevCategory) {
    setPrevQuery(query);
    setPrevCategory(activeCategory);
    setCurrentPage(1);
  }

  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return visibleProducts.slice(start, start + pageSize);
  }, [visibleProducts, currentPage]);

  const totalPages = Math.ceil(visibleProducts.length / pageSize);

  const addToWishlist = (product: Product) => {
    try {
      if (addWishlistItem(product)) {
        setWishlist((prev) => new Set(prev).add(product.id));
        setToast(`${product.name} added to wishlist`);
      } else {
        setToast("Already in wishlist");
      }
    } catch {
      setToast("Could not add to wishlist");
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-6 py-8">
      {/* Style profile banner */}
      {styleProfile && (
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950">
          <div className="max-w-2xl">
            <p className="mb-1 text-[10px] font-medium uppercase tracking-widest text-slate-400">
              AI Style Profile {searchParams.get("style") === "personalized" ? "· Filtered Picks" : ""}
            </p>
            <h2 className="text-[15px] font-medium text-slate-950 dark:text-white">
              {styleProfile.style_name}
            </h2>
            <p className="mt-1 text-[13px] text-slate-500">{styleProfile.summary}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {(styleProfile.styles ?? []).map((s) => (
                <span
                  key={s}
                  className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium capitalize text-slate-700 dark:bg-slate-900 dark:text-slate-300"
                >
                  {s}
                </span>
              ))}
              {styleProfile.categories.filter(isVisibleProductCategory).map((cat) => (
                <span
                  key={cat}
                  className="rounded-full border border-slate-200 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
                >
                  {cat}
                </span>
              ))}
              {styleProfile.gender && (
                <span className="rounded-full border border-slate-200 px-2.5 py-0.5 text-[11px] font-medium capitalize text-slate-600 dark:border-slate-700 dark:text-slate-300">
                  {styleProfile.gender}
                </span>
              )}
              <span className="rounded-full border border-slate-200 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300">
                {formatBudgetLabel(styleProfile)}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {searchParams.get("style") === "personalized" ? (
              <button
                type="button"
                onClick={() => {
                  clearStyleProfile();
                  router.push("/products");
                }}
                className="rounded-lg border border-slate-200 px-3 py-2 text-[12px] font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Show all products
              </button>
            ) : (
              <Link
                href="/products?style=personalized"
                style={{ textDecoration: "none" }}
                className="rounded-lg bg-slate-950 px-3 py-2 text-[12px] font-medium text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-950"
              >
                Apply my style
              </Link>
            )}
            <Link
              href="/style-quiz"
              style={{ textDecoration: "none" }}
              className="rounded-lg border border-slate-200 px-3 py-2 text-[12px] font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Retake quiz
            </Link>
          </div>
        </div>
      )}

      {/* Search bar */}
      <div className="mb-4 flex flex-wrap gap-2">
        <div className="flex h-11 min-w-60 flex-1 items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 dark:border-slate-800 dark:bg-slate-950">
          <Search className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            className="min-w-0 flex-1 bg-transparent text-[13px] text-slate-950 outline-none placeholder:text-slate-400 dark:text-white"
            placeholder="AI search by name, style, or mood..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {searching && (
            <span className="text-[12px] text-slate-400">Searching...</span>
          )}
        </div>
        <Link
          href="/recherche-photo"
          className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 px-4 text-[13px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <Camera aria-hidden="true" className="h-4 w-4" />
          Trouver un look par photo
        </Link>
      </div>

      {/* Category chips */}
      {!loading && (
        <div className="mb-6 flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`rounded-full border px-3 py-1.5 text-[12px] font-medium transition ${activeCategory === cat
                  ? "border-slate-950 bg-slate-950 text-white dark:border-white dark:bg-white dark:text-slate-950"
                  : "border-slate-200 bg-white text-slate-500 hover:border-slate-400 hover:text-slate-950 dark:border-slate-700 dark:bg-transparent dark:text-slate-400 dark:hover:border-slate-500 dark:hover:text-white"
                }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {/* Product grid */}
      {loading || searching ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-72 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />
          ))}
        </div>
      ) : visibleProducts.length === 0 ? (
        <p className="py-20 text-center text-[13px] text-slate-400">
          No products match your filter.
        </p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {paginatedProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                inWishlist={wishlist.has(product.id)}
                onAddToWishlist={addToWishlist}
              />
            ))}
          </div>
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </>
      )}

      {toast && <Toast message={toast} onClose={() => setToast("")} />}
    </div>
  );
}
interface ProductCardProps {
  product: Product;
  inWishlist: boolean;
  onAddToWishlist: (p: Product) => void;
}

function ProductCard({ product, inWishlist, onAddToWishlist }: ProductCardProps) {
  const handleWishlistClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onAddToWishlist(product);
  };

  return (
    <Link
      href={`/products/${product.id}`}
      style={{ textDecoration: "none" }}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-[0_4px_25px_-6px_rgba(0,0,0,0.04)] transition-all duration-500 hover:-translate-y-1.5 hover:border-slate-200 hover:shadow-[0_12px_35px_-8px_rgba(0,0,0,0.08)] dark:border-slate-900 dark:bg-slate-950 dark:shadow-none dark:hover:border-slate-700 dark:hover:shadow-[0_12px_30px_-6px_rgba(0,0,0,0.5)]"
    >
      {/* Wishlist Button Overlay */}
      <button
        type="button"
        onClick={handleWishlistClick}
        className={`absolute top-3 right-3 z-10 grid h-8 w-8 place-items-center rounded-full border border-slate-200/50 bg-white/70 backdrop-blur-md shadow-sm transition-all duration-300 hover:scale-110 active:scale-95 dark:border-slate-800/50 dark:bg-slate-950/70 ${inWishlist
            ? "text-rose-500 border-rose-100 bg-rose-50/80 dark:border-rose-950/50 dark:bg-rose-950/40"
            : "text-slate-400 hover:text-slate-950 hover:bg-white dark:text-slate-500 dark:hover:text-white dark:hover:bg-slate-900"
          }`}
        aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
      >
        <Heart className={`h-4 w-4 transition-transform duration-300 ${inWishlist ? "fill-current scale-110" : ""}`} />
      </button>

      {/* Image Container */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-50/40 dark:bg-slate-900/30">
        <ProductCutoutImage
          alt={product.name}
          className="object-contain p-6 transition-transform duration-700 ease-out group-hover:scale-106"
          fill
          sizes="(max-width: 768px) 100vw, 25vw"
          src={product.image}
        />
        {/* Subtle Luxury Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
      </div>

      {/* Body Content */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            {product.category}
            {product.store_gender
              ? ` · ${product.store_gender}`
              : ""}
          </span>
          <span className="flex items-center gap-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400 stroke-amber-400" />
            {product.rating.toFixed(1)}
          </span>
        </div>

        <h3 className="mb-2 break-words text-[14px] font-medium leading-snug text-slate-900 transition-colors duration-300 group-hover:text-slate-600 dark:text-slate-100 dark:group-hover:text-white">
          {product.name}
        </h3>

        {/* Stock status indicator */}
        <p className={`text-[10px] font-medium mb-3 ${product.stock <= 3
            ? "text-red-500 dark:text-red-400"
            : "text-slate-400 dark:text-slate-500"
          }`}>
          {product.stock === 0 ? "Out of stock" : product.stock <= 3 ? `Only ${product.stock} left` : `In stock (${product.stock})`}
        </p>

        {/* Footer with Price and Discover link */}
        <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-900 flex items-center justify-between">
          <span className="text-[16px] font-semibold text-slate-950 dark:text-white">
            {money(product.price)}
          </span>
          <span className="text-[11px] font-semibold tracking-wider uppercase text-slate-950 dark:text-white flex items-center gap-1 opacity-0 group-hover:opacity-100 translate-x-2 group-hover:translate-x-0 transition-all duration-300">
            Discover
            <span className="text-xs">&rarr;</span>
          </span>
        </div>
      </div>
    </Link>
  );
}
