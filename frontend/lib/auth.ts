import { create } from "zustand";
import type { User } from "./api";

export function getCookie(name: string): string | null {
  if (typeof document === "undefined") {
    return null;
  }
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) {
    return parts.pop()?.split(";").shift() ?? null;
  }
  return null;
}

interface AuthState {
  user: User | null;
  token: string | null;
  initialized: boolean;
  setSession: (token: string, user: User) => void;
  clearSession: () => void;
  initialize: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  initialized: false,
  setSession: (token, user) => {
    document.cookie = `token=${token}; path=/; max-age=86400; samesite=lax`;
    document.cookie = `role=${user.role}; path=/; max-age=86400; samesite=lax`;
    document.cookie = `user=${encodeURIComponent(JSON.stringify(user))}; path=/; max-age=86400; samesite=lax`;
    set({ token, user, initialized: true });
    window.dispatchEvent(new Event("auth-changed"));
  },
  clearSession: () => {
    document.cookie = "token=; path=/; max-age=0; samesite=lax";
    document.cookie = "role=; path=/; max-age=0; samesite=lax";
    document.cookie = "user=; path=/; max-age=0; samesite=lax";
    set({ token: null, user: null, initialized: true });
    window.dispatchEvent(new Event("auth-changed"));
  },
  initialize: () => {
    if (typeof window === "undefined") return;
    const token = getCookie("token");
    const rawUser = getCookie("user");
    let user: User | null = null;
    if (rawUser) {
      try {
        user = JSON.parse(decodeURIComponent(rawUser)) as User;
      } catch {}
    }
    set({ token, user, initialized: true });
  },
}));

export function saveSession(token: string, user: User): void {
  useAuthStore.getState().setSession(token, user);
}

export function getStoredUser(): User | null {
  if (useAuthStore.getState().initialized) {
    return useAuthStore.getState().user;
  }
  const raw = getCookie("user");
  if (raw) {
    try {
      return JSON.parse(decodeURIComponent(raw)) as User;
    } catch {}
  }
  return null;
}

export function logout(): void {
  useAuthStore.getState().clearSession();
}
