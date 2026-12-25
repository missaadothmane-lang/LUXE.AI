"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore, useState, type FormEvent } from "react";
import { Search, ShoppingBag, Heart, User } from "lucide-react";

import { logout, getCookie, useAuthStore } from "@/lib/auth";
import { apiFetch, type Category, type Product, type User as UserType, type CartItem } from "@/lib/api";
import WishlistPopup from "@/components/WishlistPopup";
import { getWishlistSnapshot } from "@/lib/wishlist";
import { isVisibleProductCategory } from "@/lib/categories";

function subscribeToWishlistChanges(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("wishlist-changed", callback);
  window.addEventListener("auth-changed", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("wishlist-changed", callback);
    window.removeEventListener("auth-changed", callback);
  };
}

export default function Navbar() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const isAdmin = user?.role?.toUpperCase() === "ADMIN";

  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchCategory, setSearchCategory] = useState("All Products");
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const searchRef = useRef<HTMLFormElement>(null);
  const wishlistSnapshot = useSyncExternalStore(
    subscribeToWishlistChanges,
    getWishlistSnapshot,
    () => "[]",
  );
  const wishlistCount = useMemo(
    () => JSON.parse(wishlistSnapshot || "[]").length,
    [wishlistSnapshot],
  );

  const [cartCount, setCartCount] = useState(0);

  const fetchCartCount = useCallback(() => {
    const token = typeof window !== "undefined" ? getCookie("token") : null;
    if (!token) {
      setCartCount(0);
      return;
    }
    apiFetch<CartItem[]>("/cart")
      .then((items) => {
        const count = items.reduce((sum, item) => sum + item.quantity, 0);
        setCartCount(count);
      })
      .catch(() => {
        setCartCount(0);
      });
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      fetchCartCount();
    }, 0);
    window.addEventListener("cart-changed", fetchCartCount);
    window.addEventListener("auth-changed", fetchCartCount);
    return () => {
      clearTimeout(t);
      window.removeEventListener("cart-changed", fetchCartCount);
      window.removeEventListener("auth-changed", fetchCartCount);
    };
  }, [fetchCartCount]);

  const [searchMatches, setSearchMatches] = useState<Product[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);

  const trimmedNeedle = searchQuery.trim();
  const [prevTrimmedNeedle, setPrevTrimmedNeedle] = useState(trimmedNeedle);
  if (trimmedNeedle !== prevTrimmedNeedle) {
    setPrevTrimmedNeedle(trimmedNeedle);
    if (!trimmedNeedle) {
      setSearchMatches([]);
      setSearchLoading(false);
    } else {
      setSearchLoading(true);
    }
  }

  useEffect(() => {
    const needle = searchQuery.trim();
    if (!needle) return;

    const delayDebounce = setTimeout(() => {
      let profileObj = null;
      try {
        const raw = localStorage.getItem("style-profile");
        if (raw) profileObj = JSON.parse(raw);
      } catch {}

      apiFetch<Product[]>("/api/ai/search", {
        method: "POST",
        body: JSON.stringify({ q: needle, profile: profileObj }),
      })
        .then((res) => {
          const filtered = res.filter(
            (p) => isVisibleProductCategory(p.category) &&
              (searchCategory === "All Products" || p.category === searchCategory)
          );
          setSearchMatches(filtered.slice(0, 6));
        })
        .catch(() => {
          const filtered = products.filter((product) => {
            const matchesCategory =
              searchCategory === "All Products" || product.category === searchCategory;
            const matchesText = `${product.name} ${product.category} ${product.description}`
              .toLowerCase()
              .includes(needle.toLowerCase());
            return matchesCategory && matchesText;
          });
          setSearchMatches(filtered.slice(0, 6));
        })
        .finally(() => {
          setSearchLoading(false);
        });
    }, 300);

    return () => clearTimeout(delayDebounce);
  }, [searchQuery, searchCategory, products]);

  useEffect(() => {
    apiFetch<Product[]>("/products")
      .then((items) => setProducts(items.filter((product) => isVisibleProductCategory(product.category))))
      .catch(() => setProducts([]));
    apiFetch<Category[]>("/api/categories")
      .then((items) => setCategories(items.filter((category) => isVisibleProductCategory(category.name))))
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    if (!searchOpen) return;

    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!searchRef.current?.contains(event.target as Node)) {
        setSearchOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSearchOpen(false);
      }
    };

    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [searchOpen]);

  const handleLogout = () => {
    logout();
    window.location.href = "/";
  };

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    const trimmedQuery = searchQuery.trim();
    if (trimmedQuery) params.set("q", trimmedQuery);
    if (searchCategory !== "Products") params.set("category", searchCategory);
    setSearchOpen(false);
    router.push(`/products${params.toString() ? `?${params.toString()}` : ""}`);
  };

  const navLinks = [
    { href: "/", label: "Home" },
    { href: "/products", label: "Products" },
    { href: "/style-quiz", label: "Style Quiz" },
    { href: "/virtual-store", label: "🏪 Store 3D" },
    { href: "/contact", label: "Contact" },
    ...(isAdmin ? [{ href: "/admin", label: "Admin" }] : []),
  ];

  return (
    <>
      <nav className="sticky top-0 z-40 flex h-[60px] items-center justify-between border-b border-slate-200 bg-white/90 px-6 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-950/90">
        {/* Left — brand + links */}
        <div className="flex items-center gap-7">
          <Link
            href="/"
            style={{ textDecoration: "none" }}
            className="text-[15px] font-medium tracking-[0.12em] text-slate-950 dark:text-white"
          >
            LUXE.AI
          </Link>

          <ul className="hidden md:flex items-center gap-1 list-none m-0 p-0">
            {navLinks.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  style={{ textDecoration: "none" }}
                  className="rounded-lg px-3 py-1.5 text-[13px] text-slate-500 transition hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Right — search + actions */}
        <div className="flex items-center gap-2">
          {/* Search */}
          <form className="relative hidden sm:block" onSubmit={submitSearch} ref={searchRef}>
            <div className="flex h-[34px] min-w-[340px] items-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 text-[13px] text-slate-500 transition focus-within:border-slate-400 focus-within:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:focus-within:border-slate-500">
              <select
                className="h-full max-w-[130px] border-0 border-r border-slate-200 bg-transparent px-2 text-[12px] text-slate-600 outline-none dark:border-slate-700 dark:text-slate-300"
                value={searchCategory}
                onChange={(event) => setSearchCategory(event.target.value)}
                aria-label="Search category"
              >
                <option value="All Products">All Products</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.name}>
                    {category.name}
                  </option>
                ))}
              </select>
              <Search className="ml-2 h-3.5 w-3.5 shrink-0 text-slate-400" />
              <input
                className="h-full min-w-0 flex-1 bg-transparent px-2 text-[13px] text-slate-950 outline-none placeholder:text-slate-400 dark:text-white"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(event) => {
                  setSearchQuery(event.target.value);
                  setSearchOpen(true);
                }}
                onFocus={() => setSearchOpen(true)}
              />
            </div>
            {searchOpen && searchQuery.trim() && (
              <div className="absolute right-0 top-10 z-50 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
                {searchLoading ? (
                  <div className="px-3 py-3 text-[13px] text-slate-400 dark:text-slate-500">
                    Searching...
                  </div>
                ) : searchMatches.length > 0 ? (
                  <>
                    {searchMatches.map((product) => (
                      <Link
                        key={product.id}
                        href={`/products/${product.id}`}
                        className="flex items-center gap-3 border-b border-slate-100 px-3 py-2.5 text-[13px] [text-decoration:none] transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
                        onClick={() => setSearchOpen(false)}
                      >
                        <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
                          <Image
                            src={product.image}
                            alt={product.name}
                            fill
                            sizes="44px"
                            className="object-contain p-1"
                          />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium text-slate-950 dark:text-white">
                            {product.name}
                          </span>
                          <span className="block truncate text-[11px] text-slate-400">
                            {product.category}
                          </span>
                        </span>
                      </Link>
                    ))}
                    <button
                      type="submit"
                      className="block w-full px-3 py-2.5 text-left text-[12px] font-medium text-slate-600 transition hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      Search all products for {searchQuery.trim()}
                    </button>
                  </>
                ) : (
                  <button
                    type="submit"
                    className="block w-full px-3 py-3 text-left text-[13px] text-slate-500 transition hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800"
                  >
                    No quick matches. Search all products.
                  </button>
                )}
              </div>
            )}
          </form>

          <div className="mx-1 h-5 w-px bg-slate-200 dark:bg-slate-700" />

          {/* Cart */}
          <Link
            href="/cart"
            style={{ textDecoration: "none" }}
            aria-label="Cart"
            className="relative flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <ShoppingBag className="h-4 w-4" />
            {cartCount > 0 && (
              <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-slate-950 text-[9px] font-medium text-white dark:bg-white dark:text-slate-955">
                {cartCount}
              </span>
            )}
          </Link>

          {/* Wishlist */}
          <button
            onClick={() => setWishlistOpen(true)}
            aria-label="Wishlist"
            className="relative flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <Heart className="h-4 w-4" />
            {wishlistCount > 0 && (
              <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-medium text-white">
                {wishlistCount}
              </span>
            )}
          </button>

          {/* Profile */}
          <Link
            href={user ? "/profile" : "/auth/login"}
            style={{ textDecoration: "none" }}
            aria-label="Profile"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <User className="h-4 w-4" />
          </Link>

          <div className="mx-1 h-5 w-px bg-slate-200 dark:bg-slate-700" />

          {/* Auth */}
          {user ? (
            <button
              onClick={handleLogout}
              className="h-8 rounded-lg border border-slate-200 px-3 text-[12px] font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Logout
            </button>
          ) : (
            <Link
              href="/auth/login"
              style={{ textDecoration: "none" }}
              className="flex h-8 items-center rounded-lg bg-slate-950 px-3 text-[12px] font-medium text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-955 dark:hover:bg-slate-100"
            >
              Login
            </Link>
          )}

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle menu"
            type="button"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-955 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white md:hidden"
          >
            {mobileMenuOpen ? (
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>
      </nav>

      {mobileMenuOpen && (
        <div className="border-b border-slate-200 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-950 md:hidden animate-in slide-in-from-top-5 duration-200">
          <ul className="flex flex-col gap-2 list-none m-0 p-0">
            {navLinks.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={() => setMobileMenuOpen(false)}
                  style={{ textDecoration: "none" }}
                  className="block rounded-lg px-3 py-2 text-[13px] text-slate-500 transition hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          
          <form className="mt-4 relative" onSubmit={submitSearch}>
            <div className="flex h-[36px] w-full items-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 text-[13px] text-slate-500 dark:border-slate-700 dark:bg-slate-800">
              <Search className="ml-3 h-4 w-4 shrink-0 text-slate-400" />
              <input
                className="h-full min-w-0 flex-1 bg-transparent px-2 text-[13px] text-slate-955 outline-none placeholder:text-slate-400 dark:text-white"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(event) => {
                  setSearchQuery(event.target.value);
                }}
              />
            </div>
          </form>
        </div>
      )}

      <WishlistPopup open={wishlistOpen} onClose={() => setWishlistOpen(false)} />
    </>
  );
}
