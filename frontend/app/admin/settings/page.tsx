"use client";

import { useEffect, useMemo, useState } from "react";

import { Skeleton } from "@/components/Card";
import Toast from "@/components/Toast";
import { apiFetch, money, type ShippingSettings, type User } from "@/lib/api";

export default function AdminSettingsPage() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoaded, setAuthLoaded] = useState(false);
  const [shippingFee, setShippingFee] = useState("");
  const [savedShippingFee, setSavedShippingFee] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [touched, setTouched] = useState(false);

  const isAdmin = user?.role?.toUpperCase() === "ADMIN";
  const parsedShippingFee = useMemo(() => Number(shippingFee), [shippingFee]);
  const hasInvalidShippingFee =
    shippingFee.trim() === "" ||
    Number.isNaN(parsedShippingFee) ||
    parsedShippingFee < 0;

  useEffect(() => {
    apiFetch<User>("/auth/me")
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setAuthLoaded(true));
  }, []);

  useEffect(() => {
    if (!authLoaded) return;
    if (!isAdmin) { setLoading(false); return; }
    apiFetch<ShippingSettings>("/api/admin/settings/shipping")
      .then((s) => {
        setShippingFee(String(s.shipping_fee));
        setSavedShippingFee(s.shipping_fee);
        setError("");
        setTouched(false);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Unable to load settings"))
      .finally(() => setLoading(false));
  }, [authLoaded, isAdmin]);

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (hasInvalidShippingFee) { setError("Shipping fee must be zero or greater."); return; }
    setSaving(true);
    setError("");
    try {
      const s = await apiFetch<ShippingSettings>("/api/admin/settings/shipping", {
        method: "PUT",
        body: JSON.stringify({ shipping_fee: parsedShippingFee }),
      });
      setSavedShippingFee(s.shipping_fee);
      setShippingFee(String(s.shipping_fee));
      setToast("Settings saved");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save settings");
    } finally {
      setSaving(false);
    }
  };

  if (!authLoaded || loading) return (
    <div className="space-y-4">
      <Skeleton className="h-20" />
      <Skeleton className="h-56" />
    </div>
  );

  if (!user) return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300">
      Login with an admin account to access settings.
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
      <div className="mb-6">
        <p className="mb-1 text-[10px] font-medium uppercase tracking-widest text-slate-400">
          Admin
        </p>
        <h1 className="text-[22px] font-medium text-slate-950 dark:text-white">
          Settings
        </h1>
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700 dark:border-red-400/30 dark:bg-red-400/10 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        {/* Shipping form */}
        <div className="rounded-2xl border border-slate-200 p-6 dark:border-slate-800">
          <h2 className="mb-1 text-[15px] font-medium text-slate-950 dark:text-white">
            Shipping
          </h2>
          <p className="mb-6 text-[13px] text-slate-500 dark:text-slate-400">
            This fee is added to cart, checkout, and new order totals.
          </p>

          <form onSubmit={saveSettings} className="max-w-xs space-y-4">
            <div>
              <label
                htmlFor="shipping-fee"
                className="mb-1.5 block text-[12px] font-medium text-slate-600 dark:text-slate-400"
              >
                Shipping fee
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-slate-400">
                  $
                </span>
                <input
                  id="shipping-fee"
                  type="number"
                  min="0"
                  step="0.01"
                  value={shippingFee}
                  onBlur={() => setTouched(true)}
                  onChange={(e) => { setShippingFee(e.target.value); setTouched(true); }}
                  className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-7 pr-3 text-[13px] text-slate-950 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-slate-500 dark:focus:ring-slate-800"
                />
              </div>
              {touched && hasInvalidShippingFee && (
                <p className="mt-1.5 text-[12px] text-red-600 dark:text-red-400">
                  Enter a shipping fee of zero or greater.
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={saving || hasInvalidShippingFee}
              className="rounded-lg bg-slate-950 px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
            >
              {saving ? "Saving..." : "Save settings"}
            </button>
          </form>
        </div>

        {/* Current fee card */}
        <div className="rounded-2xl border border-slate-200 p-6 dark:border-slate-800">
          <p className="mb-3 text-[10px] font-medium uppercase tracking-widest text-slate-400">
            Current shipping fee
          </p>
          <p className="text-[32px] font-medium tabular-nums text-slate-950 dark:text-white">
            {savedShippingFee > 0 ? money(savedShippingFee) : "Free"}
          </p>
          <p className="mt-3 text-[13px] leading-relaxed text-slate-500 dark:text-slate-400">
            Customers see this amount in their order summary before checkout.
          </p>
        </div>
      </div>

      {toast && <Toast message={toast} onClose={() => setToast("")} />}
    </div>
  );
}