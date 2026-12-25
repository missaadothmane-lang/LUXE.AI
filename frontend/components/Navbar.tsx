"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, Suspense } from "react";

import { Bell, LayoutDashboard, Moon, Package, Search, Settings, ShoppingCart, Sun, Tag, Users } from "@/components/icons";
import { api, apiFetch, type User, type Notification, type NotificationType, type GlobalSearchResult, money } from "@/lib/api";
import { logout } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { Mail, Star, AlertTriangle, Trash2, User as UserIcon, Sparkles } from "lucide-react";

type NavbarProps = {
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
  onMenuClick?: () => void;
};

const navItems = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, activePaths: ["/admin", "/dashboard"] },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { href: "/admin/categories", label: "Categories", icon: Tag },
  { href: "/admin/reviews", label: "Reviews", icon: Bell },
  { href: "/admin/contacts", label: "Contacts", icon: Users },
  { href: "/admin/quiz", label: "Quiz AI", icon: Sparkles },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

const pageMeta = [
  { paths: ["/admin", "/dashboard"], title: "Dashboard", subtitle: "Business overview", search: "Search dashboard..." },
  { paths: ["/admin/users", "/users"], title: "Users", subtitle: "Customer and admin accounts", search: "Search users..." },
  { paths: ["/admin/products"], title: "Products", subtitle: "Catalog, stock, and product media", search: "Search products..." },
  { paths: ["/admin/orders", "/orders"], title: "Orders", subtitle: "Fulfillment and payment status", search: "Search orders..." },
  { paths: ["/admin/categories"], title: "Categories", subtitle: "Product taxonomy", search: "Search categories..." },
  { paths: ["/admin/reviews"], title: "Reviews", subtitle: "Customer moderation queue", search: "Search reviews..." },
  { paths: ["/admin/contacts"], title: "Contacts", subtitle: "Customer contact messages", search: "Search contacts..." },
  { paths: ["/admin/quiz"], title: "Quiz AI", subtitle: "Style quiz customization and AI configurations", search: "Search quiz..." },
  { paths: ["/admin/settings", "/settings"], title: "Settings", subtitle: "Store configuration", search: "Search settings..." },
];

// ── Fix 1: typed search result item (replaces `any` on handleResultClick) ──
type SearchResultItem = {
  id: number | string;
  name?: string;
  email?: string | null;
};

