"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { Heart, X, Trash2, ShoppingCart, ArrowRight } from "lucide-react";
import Toast from "@/components/Toast";
import type { Product } from "@/lib/api";
import { apiFetch, money } from "@/lib/api";
import { clearWishlist, readWishlist, removeWishlistItem } from "@/lib/wishlist";

type WishlistPopupProps = {
  open: boolean;
  onClose: () => void;
};

export default function WishlistPopup({ open, onClose }: WishlistPopupProps) {
  const [items, setItems] = useState<Product[]>([]);
  const [addingToCartId, setAddingToCartId] = useState<number | null>(null);
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState<"success" | "error">("success");

  useEffect(() => {
    if (!open) return;
    const refresh = () => setItems(readWishlist());
    const timer = window.setTimeout(refresh, 0);
    window.addEventListener("wishlist-changed", refresh);
    window.addEventListener("auth-changed", refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("wishlist-changed", refresh);
      window.removeEventListener("auth-changed", refresh);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const remove = (id: number) => setItems(removeWishlistItem(id));

  const clearAll = () => {
    if (!window.confirm("Clear your entire wishlist?")) return;
    setItems([]);
    clearWishlist();
    setToastType("success");
    setToastMessage("Wishlist cleared");
  };

  const handleAddToCart = async (product: Product) => {
    setAddingToCartId(product.id);
    try {
      await apiFetch("/cart", {
        method: "POST",
        body: JSON.stringify({ product_id: product.id, quantity: 1 }),
      });
      setToastType("success");
      setToastMessage(`"${product.name}" added to cart`);
      window.dispatchEvent(new Event("cart-changed"));
    } catch {
      setToastType("error");
      setToastMessage("Please sign in to add items to your cart.");
    } finally {
      setAddingToCartId(null);
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-sm transition-opacity duration-300 ${
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={onClose}
      />

      {/* Drawer */}
      <div
        className={`fixed inset-y-0 right-0 z-50 w-full max-w-md flex flex-col
          bg-white dark:bg-[#0c0c0e]
          border-l border-slate-200/60 dark:border-slate-800/60
          shadow-[−4px_0_40px_rgba(0,0,0,0.08)]
          transition-transform duration-300 ease-in-out
          ${open ? "translate-x-0" : "translate-x-full"}`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 dark:border-slate-800/60">
          <div className="flex items-center gap-2">
            <Heart className="h-4.5 w-4.5 text-rose-500 fill-rose-500" />
            <h2 className="text-[14px] font-medium text-slate-900 dark:text-white">
              My Wishlist
            </h2>
            <span className="text-[13px] text-slate-400 dark:text-slate-500">
              ({items.length})
            </span>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="h-8 w-8 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-16">
              <div className="h-16 w-16 rounded-full bg-slate-50 dark:bg-slate-900 flex items-center justify-center mb-4">
                <Heart className="h-7 w-7 text-slate-300 dark:text-slate-700" />
              </div>
              <p className="text-[13px] font-medium text-slate-900 dark:text-white mb-1">
                Your wishlist is empty
              </p>
              <p className="text-[12px] text-slate-400 dark:text-slate-500 max-w-[220px] mb-6 leading-relaxed">
                Browse our collections and save your favourites here.
              </p>
              <Link
                href="/products"
                onClick={onClose}
                className="rounded-xl bg-[#0f0f11] dark:bg-white text-white dark:text-slate-950 px-5 py-2.5 text-[12px] font-medium hover:bg-slate-800 dark:hover:bg-slate-100 transition"
              >
                Explore products
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {items.map((p) => (
                <li key={p.id} className="flex gap-3.5 py-4 first:pt-0 last:pb-0 group">
                  <div className="relative h-[68px] w-[68px] shrink-0 overflow-hidden rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800/60">
                    <Image
                      src={p.image}
                      alt={p.name}
                      fill
                      sizes="68px"
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>

                  <div className="flex flex-1 flex-col min-w-0">
                    <Link
                      href={`/products/${p.id}`}
                      onClick={onClose}
                      className="text-[13px] font-medium text-slate-900 dark:text-white hover:text-slate-500 dark:hover:text-slate-300 line-clamp-1 transition"
                    >
                      {p.name}
                    </Link>
                    <span className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                      {p.category}
                    </span>

                    <div className="mt-auto flex items-center justify-between pt-2">
                      <span className="text-[13px] font-medium text-slate-900 dark:text-white">
                        {money(p.price)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleAddToCart(p)}
                          disabled={addingToCartId === p.id}
                          aria-label="Add to cart"
                          title="Add to cart"
                          className="h-7 w-7 flex items-center justify-center rounded-lg bg-[#0f0f11] dark:bg-white text-white dark:text-slate-950 hover:opacity-80 transition disabled:opacity-40"
                        >
                          {addingToCartId === p.id ? (
                            <span className="h-3 w-3 rounded-full border-2 border-white/25 border-t-white animate-spin" />
                          ) : (
                            <ShoppingCart className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          onClick={() => remove(p.id)}
                          aria-label="Remove"
                          title="Remove"
                          className="h-7 w-7 flex items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-950/30 dark:hover:text-rose-400 transition"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="px-6 py-5 border-t border-slate-100 dark:border-slate-800/60 bg-slate-50/60 dark:bg-slate-900/20 flex flex-col gap-3">
            <div className="flex justify-between text-[12px] text-slate-400 dark:text-slate-500">
              <span>Saved items</span>
              <span className="font-medium text-slate-900 dark:text-white">{items.length}</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={clearAll}
                className="h-10 rounded-xl border border-slate-200 dark:border-slate-800 text-[12px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                Clear all
              </button>
              <Link
                href="/wishlist"
                onClick={onClose}
                className="h-10 rounded-xl bg-[#0f0f11] dark:bg-white text-white dark:text-slate-950 text-[12px] font-medium hover:bg-slate-800 dark:hover:bg-slate-100 transition flex items-center justify-center gap-1.5"
              >
                View wishlist <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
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
    </>
  );
}