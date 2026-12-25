"use client";

import { useEffect, useMemo, useState } from "react";
import { Star, Trash2, Loader2 } from "lucide-react";
import Pagination from "@/components/Pagination";

import Card, { Skeleton } from "@/components/Card";
import Toast from "@/components/Toast";
import { apiFetch, type Review, type ReviewStatus, type User } from "@/lib/api";
import { shortDate, statusClass } from "@/lib/utils";

const statusOptions: Array<"ALL" | ReviewStatus> = ["ALL", "PENDING", "APPROVED", "REJECTED"];

export default function AdminReviewsPage() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoaded, setAuthLoaded] = useState(false);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState<"ALL" | ReviewStatus>("ALL");
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const isAdmin = user?.role?.toUpperCase() === "ADMIN";

  const filteredReviews = useMemo(
    () => statusFilter === "ALL" ? reviews : reviews.filter((r) => r.status === statusFilter),
    [reviews, statusFilter],
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter]);

  const paginatedReviews = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredReviews.slice(start, start + pageSize);
  }, [filteredReviews, currentPage]);

  const totalPages = Math.ceil(filteredReviews.length / pageSize);

  const loadReviews = async () => {
    setLoading(true);
    setError("");
    try {
      setReviews(await apiFetch<Review[]>("/api/admin/reviews"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load reviews");
      setReviews([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    apiFetch<User>("/auth/me")
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setAuthLoaded(true));
  }, []);

  useEffect(() => {
    if (!authLoaded) return;
    if (isAdmin) { void loadReviews(); return; }
    setLoading(false);
  }, [authLoaded, isAdmin]);

  const updateStatus = async (reviewId: number, status: ReviewStatus) => {
    setUpdatingId(reviewId);
    setError("");
    try {
      const updated = await apiFetch<Review>(`/api/admin/reviews/${reviewId}`, {
        method: "PUT",
        body: JSON.stringify({ status }),
      });
      setReviews((items) => items.map((r) => (r.id === reviewId ? updated : r)));
      setToast(`Review ${status.toLowerCase()}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update review");
    } finally {
      setUpdatingId(null);
    }
  };

  const deleteReview = async (reviewId: number) => {
    if (!window.confirm("Delete this review?")) return;
    setUpdatingId(reviewId);
    setError("");
    try {
      await apiFetch(`/api/admin/reviews/${reviewId}`, { method: "DELETE" });
      setReviews((items) => items.filter((r) => r.id !== reviewId));
      setToast("Review deleted");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete review");
    } finally {
      setUpdatingId(null);
    }
  };

  if (!authLoaded || loading) return (
    <div className="flex flex-col items-center justify-center py-20">
      <Loader2 className="h-8 w-8 animate-spin text-slate-900 dark:text-white" />
      <p className="mt-4 text-[13px] font-medium text-slate-500 dark:text-slate-400">
        Loading reviews...
      </p>
    </div>
  );

  if (!user) return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300">
      Login with an admin account to access reviews.
    </div>
  );

  if (!isAdmin) return (
    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-400">
      Admin access required.
    </div>
  );

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <p className="mb-1 text-[10px] font-medium uppercase tracking-widest text-slate-400">
            Admin
          </p>
          <h1 className="text-[22px] font-medium text-slate-950 dark:text-white">
            Reviews
          </h1>
        </div>
        <select
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-[13px] font-medium text-slate-700 outline-none transition focus:border-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as "ALL" | ReviewStatus)}
        >
          {statusOptions.map((s) => (
            <option key={s} value={s}>
              {s === "ALL" ? "All reviews" : s.charAt(0) + s.slice(1).toLowerCase()}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700 dark:border-red-400/30 dark:bg-red-400/10 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900">
                {["Product", "Customer", "Rating", "Comment", "Status", "Date", ""].map((h) => (
                  <th key={h} className="px-4 py-3 text-[11px] font-medium uppercase tracking-widest text-slate-400">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {paginatedReviews.map((review) => (
                <tr
                  key={review.id}
                  className="bg-white transition hover:bg-slate-50 dark:bg-slate-950 dark:hover:bg-slate-900"
                >
                  <td className="px-4 py-3 text-[13px] font-medium text-slate-950 dark:text-white">
                    {review.product?.name ?? `Product ${review.product_id}`}
                  </td>
                  <td className="px-4 py-3 text-[13px] text-slate-500">
                    {review.user?.name ?? `User ${review.user_id}`}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3 w-3 ${
                            i < review.rating
                              ? "fill-amber-400 text-amber-400"
                              : "text-slate-200 dark:text-slate-700"
                          }`}
                        />
                      ))}
                    </div>
                  </td>
                  <td className="max-w-[220px] px-4 py-3 text-[13px] text-slate-500">
                    <p className="truncate">{review.comment}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${statusClass(review.status)}`}>
                      {review.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[12px] text-slate-400">
                    {shortDate(review.created_at)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        disabled={updatingId === review.id || review.status === "APPROVED"}
                        onClick={() => updateStatus(review.id, "APPROVED")}
                        className="rounded-lg border border-emerald-200 px-2.5 py-1 text-[11px] font-medium text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-40 dark:border-emerald-700 dark:text-emerald-400 dark:hover:bg-emerald-400/10"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={updatingId === review.id || review.status === "REJECTED"}
                        onClick={() => updateStatus(review.id, "REJECTED")}
                        className="rounded-lg border border-amber-200 px-2.5 py-1 text-[11px] font-medium text-amber-700 transition hover:bg-amber-50 disabled:opacity-40 dark:border-amber-700 dark:text-amber-400 dark:hover:bg-amber-400/10"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        disabled={updatingId === review.id}
                        onClick={() => deleteReview(review.id)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-red-400 transition hover:border-red-300 hover:text-red-600 disabled:opacity-40 dark:border-slate-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!filteredReviews.length && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-[13px] text-slate-400">
                    No reviews found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />

      {toast && <Toast message={toast} onClose={() => setToast("")} />}
    </div>
  );
}