"use client";

import ProductCutoutImage from "@/components/ProductCutoutImage";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ShoppingCart,
  Heart,
  Star,
  ShieldCheck,
  Truck,
  RefreshCw,
  X,
} from "lucide-react";

import Footer from "../../components/Footer";
import { apiFetch, money, type Product, type Review } from "@/lib/api";
import {
  addWishlistItem,
  removeWishlistItem,
  readWishlist,
} from "@/lib/wishlist";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[13px] text-slate-950 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-slate-500 dark:focus:ring-slate-800";

const labelClass =
  "mb-1.5 block text-[12px] font-semibold text-slate-600 dark:text-slate-400";

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [message, setMessage] = useState("");
  const [inWishlist, setInWishlist] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);

  useEffect(() => {
    apiFetch<Product>(`/products/${id}`)
      .then(setProduct)
      .catch(() => setProduct(null));

    apiFetch<Review[]>(`/products/${id}/reviews`)
      .then(setReviews)
      .catch(() => setReviews([]));
  }, [id]);

  useEffect(() => {
    if (!product) return;
    const checkWishlist = () => {
      const items = readWishlist();
      setInWishlist(items.some((item) => item.id === product.id));
    };
    checkWishlist();
    window.addEventListener("wishlist-changed", checkWishlist);
    return () => window.removeEventListener("wishlist-changed", checkWishlist);
  }, [product]);

  const addToCart = async () => {
    setAddingToCart(true);
    setMessage("");
    try {
      await apiFetch("/cart", {
        method: "POST",
        body: JSON.stringify({ product_id: Number(id), quantity }),
      });
      setMessage(`Successfully added ${quantity} item(s) to your cart.`);
      window.dispatchEvent(new Event("cart-changed"));
    } catch {
      router.push(`/auth/login?next=/products/${id}`);
    } finally {
      setAddingToCart(false);
    }
  };

  const toggleWishlist = () => {
    if (!product) return;
    try {
      if (inWishlist) {
        removeWishlistItem(product.id);
        setInWishlist(false);
        setMessage("Removed from wishlist.");
      } else {
        addWishlistItem(product);
        setInWishlist(true);
        setMessage("Added to wishlist.");
      }
    } catch {
      setMessage("Unable to update wishlist.");
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError("");
    setMessage("");
    try {
      await apiFetch<Review>(`/products/${id}/reviews`, {
        method: "POST",
        body: JSON.stringify({ rating: reviewRating, comment: reviewComment }),
      });
      setReviewComment("");
      setReviewRating(5);
      setMessage("Your review has been submitted for moderation.");

      // Reload reviews
      apiFetch<Review[]>(`/products/${id}/reviews`)
        .then(setReviews)
        .catch(() => setReviews([]));
    } catch (err) {
      if (err instanceof Error && err.message.includes("authenticated")) {
        router.push(`/auth/login?next=/products/${id}`);
        return;
      }
      setReviewError(
        err instanceof Error ? err.message : "Could not submit review",
      );
    }
  };

  if (!product) {
    return (
      <main className="mx-auto max-w-6xl px-6 py-12">
        <div className="grid gap-8 sm:grid-cols-2">
          <div className="aspect-[4/3] w-full animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />
          <div className="space-y-4">
            <div className="h-4 w-1/4 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
            <div className="h-8 w-3/4 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
            <div className="h-6 w-1/2 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
            <div className="h-20 w-full animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
          </div>
        </div>
      </main>
    );
  }

  // Calculate rating summary
  const averageRating =
    reviews.length > 0
      ? (
          reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length
        ).toFixed(1)
      : product.rating.toFixed(1);

  return (
    <>
      <main className="mx-auto max-w-6xl px-6 py-8">
        {/* Breadcrumbs */}
        <nav className="mb-6 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          <Link
            href="/"
            className="hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            Home
          </Link>
          <span>/</span>
          <Link
            href="/products"
            className="hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            Products
          </Link>
          <span>/</span>
          <span className="text-slate-600 dark:text-slate-300 truncate max-w-[200px]">
            {product.name}
          </span>
        </nav>

        {/* Back navigation */}
        <Link
          href="/products"
          style={{ textDecoration: "none" }}
          className="mb-8 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-955 dark:text-slate-400 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to gallery
        </Link>

        {/* Product showcase grid */}
        <div className="grid gap-12 lg:grid-cols-2">
          {/* Image Showcase */}
          <div className="flex items-center justify-center rounded-2xl border border-slate-100 bg-slate-50/50 p-12 dark:border-slate-900 dark:bg-slate-900/20 shadow-[0_8px_30px_rgb(0,0,0,0.02)]">
            <div className="relative h-[400px] w-full max-w-[400px]">
              <ProductCutoutImage
                src={product.image}
                alt={product.name}
                fill
                sizes="(max-width: 768px) 100vw, 400px"
                className="object-contain transition-transform duration-500 hover:scale-103"
                priority
              />
            </div>
          </div>

          {/* Info Details Section */}
          <div className="flex flex-col justify-center">
            <span className="mb-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              {product.category}
            </span>
            <h1 className="mb-3 text-[28px] font-medium tracking-tight text-slate-955 dark:text-white">
              {product.name}
            </h1>

            {/* Rating inline */}
            <div className="mb-4 flex items-center gap-1.5">
              <div className="flex gap-0.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`h-3.5 w-3.5 ${
                      i < Math.round(Number(averageRating))
                        ? "fill-amber-400 text-amber-400 stroke-amber-400"
                        : "text-slate-200 dark:text-slate-800"
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {averageRating} &bull; {reviews.length} review
                {reviews.length !== 1 ? "s" : ""}
              </span>
            </div>

            <p className="mb-6 text-[14px] leading-relaxed text-slate-500 dark:text-slate-400">
              {product.description}
            </p>

            <div className="mb-6 flex items-baseline gap-4">
              <span className="text-[32px] font-semibold text-slate-955 dark:text-white">
                {money(product.price)}
              </span>
              <span
                className={`text-xs font-semibold uppercase tracking-wider ${
                  product.stock <= 3
                    ? "text-red-500 dark:text-red-400"
                    : "text-emerald-500 dark:text-emerald-400"
                }`}
              >
                {product.stock === 0
                  ? "Out of Stock"
                  : product.stock <= 3
                    ? `Only ${product.stock} left`
                    : "In stock"}
              </span>
            </div>

            {/* Quantity Selector */}
            {product.stock > 0 && (
              <div className="mb-6">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Quantity
                </span>
                <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900 p-1">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="h-8 w-8 rounded-md bg-white border border-slate-200 dark:bg-slate-800 dark:border-slate-700 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition"
                    disabled={quantity <= 1}
                  >
                    -
                  </button>
                  <span className="w-10 text-center text-sm font-semibold text-slate-955 dark:text-white">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((q) => Math.min(product.stock, q + 1))
                    }
                    className="h-8 w-8 rounded-md bg-white border border-slate-200 dark:bg-slate-800 dark:border-slate-700 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition"
                    disabled={quantity >= product.stock}
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-2.5">
              <button
                onClick={addToCart}
                disabled={addingToCart || product.stock === 0}
                className={`
      flex-1 h-12 flex items-center justify-center gap-2
      rounded-xl text-[13px] font-medium transition-all duration-200
      active:scale-[0.98] disabled:cursor-not-allowed
      ${
        product.stock === 0
          ? "bg-slate-100 dark:bg-slate-900 text-slate-400 dark:text-slate-600 border border-slate-200 dark:border-slate-800"
          : "bg-[#0f0f11] text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100 disabled:opacity-50"
      }
    `}
              >
                {addingToCart ? (
                  <>
                    <span className="h-4 w-4 rounded-full border-2 border-white/25 border-t-white dark:border-slate-400/25 dark:border-t-slate-950 animate-spin" />
                    <span>Adding…</span>
                  </>
                ) : product.stock === 0 ? (
                  <>
                    <X className="h-4 w-4" />
                    Sold out
                  </>
                ) : (
                  <>
                    <ShoppingCart className="h-4 w-4" />
                    Add to cart · {money(product.price * quantity)}
                  </>
                )}
              </button>

              <button
                onClick={toggleWishlist}
                aria-label={
                  inWishlist ? "Remove from wishlist" : "Add to wishlist"
                }
                className={`
      h-12 w-12 flex items-center justify-center rounded-xl
      border transition-all duration-200 active:scale-95
      ${
        inWishlist
          ? "bg-rose-50 border-rose-200 text-rose-500 dark:bg-rose-950/20 dark:border-rose-900/40 dark:text-rose-400"
          : "bg-white dark:bg-transparent border-slate-200 dark:border-slate-800 text-slate-400 hover:border-slate-400 hover:text-slate-800 dark:hover:border-slate-600 dark:hover:text-white"
      }
    `}
              >
                <Heart
                  className={`h-4 w-4 transition-transform duration-200 ${inWishlist ? "fill-current scale-110" : "scale-100"}`}
                />
              </button>
            </div>

            {message && (
              <div className="mt-4 rounded-xl bg-slate-50 border border-slate-100 px-4 py-3 dark:bg-slate-900/40 dark:border-slate-900">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {message}
                </p>
              </div>
            )}

            {/* Luxury Value Badges */}
            <div className="mt-8 grid grid-cols-3 gap-4 border-t border-slate-100 dark:border-slate-900 pt-6">
              <div className="flex flex-col items-center text-center">
                <Truck className="h-4 w-4 text-slate-400 dark:text-slate-500 mb-1.5" />
                <span className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-0.5">
                  Shipping
                </span>
                <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  Complementary
                </span>
              </div>
              <div className="flex flex-col items-center text-center border-x border-slate-100 dark:border-slate-900">
                <RefreshCw className="h-4 w-4 text-slate-400 dark:text-slate-500 mb-1.5" />
                <span className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-0.5">
                  Returns
                </span>
                <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  30-day window
                </span>
              </div>
              <div className="flex flex-col items-center text-center">
                <ShieldCheck className="h-4 w-4 text-slate-400 dark:text-slate-500 mb-1.5" />
                <span className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-0.5">
                  Quality
                </span>
                <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  100% Certified
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Reviews Section */}
        <section className="mt-20 border-t border-slate-100 dark:border-slate-900 pt-12">
          <div className="grid gap-12 lg:grid-cols-[1fr_360px]">
            {/* Reviews List */}
            <div>
              <h2 className="mb-6 text-[18px] font-semibold tracking-tight text-slate-955 dark:text-white">
                Customer Reviews
              </h2>
              {reviews.length ? (
                <div className="flex flex-col gap-4">
                  {reviews.map((review) => {
                    const initials =
                      review.user?.name
                        .split(/\s|@/)
                        .filter(Boolean)
                        .slice(0, 2)
                        .map((part) => part[0]?.toUpperCase())
                        .join("") || "C";
                    return (
                      <div
                        key={review.id}
                        className="rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_2px_15px_-4px_rgba(0,0,0,0.02)] dark:border-slate-900 dark:bg-slate-950/40"
                      >
                        <div className="mb-3 flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span className="grid h-8 w-8 place-items-center rounded-lg bg-slate-100 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                              {initials}
                            </span>
                            <div>
                              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                                {review.user?.name ?? "Customer"}
                              </p>
                              <div className="flex gap-0.5 mt-0.5">
                                {Array.from({ length: 5 }).map((_, i) => (
                                  <Star
                                    key={i}
                                    className={`h-3 w-3 ${
                                      i < review.rating
                                        ? "fill-amber-400 text-amber-400 stroke-amber-400"
                                        : "text-slate-200 dark:text-slate-800"
                                    }`}
                                  />
                                ))}
                              </div>
                            </div>
                          </div>
                          {review.created_at && (
                            <span className="text-[10px] font-semibold text-slate-400">
                              {new Date(review.created_at).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 pl-11">
                          {review.comment}
                        </p>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-200 p-12 text-center dark:border-slate-800">
                  <p className="text-xs font-medium text-slate-400">
                    No approved reviews yet. Be the first to share your
                    thoughts.
                  </p>
                </div>
              )}
            </div>

            {/* Write Review Form */}
            <div className="h-fit rounded-2xl border border-slate-100 bg-white p-6 shadow-[0_4px_25px_-6px_rgba(0,0,0,0.03)] dark:border-slate-900 dark:bg-slate-950/40">
              <h2 className="mb-5 text-[15px] font-semibold tracking-tight text-slate-955 dark:text-white">
                Share your Experience
              </h2>

              {reviewError && (
                <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-[12px] text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-400">
                  {reviewError}
                </div>
              )}

              <form onSubmit={submitReview} className="space-y-4">
                <div>
                  <label className={labelClass}>Your Rating</label>
                  <div className="flex gap-1.5 py-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        className="text-slate-300 dark:text-slate-700 transition-transform duration-200 hover:scale-110 active:scale-95"
                        aria-label={`${star} Stars`}
                      >
                        <Star
                          className={`h-6 w-6 transition-colors duration-200 ${
                            star <= reviewRating
                              ? "fill-amber-400 text-amber-400 stroke-amber-400"
                              : "text-slate-200 dark:text-slate-800 stroke-current"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Review Comment</label>
                  <textarea
                    rows={4}
                    className={inputClass}
                    placeholder="Describe your thoughts about this product..."
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="w-full h-11 rounded-xl bg-slate-955 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-955 dark:hover:bg-slate-100 active:scale-98"
                >
                  Submit review
                </button>
              </form>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
