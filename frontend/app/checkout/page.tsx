"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import LoadingOverlay from "@/components/LoadingOverlay";
import PageLoader from "@/components/PageLoader";
import Toast from "@/components/Toast";
import {
  apiFetch,
  money,
  type CartItem,
  type Order,
  type ShippingSettings,
  type User,
} from "@/lib/api";
import { getStoredUser, saveSession, getCookie } from "@/lib/auth";

type CheckoutPhase = "loading" | "ready" | "submitting" | "success" | "error";

function shippingFromUser(user: User | null) {
  return {
    full_name: user?.name ?? "",
    email: user?.email ?? "",
    address: user?.address ?? "",
    city: user?.city ?? "",
  };
}

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-[13px] text-slate-950 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-slate-500 dark:focus:ring-slate-800";

const labelClass =
  "mb-1.5 block text-[12px] font-medium text-slate-600 dark:text-slate-400";

export default function CheckoutPage() {
  const router = useRouter();
  const [items, setItems] = useState<CartItem[]>([]);
  const [phase, setPhase] = useState<CheckoutPhase>("loading");
  const [form, setForm] = useState(() => shippingFromUser(getStoredUser()));
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [shippingFee, setShippingFee] = useState(0);

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [items],
  );
  const total = subtotal + shippingFee;

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      apiFetch<CartItem[]>("/cart"),
      apiFetch<User>("/auth/me"),
      apiFetch<ShippingSettings>("/api/settings/shipping"),
    ])
      .then(([cartItems, user, shippingSettings]) => {
        if (cancelled) return;
        setItems(cartItems);
        setForm(shippingFromUser(user));
        setShippingFee(shippingSettings.shipping_fee);
        if (!cartItems.length) {
          setPhase("error");
          setError("Your cart is empty. Add products before checkout.");
          return;
        }
        setPhase("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setPhase("error");
        setError("Please login to complete your checkout.");
      });
    return () => { cancelled = true; };
  }, []);

  const submitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setPhase("submitting");
    try {
      await apiFetch<Order>("/orders", {
        method: "POST",
        body: JSON.stringify(form),
      });
      const token = getCookie("token");
      const storedUser = getStoredUser();
      if (token && storedUser) {
        saveSession(token, {
          ...storedUser,
          name: form.full_name,
          email: form.email,
          address: form.address,
          city: form.city,
        });
      }
      setPhase("success");
      setToast("Order placed successfully!");
      window.dispatchEvent(new Event("cart-changed"));
      window.setTimeout(() => router.push("/products?checkout=success"), 1600);
    } catch (err) {
      setPhase("ready");
      setError(err instanceof Error ? err.message : "Order placement failed");
    }
  };

  const overlayVisible = phase === "submitting" || phase === "success";
  const overlayMessage = phase === "success" ? "Order confirmed!" : "Processing your order...";
  const overlaySubmessage = phase === "success" ? "Redirecting to products..." : "Please wait a moment";

  if (phase === "loading") return <PageLoader message="Preparing checkout..." />;

  if (phase === "error" && !items.length) {
    return (
      <main className="mx-auto max-w-6xl px-6 py-16">
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300">
          {error}
        </div>
        <div className="flex gap-3">
          <Link
            href="/products"
            style={{ textDecoration: "none" }}
            className="rounded-lg bg-slate-950 px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-950"
          >
            Continue Shopping
          </Link>
          {error.includes("login") && (
            <Link
              href="/auth/login?next=/checkout"
              style={{ textDecoration: "none" }}
              className="rounded-lg border border-slate-200 px-4 py-2.5 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
            >
              Login
            </Link>
          )}
        </div>
      </main>
    );
  }

  return (
    <>
      <LoadingOverlay
        visible={overlayVisible}
        message={overlayMessage}
        submessage={overlaySubmessage}
      />

      <main className="mx-auto max-w-6xl px-6 py-10">
        <p className="mb-1 text-[10px] font-medium uppercase tracking-widest text-slate-400">
          Checkout
        </p>
        <h1 className="mb-8 text-[22px] font-medium text-slate-950 dark:text-white">
          Complete your order
        </h1>

        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
          {/* Shipping form */}
          <div className="rounded-2xl border border-slate-200 p-6 dark:border-slate-800">
            <h2 className="mb-1 text-[15px] font-medium text-slate-950 dark:text-white">
              Shipping Information
            </h2>
            <p className="mb-6 text-[12px] text-slate-500">
              Pre-filled from your account. You can edit before placing the order.
            </p>

            {error && (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-[12px] text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-400">
                {error}
              </div>
            )}

            <form onSubmit={submitOrder} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Full Name</label>
                  <input
                    type="text"
                    className={inputClass}
                    placeholder="Jane Doe"
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    required
                    disabled={overlayVisible}
                  />
                </div>
                <div>
                  <label className={labelClass}>Email</label>
                  <input
                    type="email"
                    className={inputClass}
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    required
                    disabled={overlayVisible}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Address</label>
                <input
                  type="text"
                  className={inputClass}
                  placeholder="123 Main Street"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  required
                  disabled={overlayVisible}
                />
              </div>

              <div>
                <label className={labelClass}>City</label>
                <input
                  type="text"
                  className={inputClass}
                  placeholder="New York"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  required
                  disabled={overlayVisible}
                />
              </div>

              <button
                type="submit"
                disabled={overlayVisible}
                className="mt-2 w-full rounded-lg bg-slate-950 py-2.5 text-[13px] font-medium text-white transition hover:bg-slate-800 disabled:opacity-60 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
              >
                {overlayVisible ? "Processing..." : "Place Order"}
              </button>
            </form>
          </div>

          {/* Order summary */}
          <div className="rounded-2xl border border-slate-200 p-6 dark:border-slate-800">
            <h2 className="mb-5 text-[15px] font-medium text-slate-950 dark:text-white">
              Order Summary
            </h2>

            <div className="mb-5 flex flex-col gap-4">
              {items.map((item) => (
                <div key={item.id} className="flex items-center gap-3">
                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900">
                    <Image
                      src={item.product.image}
                      alt={item.product.name}
                      fill
                      className="object-contain p-1"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-[13px] font-medium text-slate-950 dark:text-white">
                      {item.product.name}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Qty {item.quantity}
                    </p>
                  </div>
                  <span className="text-[13px] font-medium text-slate-950 dark:text-white">
                    {money(item.product.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
              <div className="flex justify-between py-1.5 text-[13px] text-slate-500">
                <span>Subtotal</span>
                <span>{money(subtotal)}</span>
              </div>
              <div className="flex justify-between py-1.5 text-[13px] text-slate-500">
                <span>Shipping</span>
                <span>{shippingFee > 0 ? money(shippingFee) : "Free"}</span>
              </div>
              <div className="mt-2 flex justify-between border-t border-slate-200 pt-3 text-[14px] font-medium text-slate-950 dark:border-slate-800 dark:text-white">
                <span>Total</span>
                <span>{money(total)}</span>
              </div>
            </div>

            <Link
              href="/cart"
              style={{ textDecoration: "none" }}
              className="mt-4 flex w-full items-center justify-center rounded-lg border border-slate-200 py-2.5 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Back to cart
            </Link>
          </div>
        </div>
      </main>

      {toast && <Toast message={toast} onClose={() => setToast("")} />}
    </>
  );
}
