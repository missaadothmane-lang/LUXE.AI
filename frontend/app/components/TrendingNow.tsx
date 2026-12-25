"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Heart, Eye, ShoppingBag, Star, X, Loader2, Check } from "lucide-react";
import { api, money, type Product } from "@/lib/api";
import { addWishlistItem, removeWishlistItem, readWishlist } from "@/lib/wishlist";
import FadeImage from "./FadeImage";

const MOCK_TRENDING: Product[] = [
  { id: 4, name: "Merino Wool Overcoat", description: "Expertly tailored wool coat for ultimate warmth and a refined modern aesthetic.", category: "Clothing", price: 450, image: "/images/coat.jpg", rating: 4.8, stock: 12, featured: true },
  { id: 5, name: "Luna Bangle Watch", description: "Elegant minimalist timekeeper featuring a polished finish and precise quartz movement.", category: "Accessories", price: 320, image: "/images/watch2.jpg", rating: 4.9, stock: 8, featured: true },
  { id: 6, name: "Aero Frame Shades", description: "Futuristic sunglasses offering 100% UV protection and a super lightweight frame design.", category: "Accessories", price: 185, image: "/images/glasses.jpg", rating: 4.7, stock: 25, featured: true },
  { id: 7, name: "Alloy Core Keyboard", description: "Premium mechanical typing experience with customizable RGB, hot-swappable switches, and robust aluminum housing.", category: "Electronics", price: 299, image: "/images/keyboard.jpg", rating: 4.9, stock: 5, featured: true },
];

