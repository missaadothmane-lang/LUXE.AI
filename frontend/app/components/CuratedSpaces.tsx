"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { categoryImage } from "@/lib/categories";
import { api, type Category } from "@/lib/api";
import FadeImage from "./FadeImage";

export default function CuratedSpaces() {
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    const loadCurated = () => {
      api
        .get<Category[]>("/api/categories")
        .then((items) => {
          let profileObj = null;
          try {
            const raw = localStorage.getItem("style-profile");
            if (raw) profileObj = JSON.parse(raw);
          } catch (e) {}

          if (profileObj && Array.isArray(profileObj.categories) && profileObj.categories.length > 0) {
            const profileCategoriesLower = profileObj.categories.map((c: string) => c.toLowerCase());
            const matched = items
              .filter((cat) => profileCategoriesLower.includes(cat.name.toLowerCase()))
              .sort((a, b) => {
                const indexA = profileCategoriesLower.indexOf(a.name.toLowerCase());
                const indexB = profileCategoriesLower.indexOf(b.name.toLowerCase());
                return indexA - indexB;
              });
            const remaining = items.filter(
              (cat) => !profileCategoriesLower.includes(cat.name.toLowerCase())
            );
            const combined = [...matched, ...remaining].slice(0, 3);
            setCategories(combined);
            return;
          }
          setCategories(items.slice(0, 3));
        })
        .catch(() => setCategories([]));
    };

    loadCurated();
    window.addEventListener("style-profile-changed", loadCurated);
    return () => {
      window.removeEventListener("style-profile-changed", loadCurated);
    };
  }, []);

  if (categories.length === 0) return null;

  return (
    <section className="mx-auto max-w-6xl px-6 py-16">
      <p className="mb-1 text-[10px] font-medium uppercase tracking-widest text-slate-400">
        Collections
      </p>
      <h2 className="mb-1 text-[22px] font-medium text-slate-950 dark:text-white">
        Curated Spaces
      </h2>
      <p className="mb-8 text-[13px] text-slate-500">
        Browse by intelligent categories
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {categories.map((item) => (
          <Link
            key={item.id}
            href={`/products?category=${encodeURIComponent(item.name)}`}
            style={{ textDecoration: "none" }}
            className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-0.5 hover:border-slate-400 dark:border-slate-800 dark:bg-slate-950 dark:hover:border-slate-600"
          >
            <div className="relative h-[220px] overflow-hidden bg-slate-50 dark:bg-slate-900">
              <FadeImage
                src={item.image || categoryImage(item.name)}
                alt={item.name}
                fill
                className="object-cover transition duration-300 group-hover:scale-105"
                sizes="(max-width: 768px) 100vw, 33vw"
              />
            </div>
            <div className="p-4">
              <h3 className="mb-1 text-[14px] font-medium text-slate-950 dark:text-white">
                {item.name}
              </h3>
              <p className="text-[12px] text-slate-500">
                {item.description || `Browse our ${item.name} collection`}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
