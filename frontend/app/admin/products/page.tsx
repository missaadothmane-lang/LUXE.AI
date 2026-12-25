"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Pencil, Trash2, Loader2 } from "lucide-react";
import Pagination from "@/components/Pagination";
import {
  apiFetch,
  money,
  type Category,
  type Product,
  type ProductInput,
  type StoreGender,
  type StoreSection,
  type User,
} from "@/lib/api";
import { MAX_PHOTO_BYTES, preparePhoto } from "@/lib/prepare-photo";

const PRODUCT_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const STORE_GENDER_OPTIONS: { value: StoreGender; label: string }[] = [
  { value: "homme", label: "Homme" },
  { value: "femme", label: "Femme" },
  { value: "mixte", label: "Homme & Femme" },
];

const STORE_SECTION_OPTIONS: { value: StoreSection; label: string }[] = [
  { value: "hoodies", label: "Hoodie" },
  { value: "vestes", label: "Veste" },
  { value: "pantalons", label: "Pantalon" },
  { value: "accessoires", label: "Accessoire" },
];

const STORE_GENDER_LABELS: Record<StoreGender, string> = {
  homme: "Homme",
  femme: "Femme",
  mixte: "Mixte",
};

const STORE_SECTION_LABELS: Record<StoreSection, string> = {
  hoodies: "Hoodie",
  vestes: "Veste",
  pantalons: "Pantalon",
  accessoires: "Accessoire",
};

const emptyProduct: ProductInput = {
  name: "",
  description: "",
  category: "",
  price: 0,
  image: "",
  rating: 4.5,
  stock: 0,
  featured: false,
  store_gender: null,
  store_section: null,
};

type ProductImageUploadResponse = { image: string };

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-[13px] text-slate-950 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-slate-500 dark:focus:ring-slate-800";

const labelClass =
  "mb-1.5 block text-[12px] font-medium text-slate-600 dark:text-slate-400";