export default function TrendingNow() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [wishlistIds, setWishlistIds] = useState<Set<number>>(new Set());
  const [addingToCartId, setAddingToCartId] = useState<number | null>(null);
  const [addedToCartId, setAddedToCartId] = useState<number | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  // Sync wishlist
  useEffect(() => {
    const syncWishlist = () => {
      setWishlistIds(new Set(readWishlist().map((p) => p.id)));
    };
    syncWishlist();
    window.addEventListener("wishlist-changed", syncWishlist);
    return () => window.removeEventListener("wishlist-changed", syncWishlist);
  }, []);

  // Fetch products
  useEffect(() => {
    api.get<Product[]>("/products")
      .then((data) => {
        const items = data.filter((p) => p.featured).slice(0, 4);
        if (items.length > 0) {
          setProducts(items);
        } else if (data.length > 0) {
          setProducts(data.slice(0, 4));
        } else {
          setProducts(MOCK_TRENDING);
        }
      })
      .catch(() => {
        setProducts(MOCK_TRENDING);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const handleToggleWishlist = (product: Product, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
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

  const handleAddToCart = async (product: Product, e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    if (addingToCartId !== null) return;
    setAddingToCartId(product.id);
    try {
      await api.post("/cart", { product_id: product.id, quantity: 1 });
      setAddedToCartId(product.id);
      window.dispatchEvent(new Event("cart-changed"));
      setTimeout(() => setAddedToCartId(null), 2000);
    } catch {
      alert("Please log in to add items to your cart.");
    } finally {
      setAddingToCartId(null);
    }
  };

  if (loading) {
    return (
      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="mb-8">
          <p className="mb-1 text-[10px] font-medium uppercase tracking-widest text-slate-400">
            This week
          </p>
          <h2 className="mb-1 text-[22px] font-medium text-slate-950 dark:text-white">
            Trending Now
          </h2>
          <p className="text-[13px] text-slate-500">
            What&apos;s capturing the global eye this week
          </p>
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-[280px] animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900" />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-6xl px-6 py-16">
      <div className="mb-8 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <p className="mb-1 text-[10px] font-medium uppercase tracking-widest text-slate-400">
            This week
          </p>
          <h2 className="mb-1 text-[22px] font-medium text-slate-950 dark:text-white">
            Trending Now
          </h2>
          <p className="text-[13px] text-slate-500">
            What&apos;s capturing the global eye this week
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {products.map((item) => {
          const isWishlisted = wishlistIds.has(item.id);
          const isAdding = addingToCartId === item.id;
          const isAdded = addedToCartId === item.id;

          return (
            <div
              key={item.id}
              onClick={() => setSelectedProduct(item)}
              className="group cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-0.5 hover:border-slate-400 dark:border-slate-800 dark:bg-slate-950 dark:hover:border-slate-600"
            >
              <div className="relative h-[220px] overflow-hidden bg-slate-50 dark:bg-slate-900">
                <FadeImage
                  src={item.image}
                  alt={item.name}
                  fill
                  className="object-cover transition duration-500 group-hover:scale-105"
                  sizes="(max-width: 768px) 50vw, 25vw"
                />

                {/* Wishlist toggle */}
                <button
                  onClick={(e) => handleToggleWishlist(item, e)}
                  className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/80 backdrop-blur-md transition hover:scale-105 active:scale-95 dark:bg-slate-950/80"
                  type="button"
                >
                  <Heart
                    className={`h-4 w-4 transition-colors duration-300 ${
                      isWishlisted ? "fill-red-500 text-red-500" : "text-slate-600 dark:text-slate-300"
                    }`}
                  />
                </button>

                {/* Hover overlay quick actions */}
                <div className="absolute inset-x-0 bottom-0 flex translate-y-full items-center justify-center gap-2 bg-gradient-to-t from-black/60 to-transparent p-4 transition duration-300 group-hover:translate-y-0">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedProduct(item);
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-slate-950 shadow-sm transition hover:bg-slate-100"
                    title="Quick View"
                    type="button"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                  <button
                    onClick={(e) => handleAddToCart(item, e)}
                    disabled={isAdding || isAdded}
                    className="flex h-8 items-center gap-1.5 rounded-lg bg-white px-3 text-[11px] font-semibold text-slate-950 shadow-sm transition hover:bg-slate-100"
                    type="button"
                  >
                    {isAdding ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : isAdded ? (
                      <Check className="h-3 w-3 text-green-600" />
                    ) : (
                      <ShoppingBag className="h-3 w-3" />
                    )}
                    {isAdded ? "Added" : "Add to Cart"}
                  </button>
                </div>
              </div>

              <div className="p-4">
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                    {item.category}
                  </span>
                  <div className="flex items-center gap-0.5 text-amber-500">
                    <Star className="h-2.5 w-2.5 fill-current" />
                    <span className="text-[10px] font-medium">{item.rating || 5.0}</span>
                  </div>
                </div>
                <h3 className="mb-1 text-[13px] font-medium text-slate-950 transition-colors duration-200 group-hover:text-slate-700 dark:text-white dark:group-hover:text-slate-300">
                  {item.name}
                </h3>
                <p className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">
                  {money(item.price)}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick View Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-950">
            {/* Close Button */}
            <button
              onClick={() => setSelectedProduct(null)}
              className="absolute right-4 top-4 z-10 rounded-full bg-slate-100 p-1.5 text-slate-500 transition hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-850"
              type="button"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="grid md:grid-cols-2">
              {/* Product Image */}
              <div className="relative h-[250px] bg-slate-50 dark:bg-slate-900 md:h-[400px]">
                <FadeImage
                  src={selectedProduct.image}
                  alt={selectedProduct.name}
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
              </div>

              {/* Product Info */}
              <div className="flex flex-col justify-between p-6">
                <div>
                  <span className="mb-1.5 inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-slate-600 dark:bg-slate-900 dark:text-slate-400">
                    {selectedProduct.category}
                  </span>
                  <h2 className="text-[20px] font-medium text-slate-950 dark:text-white">
                    {selectedProduct.name}
                  </h2>

                  {/* Rating & Stock */}
                  <div className="mb-4 mt-2 flex items-center gap-3">
                    <div className="flex items-center gap-1 text-amber-500">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`h-3.5 w-3.5 ${
                            star <= Math.round(selectedProduct.rating || 5)
                              ? "fill-current"
                              : "text-slate-200 dark:text-slate-800"
                          }`}
                        />
                      ))}
                      <span className="ml-1 text-[12px] font-medium text-slate-600 dark:text-slate-400">
                        {selectedProduct.rating || 5.0}
                      </span>
                    </div>

                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        selectedProduct.stock > 0
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400"
                          : "bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-400"
                      }`}
                    >
                      {selectedProduct.stock > 0
                        ? `${selectedProduct.stock} in stock`
                        : "Out of Stock"}
                    </span>
                  </div>

                  <p className="text-[13px] leading-relaxed text-slate-500 dark:text-slate-400">
                    {selectedProduct.description || "No description available."}
                  </p>
                </div>

                <div className="mt-6 border-t border-slate-100 pt-4 dark:border-slate-900">
                  <div className="mb-4 flex items-baseline gap-2">
                    <span className="text-[22px] font-semibold text-slate-950 dark:text-white">
                      {money(selectedProduct.price)}
                    </span>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => handleAddToCart(selectedProduct)}
                      disabled={
                        selectedProduct.stock <= 0 ||
                        addingToCartId === selectedProduct.id ||
                        addedToCartId === selectedProduct.id
                      }
                      className="flex-1 inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-slate-950 text-[13px] font-medium text-white transition hover:bg-slate-800 disabled:opacity-60 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
                      type="button"
                    >
                      {addingToCartId === selectedProduct.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : addedToCartId === selectedProduct.id ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <ShoppingBag className="h-4 w-4" />
                      )}
                      {addedToCartId === selectedProduct.id
                        ? "Added to Cart"
                        : selectedProduct.stock <= 0
                        ? "Out of Stock"
                        : "Add to Cart"}
                    </button>

                    <button
                      onClick={(e) => handleToggleWishlist(selectedProduct, e)}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800"
                      title="Add to Wishlist"
                      type="button"
                    >
                      <Heart
                        className={`h-4 w-4 ${
                          wishlistIds.has(selectedProduct.id)
                            ? "fill-red-500 text-red-500"
                            : "text-slate-600 dark:text-slate-400"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