function getInitials(user: User | null) {
  const source = user?.name || user?.email || "Admin";
  return (
    source
      .split(/\s|@/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "A"
  );
}

function HeaderSearchInput({ placeholder }: { placeholder: string }) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const [val, setVal] = useState(() =>
    searchParams ? (searchParams.get("search") ?? "") : ""
  );

  const [searchOpen, setSearchOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<GlobalSearchResult | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  // Sync val and search states with searchParams during render
  const searchParamVal = searchParams ? (searchParams.get("search") ?? "") : "";
  const [prevSearchParamVal, setPrevSearchParamVal] = useState(searchParamVal);
  if (searchParamVal !== prevSearchParamVal) {
    setPrevSearchParamVal(searchParamVal);
    setVal(searchParamVal);
    if (searchParamVal.trim().length < 2) {
      setResults(null);
      setLoading(false);
    } else {
      setLoading(true);
    }
  }

  const trimmed = val.trim();
  const isTooShort = trimmed.length < 2;

  // Sync isTooShort state adjustments during render
  const [prevIsTooShort, setPrevIsTooShort] = useState(isTooShort);
  if (isTooShort !== prevIsTooShort) {
    setPrevIsTooShort(isTooShort);
    if (isTooShort) {
      setResults(null);
      setLoading(false);
    }
  }

  // ── Effect 2: debounced search fetch when query is long enough ──
  useEffect(() => {
    if (isTooShort) return;

    const delayDebounceFn = setTimeout(() => {
      apiFetch<GlobalSearchResult>(`/search/global?q=${encodeURIComponent(trimmed)}`)
        .then((data) => {
          setResults(data);
        })
        .catch((err) => {
          console.error("Error fetching global search results:", err);
          setResults(null);
        })
        .finally(() => {
          setLoading(false);
        });
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [trimmed, isTooShort]);

  useEffect(() => {
    if (!searchOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [searchOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSearchOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [searchOpen]);

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const term = e.target.value;
    setVal(term);
    setSearchOpen(true);
    if (term.trim().length < 2) {
      setResults(null);
      setLoading(false);
    } else {
      setLoading(true);
    }

    const params = new URLSearchParams(searchParams ? searchParams.toString() : "");
    if (term) {
      params.set("search", term);
    } else {
      params.delete("search");
    }
    router.replace(`${pathname}?${params.toString()}`);
  };

  // ── Fix 3: replace `any` with typed SearchResultItem ──
  const handleResultClick = (
    type: "product" | "user" | "order",
    item: SearchResultItem
  ) => {
    setSearchOpen(false);
    if (type === "product") {
      router.push(`/admin/products?search=${encodeURIComponent(String(item.name ?? ""))}`);
    } else if (type === "user") {
      router.push(`/admin/users?search=${encodeURIComponent(String(item.name ?? ""))}`);
    } else if (type === "order") {
      router.push(`/admin/orders?search=${encodeURIComponent("#" + String(item.id))}`);
    }
  };

  const hasResults =
    results &&
    (results.products.length > 0 ||
      results.users.length > 0 ||
      results.orders.length > 0);

  return (
    <div className="relative w-full" ref={containerRef}>
      <input
        className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:bg-white dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:focus:border-slate-600"
        placeholder={placeholder}
        value={val}
        onChange={onChange}
        onFocus={() => setSearchOpen(true)}
      />
      {searchOpen && val.trim().length >= 2 && (
        <div className="absolute left-0 right-0 mt-2 z-50 max-h-[480px] overflow-y-auto rounded-xl border border-slate-200 bg-white/95 backdrop-blur-md p-2 shadow-2xl dark:border-slate-800 dark:bg-slate-950/95">
          {loading && (
            <div className="flex items-center justify-center py-6 text-xs text-slate-400 dark:text-slate-500">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-600 dark:border-slate-700 dark:border-t-slate-400 mr-2" />
              Searching database...
            </div>
          )}

          {!loading && !hasResults && (
            <div className="py-8 text-center text-xs text-slate-400 dark:text-slate-500">
              No results found for &ldquo;{val}&rdquo;
            </div>
          )}

          {!loading && results && (
            <div className="space-y-3">
              {/* Products Section */}
              {results.products.length > 0 && (
                <div>
                  <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Products
                  </div>
                  <div className="mt-1 space-y-0.5">
                    {results.products.map((product) => (
                      <button
                        key={product.id}
                        onClick={() => handleResultClick("product", product)}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-xs transition hover:bg-slate-100 dark:hover:bg-slate-900/60"
                      >
                        <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900">
                          {product.image ? (
                            <Image
                              src={product.image}
                              alt={product.name}
                              fill
                              sizes="40px"
                              className="object-contain p-1"
                            />
                          ) : (
                            <span className="grid h-full w-full place-items-center bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-600">
                              <Package className="h-4 w-4" />
                            </span>
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="font-medium text-slate-950 dark:text-white truncate">
                            {product.name}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {product.category} &bull; {money(product.price)} &bull;{" "}
                            {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Users Section */}
              {results.users.length > 0 && (
                <div>
                  <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Users
                  </div>
                  <div className="mt-1 space-y-0.5">
                    {results.users.map((user) => {
                      const userInitials =
                        user.name
                          .split(/\s|@/)
                          .filter(Boolean)
                          .slice(0, 2)
                          .map((part) => part[0]?.toUpperCase())
                          .join("") || "U";
                      return (
                        <button
                          key={user.id}
                          onClick={() => handleResultClick("user", user)}
                          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-xs transition hover:bg-slate-100 dark:hover:bg-slate-900/60"
                        >
                          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {userInitials}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="font-medium text-slate-950 dark:text-white truncate">
                              {user.name}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate">
                              {user.email}
                            </div>
                          </div>
                          <span
                            className={`rounded-md px-1.5 py-0.5 text-[9px] font-medium uppercase ${
                              user.role?.toUpperCase() === "ADMIN"
                                ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
                                : "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                            }`}
                          >
                            {user.role}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Orders Section */}
              {results.orders.length > 0 && (
                <div>
                  <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Orders
                  </div>
                  <div className="mt-1 space-y-0.5">
                    {results.orders.map((order) => (
                      <button
                        key={order.id}
                        onClick={() => handleResultClick("order", order)}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-xs transition hover:bg-slate-100 dark:hover:bg-slate-900/60"
                      >
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          <ShoppingCart className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="font-medium text-slate-950 dark:text-white truncate">
                            Order #{order.id}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {order.customer_name || order.email || "Guest"} &bull;{" "}
                            {order.total ? money(order.total) : "$0"}
                          </div>
                        </div>
                        <span
                          className={`rounded-md px-1.5 py-0.5 text-[9px] font-medium uppercase ${
                            order.status?.toUpperCase() === "DELIVERED" ||
                            order.status?.toUpperCase() === "COMPLETED"
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                              : order.status?.toUpperCase() === "PENDING"
                              ? "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                              : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                        >
                          {order.status}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function Navbar({ darkMode = false, onToggleDarkMode = () => {}, onMenuClick }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const notificationsDropdownRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = useCallback(() => {
    if (!user || user.role?.toUpperCase() !== "ADMIN") return;
    api
      .get<Notification[]>("/api/admin/notifications")
      .then(setNotifications)
      .catch((err) => console.error("Error fetching notifications:", err));
  }, [user]);

  useEffect(() => {
    if (user && user.role?.toUpperCase() === "ADMIN") {
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 30000);
      return () => clearInterval(interval);
    }
  }, [user, fetchNotifications]);

  useEffect(() => {
    if (!showNotifications) return;
    const closeNotificationsOutside = (event: MouseEvent) => {
      if (!notificationsDropdownRef.current?.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener("mousedown", closeNotificationsOutside);
    return () => document.removeEventListener("mousedown", closeNotificationsOutside);
  }, [showNotifications]);

  const handleMarkAsRead = (id: number) => {
    api
      .post<Notification>(`/api/admin/notifications/${id}/read`)
      .then((updated) => {
        setNotifications((prev) => prev.map((n) => (n.id === id ? updated : n)));
      })
      .catch((err) => console.error(err));
  };

  const handleMarkAllAsRead = () => {
    api
      .post("/api/admin/notifications/read-all")
      .then(() => {
        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      })
      .catch((err) => console.error(err));
  };

  const handleDeleteNotification = (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    api
      .delete(`/api/admin/notifications/${id}`)
      .then(() => {
        setNotifications((prev) => prev.filter((n) => n.id !== id));
      })
      .catch((err) => console.error(err));
  };

  const handleClearAllNotifications = () => {
    api
      .delete("/api/admin/notifications")
      .then(() => {
        setNotifications([]);
      })
      .catch((err) => console.error(err));
  };

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const getRelativeTime = (dateString: string) => {
    try {
      const d = new Date(dateString);
      const now = new Date();
      const diffMs = now.getTime() - d.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      if (diffMins < 1) return "À l'instant";
      if (diffMins < 60) return `Il y a ${diffMins} min`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `Il y a ${diffHours} h`;
      const diffDays = Math.floor(diffHours / 24);
      return `Il y a ${diffDays} j`;
    } catch {
      return "";
    }
  };

  const getNotificationIcon = (type: NotificationType) => {
    switch (type) {
      case "ORDER":
        return {
          icon: <ShoppingCart className="h-4 w-4 text-blue-600 dark:text-blue-400" />,
          bg: "bg-blue-50 dark:bg-blue-950/50 border-blue-100 dark:border-blue-900/50",
        };
      case "STOCK":
        return {
          icon: <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />,
          bg: "bg-amber-50 dark:bg-amber-950/50 border-amber-100 dark:border-amber-900/50",
        };
      case "CONTACT":
        return {
          icon: <Mail className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />,
          bg: "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-100 dark:border-emerald-900/50",
        };
      case "REVIEW":
        return {
          icon: (
            <Star
              className="h-4 w-4 text-yellow-500 dark:text-yellow-400"
              fill="currentColor"
            />
          ),
          bg: "bg-yellow-50 dark:bg-yellow-950/50 border-yellow-100 dark:border-yellow-900/50",
        };
      case "USER":
        return {
          icon: <UserIcon className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />,
          bg: "bg-indigo-50 dark:bg-indigo-950/50 border-indigo-100 dark:border-indigo-900/50",
        };
      default:
        return {
          icon: <Bell className="h-4 w-4 text-slate-500" />,
          bg: "bg-slate-50 dark:bg-slate-900/50 border-slate-100 dark:border-slate-800/50",
        };
    }
  };

  const currentPage = useMemo(() => {
    return (
      pageMeta.find((item) =>
        item.paths.some(
          (path) => pathname === path || pathname.startsWith(`${path}/`)
        )
      ) ?? pageMeta[0]
    );
  }, [pathname]);

  const initials = getInitials(user);

  useEffect(() => {
    apiFetch<User>("/auth/me")
      .then(setUser)
      .catch(() => setUser(null));
  }, []);

  useEffect(() => {
    if (!open) return;

    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!dropdownRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  const handleLogout = () => {
    logout();
    setOpen(false);
    router.push("/auth/login");
  };

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/90 sm:px-6 lg:ml-72">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
          type="button"
          aria-label="Open menu"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <div className="hidden min-w-0 flex-1 md:block">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            {currentPage.subtitle}
          </p>
          <h1 className="mt-1 truncate text-lg font-semibold text-slate-950 dark:text-white">
            {currentPage.title}
          </h1>
        </div>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Suspense
            fallback={
              <input
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm outline-none placeholder:text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-white"
                placeholder={currentPage.search}
                disabled
              />
            }
          >
            <HeaderSearchInput placeholder={currentPage.search} />
          </Suspense>
        </div>

        {/* ── Notifications ── */}
        <div className="relative" ref={notificationsDropdownRef}>
          <button
            className="relative grid h-10 w-10 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            onClick={() => setShowNotifications((v) => !v)}
            type="button"
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white ring-2 ring-white dark:ring-slate-950">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900 z-50">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm text-slate-900 dark:text-white">
                    Notifications
                  </span>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-slate-200 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-400">
                      {unreadCount} nouvelles
                    </span>
                  )}
                </div>
                {notifications.length > 0 && (
                  <button
                    onClick={handleMarkAllAsRead}
                    className="text-[11px] font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition"
                  >
                    Tout marquer comme lu
                  </button>
                )}
              </div>

              {/* List */}
              <div className="max-h-[360px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {notifications.length === 0 ? (
                  <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
                    <div className="grid h-12 w-12 place-items-center rounded-full bg-slate-50 dark:bg-slate-800/50 text-slate-400">
                      <Bell className="h-6 w-6" />
                    </div>
                    <p className="mt-3 text-sm font-medium text-slate-900 dark:text-white">
                      Aucune notification
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Vous serez alerté des événements importants ici.
                    </p>
                  </div>
                ) : (
                  notifications.map((n) => {
                    const { icon, bg } = getNotificationIcon(n.type);
                    return (
                      <div
                        key={n.id}
                        onClick={() => !n.read && handleMarkAsRead(n.id)}
                        className={cn(
                          "group relative flex items-start gap-3 p-4 transition cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40",
                          !n.read && "bg-blue-50/20 dark:bg-blue-950/10"
                        )}
                      >
                        <div
                          className={cn(
                            "grid h-8 w-8 shrink-0 place-items-center rounded-lg border",
                            bg
                          )}
                        >
                          {icon}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p
                              className={cn(
                                "text-xs font-medium text-slate-900 dark:text-white",
                                !n.read && "font-semibold"
                              )}
                            >
                              {n.title}
                            </p>
                            <span className="text-[10px] text-slate-400 shrink-0 mt-0.5">
                              {getRelativeTime(n.created_at)}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-normal break-words">
                            {n.message}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2 self-center opacity-0 group-hover:opacity-100 transition duration-150">
                          <button
                            onClick={(e) => handleDeleteNotification(n.id, e)}
                            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-red-500 dark:hover:bg-slate-800 transition"
                            title="Supprimer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        {!n.read && (
                          <span className="absolute top-1/2 right-3 h-2 w-2 -translate-y-1/2 rounded-full bg-blue-600 dark:bg-blue-500 group-hover:hidden" />
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Footer */}
              {notifications.length > 0 && (
                <div className="border-t border-slate-100 bg-slate-50/50 p-2 text-center dark:border-slate-800 dark:bg-slate-900/50">
                  <button
                    onClick={handleClearAllNotifications}
                    className="text-xs font-medium text-slate-600 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 transition"
                  >
                    Effacer toutes les notifications
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── Dark mode toggle ── */}
        <button
          className="grid h-10 w-10 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          onClick={onToggleDarkMode}
          type="button"
        >
          {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </button>

        {/* ── User menu ── */}
        <div className="relative" ref={dropdownRef}>
          <button
            aria-expanded={open}
            aria-haspopup="menu"
            className="flex h-10 items-center gap-3 rounded-lg border border-slate-200 bg-white px-2 pr-3 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800"
            onClick={() => setOpen((value) => !value)}
            type="button"
          >
            <span className="grid h-7 w-7 place-items-center rounded-md bg-slate-950 text-xs font-semibold text-white dark:bg-white dark:text-slate-950">
              {initials}
            </span>
            <span className="hidden min-w-0 text-left sm:block">
              <span className="block max-w-28 truncate text-sm font-medium text-slate-700 dark:text-slate-200">
                {user?.name ?? "Admin"}
              </span>
              <span className="block text-[11px] font-medium uppercase text-slate-400">
                {user?.role ?? "ADMIN"}
              </span>
            </span>
          </button>
          <div
            className={cn(
              "absolute right-0 mt-2 w-64 overflow-hidden rounded-lg border border-slate-200 bg-white p-1 shadow-xl dark:border-slate-800 dark:bg-slate-900",
              !open && "hidden"
            )}
            role="menu"
          >
            <div className="border-b border-slate-100 px-3 py-3 dark:border-slate-800">
              <p className="truncate text-sm font-semibold text-slate-950 dark:text-white">
                {user?.name ?? "Admin"}
              </p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {user?.email ?? "admin account"}
              </p>
            </div>
            <Link
              className="block rounded-md px-3 py-2 text-sm text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
              href="/profile"
              onClick={() => setOpen(false)}
              role="menuitem"
            >
              Profile
            </Link>
            <Link
              className="block rounded-md px-3 py-2 text-sm text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
              href="/"
              onClick={() => setOpen(false)}
              role="menuitem"
            >
              View store
            </Link>
            <button
              className="w-full rounded-md px-3 py-2 text-left text-sm text-red-600 transition hover:bg-red-50 dark:hover:bg-red-400/10"
              onClick={handleLogout}
              role="menuitem"
              type="button"
            >
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* ── Mobile nav ── */}
      <nav
        className="mt-3 flex gap-2 overflow-x-auto pb-1 lg:hidden"
        aria-label="Dashboard navigation"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const activePaths = item.activePaths ?? [item.href];
          const active = activePaths.some(
            (path) => pathname === path || pathname.startsWith(`${path}/`)
          );

          return (
            <Link
              className={cn(
                "inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-950 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white",
                active &&
                  "border-slate-950 bg-slate-950 text-white hover:bg-slate-950 hover:text-white dark:border-white dark:bg-white dark:text-slate-950 dark:hover:bg-white dark:hover:text-slate-950"
              )}
              href={item.href}
              key={item.href}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}