function AdminProductsPageContent() {
  const [user, setUser] = useState<User | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  
  const searchParams = useSearchParams();
  const searchQuery = searchParams ? (searchParams.get("search")?.toLowerCase() || "") : "";

  const filteredProducts = useMemo(() => {
    if (!searchQuery) return products;
    return products.filter((product) => {
      return (
        product.name.toLowerCase().includes(searchQuery) ||
        product.description.toLowerCase().includes(searchQuery) ||
        product.category.toLowerCase().includes(searchQuery) ||
        (product.store_gender ?? "").toLowerCase().includes(searchQuery) ||
        (product.store_section ?? "").toLowerCase().includes(searchQuery) ||
        `#${product.id}`.includes(searchQuery) ||
        String(product.id).includes(searchQuery)
      );
    });
  }, [products, searchQuery]);

  const [prevSearchQuery, setPrevSearchQuery] = useState(searchQuery);
  if (searchQuery !== prevSearchQuery) {
    setPrevSearchQuery(searchQuery);
    setCurrentPage(1);
  }

  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredProducts.slice(start, start + pageSize);
  }, [filteredProducts, currentPage]);

  const totalPages = Math.ceil(filteredProducts.length / pageSize);
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState<ProductInput>(emptyProduct);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [successNotice, setSuccessNotice] = useState<{
    message: string;
    storeHref?: string;
  } | null>(null);

  const imagePreview = useMemo(
    () => (imageFile ? URL.createObjectURL(imageFile) : ""),
    [imageFile],
  );

  const loadProducts = () =>
    apiFetch<Product[]>("/products")
      .then(setProducts)
      .catch((err: unknown) => {
        setProducts([]);
        setError(err instanceof Error ? err.message : "Failed to load products");
      });

  useEffect(() => {
    apiFetch<User>("/auth/me").then(setUser).catch(() => setUser(null));
    Promise.all([
      loadProducts(),
      apiFetch<Category[]>("/api/categories")
        .then(setCategories)
        .catch(() => setCategories([])),
    ]).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    return () => { if (imagePreview) URL.revokeObjectURL(imagePreview); };
  }, [imagePreview]);

  const resetForm = () => {
    setForm(emptyProduct);
    setImageFile(null);
    setEditingId(null);
    setError("");
  };

  const uploadImage = async () => {
    if (!imageFile) return form.image;
    if (imageFile.type === "image/gif" && imageFile.size > MAX_PHOTO_BYTES) {
      throw new Error("Ce GIF dépasse 4 Mo. Choisissez un GIF plus léger pour conserver son animation.");
    }
    const prepared = PRODUCT_IMAGE_TYPES.includes(imageFile.type) && imageFile.size <= MAX_PHOTO_BYTES
      ? imageFile
      : await preparePhoto(imageFile, "image/webp");
    const payload = new FormData();
    payload.append("file", prepared);
    const uploaded = await apiFetch<ProductImageUploadResponse>(
      "/products/upload-image",
      { method: "POST", body: payload },
    );
    return uploaded.image;
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError("");
    setSuccessNotice(null);
    if (!categories.some((category) => category.name === form.category)) {
      setError("Choisissez une catégorie du catalogue.");
      return;
    }
    if (form.store_gender && !form.store_section) {
      setError("Veuillez choisir le type Store 3D : Hoodie, Veste, Pantalon ou Accessoire.");
      return;
    }
    if (!form.store_gender && form.store_section) {
      setError("Veuillez choisir la collection Store 3D : Homme ou Femme.");
      return;
    }
    setSaving(true);
    try {
      const image = await uploadImage();
      if (!image) { setError("Product image is required"); return; }
      const saved = await apiFetch<Product>(
        editingId ? `/products/${editingId}` : "/products",
        {
          method: editingId ? "PUT" : "POST",
          body: JSON.stringify({
            ...form,
            image,
            store_gender: form.store_gender || null,
            store_section: form.store_section || null,
          }),
        },
      );
      await loadProducts();
      resetForm();
      const targetRoom = saved.store_gender === "femme" ? "femme" : "homme";
      const storeHref =
        saved.store_gender && saved.store_section
          ? `/virtual-store?room=${targetRoom}&section=${saved.store_section}`
          : undefined;
      setSuccessNotice({
        message: editingId
          ? `Produit « ${saved.name} » mis à jour.`
          : `Produit « ${saved.name} » ajouté avec succès !`,
        storeHref,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Product save failed");
    } finally {
      setSaving(false);
    }
  };

  const editProduct = (product: Product) => {
    const { id, ...productForm } = product;
    setEditingId(id);
    setForm({
      ...productForm,
      store_gender: product.store_gender ?? null,
      store_section: product.store_section ?? null,
    });
    setImageFile(null);
    setSuccessNotice(null);
  };

  const deleteProduct = async (productId: number) => {
    if (!window.confirm("Delete this product?")) return;
    await apiFetch(`/products/${productId}`, { method: "DELETE" });
    await loadProducts();
  };

  if (!user || loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-slate-900 dark:text-white" />
        <p className="mt-4 text-[13px] font-medium text-slate-500 dark:text-slate-400">
          Loading products...
        </p>
      </div>
    );
  }


  if (user.role?.toUpperCase() !== "ADMIN") {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-400">
        Admin access required.
      </div>
    );
  }

  return (
    <div>
      {/* Page header */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <p className="mb-1 text-[10px] font-medium uppercase tracking-widest text-slate-400">
            Admin
          </p>
          <h1 className="text-[22px] font-medium text-slate-950 dark:text-white">
            Products
          </h1>
        </div>
        <div className="flex gap-2">
          {[
            { href: "/admin", label: "Dashboard" },
            { href: "/admin/orders", label: "Orders" },
            { href: "/admin/users", label: "Users" },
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
          {editingId ? "Edit product" : "Create product"}
        </h2>

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-[12px] text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-400">
            {error}
          </div>
        )}

        {successNotice && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-[12px] text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
            <span>{successNotice.message}</span>
            {successNotice.storeHref && (
              <Link
                href={successNotice.storeHref}
                style={{ textDecoration: "none" }}
                className="font-semibold underline underline-offset-2 hover:opacity-80"
              >
                Voir dans le Store 3D →
              </Link>
            )}
          </div>
        )}

        <form onSubmit={saveProduct} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
            {/* Name */}
            <div className="sm:col-span-3">
              <label className={labelClass}>Name</label>
              <input
                className={inputClass}
                placeholder="Product name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>

            {/* Category */}
            <div className="sm:col-span-2">
              <label className={labelClass}>Category</label>
              <select
                className={inputClass}
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                required
              >
                <option value="" disabled>Choisir une catégorie</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.name}>{cat.name}</option>
                ))}
              </select>
            </div>

            {/* Image upload */}
            <div className="sm:col-span-1">
              <label htmlFor="product-image" className={labelClass}>Image du produit</label>
              <input
                id="product-image"
                className={inputClass}
                type="file"
                accept="image/*,.jpg,.jpeg,.png,.webp,.avif,.gif"
                disabled={saving}
                onChange={(event) => {
                  const selected = event.target.files?.[0];
                  if (selected) {
                    setImageFile(selected);
                    setError("");
                  }
                  event.target.value = "";
                }}
              />
              {imageFile && (
                <p className="mt-1 truncate text-[11px] text-slate-500">{imageFile.name}</p>
              )}
              {form.image && !imageFile && (
                <p className="mt-1 truncate text-[11px] text-slate-400">{form.image}</p>
              )}
            </div>

            {/* Description */}
            <div className="sm:col-span-4">
              <label className={labelClass}>Description</label>
              <textarea
                rows={3}
                className={inputClass}
                placeholder="Product description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                required
              />
            </div>

            {/* Preview */}
            {(imageFile || form.image) && (
              <div className="sm:col-span-2">
                <label className={labelClass}>Preview</label>
                <div className="flex h-[88px] items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900">
                  <Image
                    src={imagePreview || form.image}
                    alt="Product preview"
                    width={120}
                    height={88}
                    className="h-full w-full object-contain p-2"
                    unoptimized={Boolean(imageFile)}
                  />
                </div>
              </div>
            )}

            {/* Price */}
            <div className="sm:col-span-2">
              <label className={labelClass}>Price</label>
              <input
                className={inputClass}
                type="number"
                min="0"
                placeholder="0"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                required
              />
            </div>

            {/* Stock */}
            <div className="sm:col-span-2">
              <label className={labelClass}>Stock</label>
              <input
                className={inputClass}
                type="number"
                min="0"
                placeholder="0"
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })}
                required
              />
            </div>

            {/* Rating */}
            <div className="sm:col-span-1">
              <label className={labelClass}>Rating</label>
              <input
                className={inputClass}
                type="number"
                min="0"
                max="5"
                step="0.1"
                value={form.rating}
                onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })}
                required
              />
            </div>

            {/* Featured */}
            <div className="flex items-end sm:col-span-1">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 accent-slate-950"
                />
                <span className="text-[13px] font-medium text-slate-700 dark:text-slate-300">
                  Featured
                </span>
              </label>
            </div>

            {/* Store 3D Classification: Homme / Femme + Hoodie / Veste / Pantalon / Accessoire */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:col-span-6 dark:border-slate-800 dark:bg-slate-900/50">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[12px] font-semibold text-slate-900 dark:text-white">
                    Emplacement Store 3D
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Choisissez la chambre (Homme / Femme) et le mur (Hoodie, Veste, Pantalon ou Accessoire) pour afficher automatiquement le produit dans la boutique 3D.
                  </p>
                </div>
                {(form.store_gender || form.store_section) && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, store_gender: null, store_section: null })}
                    className="text-[11px] font-medium text-slate-500 underline hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
                  >
                    Retirer du Store 3D
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <span className={labelClass}>Chambre / Genre (Homme ou Femme)</span>
                  <div className="flex flex-wrap gap-2">
                    {STORE_GENDER_OPTIONS.map((opt) => {
                      const active = form.store_gender === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() =>
                            setForm({
                              ...form,
                              store_gender: active ? null : opt.value,
                            })
                          }
                          className={`rounded-lg border px-3 py-2 text-[12px] font-medium transition ${
                            active
                              ? "border-slate-950 bg-slate-950 text-white dark:border-white dark:bg-white dark:text-slate-950"
                              : "border-slate-200 bg-white text-slate-700 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <span className={labelClass}>Rayon / Mur (Hoodie, Veste, Pantalon, Accessoire)</span>
                  <div className="flex flex-wrap gap-2">
                    {STORE_SECTION_OPTIONS.map((opt) => {
                      const active = form.store_section === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() =>
                            setForm({
                              ...form,
                              store_section: active ? null : opt.value,
                            })
                          }
                          className={`rounded-lg border px-3 py-2 text-[12px] font-medium transition ${
                            active
                              ? "border-slate-950 bg-slate-950 text-white dark:border-white dark:bg-white dark:text-slate-950"
                              : "border-slate-200 bg-white text-slate-700 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-slate-950 px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
            >
              {editingId ? "Update product" : "Create product"}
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

      {/* Products table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900">
                {["Product", "Category", "Stock", "Price", "Featured", ""].map((h) => (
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
              {paginatedProducts.map((product) => (
                <tr
                  key={product.id}
                  className="bg-white transition hover:bg-slate-50 dark:bg-slate-950 dark:hover:bg-slate-900"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="relative h-10 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900">
                        <Image
                          src={product.image}
                          alt={product.name}
                          fill
                          className="object-contain p-1"
                        />
                      </div>
                      <span className="text-[13px] font-medium text-slate-950 dark:text-white">
                        {product.name}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[13px] text-slate-500">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span>{product.category}</span>
                      {product.store_gender && product.store_section && (
                        <Link
                          href={`/virtual-store?room=${product.store_gender === "femme" ? "femme" : "homme"}&section=${product.store_section}`}
                          style={{ textDecoration: "none" }}
                          title="Ouvrir directement dans le Store 3D"
                          className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 transition hover:bg-slate-950 hover:text-white dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-white dark:hover:text-slate-950"
                        >
                          {STORE_GENDER_LABELS[product.store_gender]} · {STORE_SECTION_LABELS[product.store_section]}
                        </Link>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[13px] text-slate-500">{product.stock}</td>
                  <td className="px-4 py-3 text-[13px] font-medium text-slate-950 dark:text-white">{money(product.price)}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      product.featured
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300"
                        : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                    }`}>
                      {product.featured ? "Yes" : "No"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => editProduct(product)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-slate-400 hover:text-slate-950 dark:border-slate-700 dark:hover:border-slate-500 dark:hover:text-white"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => deleteProduct(product.id)}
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

export default function AdminProductsPage() {
  return (
    <Suspense fallback={<div className="py-5 text-slate-500">Loading products...</div>}>
      <AdminProductsPageContent />
    </Suspense>
  );
}
