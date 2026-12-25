import { api, type Product, type User } from "@/lib/api";

let pending = Promise.resolve();
function syncWishlist(items: Product[]) {
  const uid = getStoredUser()?.id;
  if (!uid) return;
  const ids = items.map((item) => item.id);
  pending = pending.then(async () => {
    if (getStoredUser()?.id === uid) await api.put("/api/wishlist", { ids });
  }).catch(() => console.warn("Favoris conservés localement, synchronisation indisponible."));
}
import { getStoredUser } from "./auth";

const LEGACY_WISHLIST_KEY = "wishlist";
const GUEST_WISHLIST_KEY = "wishlist:guest";
const USER_WISHLIST_PREFIX = "wishlist:user:";

export function getWishlistStorageKey(user: User | null = getStoredUser()): string {
  return user?.id ? `${USER_WISHLIST_PREFIX}${user.id}` : GUEST_WISHLIST_KEY;
}

export function getWishlistSnapshot(): string {
  if (typeof window === "undefined") {
    return "[]";
  }

  const key = getWishlistStorageKey();
  return (
    localStorage.getItem(key) ??
    (key === GUEST_WISHLIST_KEY ? localStorage.getItem(LEGACY_WISHLIST_KEY) : null) ??
    "[]"
  );
}

export function readWishlist(): Product[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    return JSON.parse(getWishlistSnapshot()) as Product[];
  } catch {
    return [];
  }
}

export function writeWishlist(items: Product[]): void {
  const key = getWishlistStorageKey();
  localStorage.setItem(key, JSON.stringify(items));
  syncWishlist(items);
  if (key === GUEST_WISHLIST_KEY) {
    localStorage.removeItem(LEGACY_WISHLIST_KEY);
  }
  window.dispatchEvent(new Event("wishlist-changed"));
}

export function addWishlistItem(product: Product): boolean {
  const current = readWishlist();
  if (current.some((item) => item.id === product.id)) {
    return false;
  }

  writeWishlist([...current, product]);
  return true;
}

export function removeWishlistItem(productId: number): Product[] {
  const next = readWishlist().filter((item) => item.id !== productId);
  writeWishlist(next);
  return next;
}

export function clearWishlist(): void {
  const key = getWishlistStorageKey();
  localStorage.removeItem(key);
  syncWishlist([]);
  if (key === GUEST_WISHLIST_KEY) {
    localStorage.removeItem(LEGACY_WISHLIST_KEY);
  }
  window.dispatchEvent(new Event("wishlist-changed"));
}
