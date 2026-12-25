"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, type User } from "@/lib/api";
import { getStoredUser, saveSession } from "@/lib/auth";

type AuthResponse = { access_token: string; user: User };

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-[13px] text-slate-950 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-slate-500 dark:focus:ring-slate-800";

export default function Register() {
  const router = useRouter();
  const [user, setUser] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (getStoredUser()) router.replace("/");
  }, [router]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await apiFetch<AuthResponse>("/auth/register", {
        method: "POST",
        body: JSON.stringify(user),
      });
      saveSession(data.access_token, data.user);
      
      const params = new URLSearchParams(window.location.search);
      const nextUrl = params.get("next") || "/";
      router.replace(nextUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Register failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-[calc(100vh-60px)] items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="mb-1 text-[10px] font-medium uppercase tracking-widest text-slate-400">
            Get started
          </p>
          <h1 className="text-[22px] font-medium text-slate-950 dark:text-white">
            Create your account
          </h1>
        </div>

        <div className="rounded-2xl border border-slate-200 p-6 dark:border-slate-800">
          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-[12px] text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-400">
              {error}
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-3">
            <input
              type="text"
              className={inputClass}
              placeholder="Full name"
              value={user.name}
              onChange={(e) => setUser({ ...user, name: e.target.value })}
              required
            />
            <input
              type="email"
              className={inputClass}
              placeholder="Email"
              value={user.email}
              onChange={(e) => setUser({ ...user, email: e.target.value })}
              required
            />
            <input
              type="password"
              className={inputClass}
              placeholder="Password"
              value={user.password}
              onChange={(e) => setUser({ ...user, password: e.target.value })}
              required
            />
            <button
              type="submit"
              disabled={loading}
              className="mt-1 w-full rounded-lg bg-slate-950 py-2.5 text-[13px] font-medium text-white transition hover:bg-slate-800 disabled:opacity-60 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
            >
              {loading ? "Creating account..." : "Create account"}
            </button>
          </form>
        </div>

        <p className="mt-4 text-center text-[13px] text-slate-500">
          Already registered?{" "}
          <Link
            href="/auth/login"
            style={{ textDecoration: "none" }}
            className="font-medium text-slate-950 transition hover:opacity-70 dark:text-white"
          >
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}