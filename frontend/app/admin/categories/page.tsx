"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Pencil, Trash2, Loader2 } from "lucide-react";
import { apiFetch, type Category, type CategoryInput, type User } from "@/lib/api";
import { categoryImage } from "@/lib/categories";
import Pagination from "@/components/Pagination";
import Modal from "@/components/Modal";

const emptyCategory: CategoryInput = { name: "", description: "", image: "" };
type CategoryImageUploadResponse = { image: string };

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-[13px] text-slate-950 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-slate-500 dark:focus:ring-slate-800";

const labelClass =
  "mb-1.5 block text-[12px] font-medium text-slate-600 dark:text-slate-400";

export default function AdminCategoriesPage() {
  const [user, setUser] = useState<User | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState<CategoryInput>(emptyCategory);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [destinationId, setDestinationId] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  const categoryToDelete = categories.find((category) => category.id === deleteId);
  const hasProducts = (categoryToDelete?.product_count ?? 0) > 0;
  const destinations = categories.filter((category) => category.id !== deleteId);

  const imagePreview = useMemo(
    () => (imageFile ? URL.createObjectURL(imageFile) : ""),
    [imageFile],
  );

  const paginatedCategories = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return categories.slice(start, start + pageSize);
  }, [categories, currentPage]);

  const totalPages = Math.ceil(categories.length / pageSize);

  const loadCategories = () =>
    apiFetch<Category[]>("/api/categories").then(setCategories);

  useEffect(() => {
    Promise.all([
      apiFetch<User>("/auth/me")
        .then(setUser)
        .catch(() => setUser(null)),
      loadCategories().catch(() => setCategories([])),
    ]).finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  const resetForm = () => {
    setForm(emptyCategory);
    setImageFile(null);
    setEditingId(null);
    setError("");
  };

  const uploadImage = async () => {
    if (!imageFile) return form.image;
    const payload = new FormData();
    payload.append("file", imageFile);
    const uploaded = await apiFetch<CategoryImageUploadResponse>(
      "/api/admin/categories/upload-image",
      { method: "POST", body: payload },
    );
    return uploaded.image;
  };

  const saveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const image = await uploadImage();
      await apiFetch<Category>(
        editingId ? `/api/admin/categories/${editingId}` : "/api/admin/categories",
        { method: editingId ? "PUT" : "POST", body: JSON.stringify({ ...form, image }) },
      );
      await loadCategories();
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Category save failed");
    }
  };

  const editCategory = (category: Category) => {
    setEditingId(category.id);
    setForm({
      name: category.name,
      description: category.description ?? "",
      image: category.image ?? "",
    });
    setImageFile(null);
  };

  const deleteCategory = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!categoryToDelete || deleting || (hasProducts && !destinationId)) return;
    setDeleting(true);
    setDeleteError("");
    setNotice("");
    const destination = destinations.find((category) => String(category.id) === destinationId);
    const path = `/api/admin/categories/${categoryToDelete.id}`;
    try {
      await apiFetch(destination ? `${path}?move_to_id=${destination.id}` : path, { method: "DELETE" });
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "La suppression a échoué.");
      await loadCategories().catch(() => undefined);
      setDeleting(false);
      return;
    }
    setDeleteId(null);
    setDeleting(false);
    if (editingId === categoryToDelete.id) resetForm();
    const remaining = categories.filter((category) => category.id !== categoryToDelete.id);
    setCategories(remaining);
    setCurrentPage((page) => Math.min(page, Math.max(1, Math.ceil(remaining.length / pageSize))));
    setNotice(destination
      ? `Catégorie « ${categoryToDelete.name} » supprimée. Produits déplacés vers « ${destination.name} ».`
      : `Catégorie « ${categoryToDelete.name} » supprimée.`);
    await loadCategories().catch(() => undefined);
  };

  if (!loaded) return (
    <div className="flex flex-col items-center justify-center py-20">
      <Loader2 className="h-8 w-8 animate-spin text-slate-900 dark:text-white" />
      <p className="mt-4 text-[13px] font-medium text-slate-500 dark:text-slate-400">
        Loading categories...
      </p>
    </div>
  );

  if (!user) return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300">
      Login with an admin account to access categories.
    </div>
  );

  if (user.role?.toUpperCase() !== "ADMIN") return (
    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-400">
      Admin access required.
    </div>
  );

  return (
    <div>
      {/* Page header */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <p className="mb-1 text-[10px] font-medium uppercase tracking-widest text-slate-400">
            Admin
          </p>
          <h1 className="text-[22px] font-medium text-slate-950 dark:text-white">
            Categories
          </h1>
        </div>
        <div className="flex gap-2">
          {[
            { href: "/admin", label: "Dashboard" },
            { href: "/admin/products", label: "Products" },
          ].map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              style={{ textDecoration: "none" }}
              className="rounded-lg border border-slate-200 px-3 py-2 text-[12px] font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {label}
            </Link>
          ))}
        </div>
      </div>

      {/* Form */}
      <section className="mb-8 rounded-2xl border border-slate-200 p-6 dark:border-slate-800">
        <h2 className="mb-5 text-[15px] font-medium text-slate-950 dark:text-white">
          {editingId ? "Edit category" : "Create category"}
        </h2>

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-[12px] text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-400">
            {error}
          </div>
        )}

        <form onSubmit={saveCategory} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
            <div>
              <label className={labelClass}>Name</label>
              <input
                className={inputClass}
                placeholder="Category name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div className="sm:col-span-3">
              <label className={labelClass}>Description</label>
              <input
                className={inputClass}
                placeholder="Optional description"
                value={form.description ?? ""}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>Image</label>
              <input
                className={inputClass}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
              />
              {form.image && !imageFile && (
                <p className="mt-1 truncate text-[11px] text-slate-400">{form.image}</p>
              )}
            </div>
            {(imageFile || form.image) && (
              <div className="sm:col-span-2">
                <label className={labelClass}>Preview</label>
                <div className="relative h-[96px] overflow-hidden rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900">
                  <Image
                    src={imagePreview || form.image || categoryImage(form.name)}
                    alt="Category preview"
                    fill
                    className="object-cover"
                    sizes="240px"
                    unoptimized={Boolean(imageFile)}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              className="rounded-lg bg-slate-950 px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
            >
              {editingId ? "Update category" : "Create category"}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border border-slate-200 px-4 py-2.5 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      {notice && <p role="status" className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}

      {categoryToDelete && (
        <Modal title={`Supprimer « ${categoryToDelete.name} »`} onClose={() => {
          if (!deleting) setDeleteId(null);
        }}>
          <form onSubmit={deleteCategory} className="space-y-4">
            {hasProducts ? (
              <>
                <p className="text-sm">Produits à déplacer avant la suppression : {categoryToDelete.product_count}.</p>
                <label htmlFor="destination-category" className={labelClass}>Catégorie de destination</label>
                <select
                  id="destination-category"
                  value={destinationId}
                  onChange={(event) => setDestinationId(event.target.value)}
                  className={inputClass}
                  required
                  disabled={deleting || destinations.length === 0}
                >
                  <option value="">Choisir une catégorie</option>
                  {destinations.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
                {destinations.length === 0 && <p className="text-sm">Créez d’abord une catégorie de destination.</p>}
              </>
            ) : <p className="text-sm">Cette catégorie ne contient aucun produit.</p>}
            {deleteError && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{deleteError}</p>}
            <button
              type="submit"
              disabled={deleting || (hasProducts && !destinationId)}
              className="rounded-lg bg-red-700 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50"
            >
              {deleting ? "Suppression…" : hasProducts ? "Déplacer les produits et supprimer" : "Supprimer la catégorie"}
            </button>
          </form>
        </Modal>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900">
                {["Category", "Description", "Products", ""].map((h) => (
                  <th
                    key={h}
                    className="px-4 py-3 text-[11px] font-medium uppercase tracking-widest text-slate-400"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {paginatedCategories.map((category) => (
                <tr
                  key={category.id}
                  className="bg-white transition hover:bg-slate-50 dark:bg-slate-950 dark:hover:bg-slate-900"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="relative h-10 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900">
                        <Image
                          src={category.image || categoryImage(category.name)}
                          alt={category.name}
                          fill
                          className="object-cover"
                          sizes="56px"
                        />
                      </div>
                      <span className="text-[13px] font-medium text-slate-950 dark:text-white">
                        {category.name}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[13px] text-slate-500">
                    {category.description || "—"}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                      {category.product_count ?? 0}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => editCategory(category)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-slate-400 hover:text-slate-950 dark:border-slate-700 dark:hover:border-slate-500 dark:hover:text-white"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Supprimer ${category.name}`}
                        onClick={() => {
                          setDeleteId(category.id);
                          setDestinationId("");
                          setDeleteError("");
                          setError("");
                        }}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-red-400 transition hover:border-red-300 hover:text-red-600 dark:border-slate-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />
    </div>
  );
}
