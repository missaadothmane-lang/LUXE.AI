"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import LoadingOverlay from "@/components/LoadingOverlay";
import PageLoader from "@/components/PageLoader";
import Toast from "@/components/Toast";
import { apiFetch, money, type CartItem, type ShippingSettings } from "@/lib/api";

export default function CartPage() {
  const router = useRouter();
  const [items, setItems] = useState<CartItem[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [shippingFee, setShippingFee] = useState(0);

  const refreshCart = () =>
    apiFetch<CartItem[]>("/cart").then((cartItems) => {
      setItems(cartItems);
      window.dispatchEvent(new Event("cart-changed"));
      return cartItems;
    });

  const loadCart = async () => {
    setInitialLoading(true);
    try {
      const [cartItems, shippingSettings] = await Promise.allSettled([
        apiFetch<CartItem[]>("/cart"),
        apiFetch<ShippingSettings>("/api/settings/shipping"),
      ]);
      if (cartItems.status === "rejected") {
        setError("Please login to view your cart.");
        setItems([]);
        setShippingFee(0);
        return;
      }
      setItems(cartItems.value);
      if (shippingSettings.status === "fulfilled") {
        setShippingFee(shippingSettings.value.shipping_fee);
        setError("");
      } else {
        setShippingFee(0);
        setError("Could not load the shipping fee.");
      }
    } catch {
      setError("Could not load your cart.");
      setItems([]);
      setShippingFee(0);
    } finally {
      setInitialLoading(false);
    }
  };

  useEffect(() => {
    void loadCart();
  }, []);

  const subtotal = useMemo(
    () =>
      items.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [items],
  );
  const total = subtotal + shippingFee;

  const updateQuantity = async (cartItemId: number, quantity: number) => {
    if (quantity <= 0) {
      await removeItem(cartItemId);
      return;
    }
    try {
      setUpdating(true);
      await apiFetch(`/cart/${cartItemId}`, {
        method: "PATCH",
        body: JSON.stringify({ quantity }),
      });
      await refreshCart();
      setToast("Quantity updated");
    } catch {
      setError("Could not update quantity");
    } finally {
      setUpdating(false);
    }
  };

  const removeItem = async (cartItemId: number) => {
    try {
      setUpdating(true);
      await apiFetch(`/cart/${cartItemId}`, { method: "DELETE" });
      await refreshCart();
      setToast("Item removed from cart");
    } catch {
      setError("Could not remove item");
    } finally {
      setUpdating(false);
    }
  };

  if (initialLoading) {
    return <PageLoader message="Loading your cart..." />;
  }

  if (error && items.length === 0) {
    return (
      <main>
        <div className="container py-5">
          <div className="alert alert-warning">{error}</div>
          <Link href="/auth/login?next=/cart" className="btn btn-dark">
            Login to Continue
          </Link>
        </div>
      </main>
    );
  }

  return (
    <>
      <LoadingOverlay
        visible={updating}
        message="Updating cart..."
        submessage="Just a moment"
      />
      <main className="page-fade-in">
        <div className="container py-5">
          {error && <div className="alert alert-warning">{error}</div>}

          {items.length === 0 ? (
            <div className="text-center py-5">
              <p className="text-muted mb-4">Your cart is empty</p>
              <Link href="/products" className="btn btn-dark">
                Continue Shopping
              </Link>
            </div>
          ) : (
            <div className="row g-4">
              <div className="col-lg-8">
                <div className="table-responsive">
                  <table className="table align-middle">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th className="text-end">Price</th>
                        <th className="text-center">Qty</th>
                        <th className="text-end">Total</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <Link
                              href={`/products/${item.product.id}`}
                              className="text-decoration-none text-dark"
                            >
                              <div className="d-flex align-items-center gap-2">
                                <Image
                                  src={item.product.image}
                                  alt={item.product.name}
                                  width={50}
                                  height={50}
                                  className="rounded"
                                />
                                <div>
                                  <p className="mb-0 fw-bold">
                                    {item.product.name}
                                  </p>
                                  <p className="mb-0 small text-muted">
                                    {item.product.category}
                                  </p>
                                </div>
                              </div>
                            </Link>
                          </td>
                          <td className="text-end">
                            {money(item.product.price)}
                          </td>
                          <td>
                            <div
                              className="input-group input-group-sm"
                              style={{ maxWidth: "100px" }}
                            >
                              <button
                                className="btn btn-outline-secondary"
                                disabled={updating}
                                onClick={() =>
                                  updateQuantity(item.id, item.quantity - 1)
                                }
                              >
                                −
                              </button>
                              <input
                                type="text"
                                className="form-control text-center"
                                value={item.quantity}
                                readOnly
                              />
                              <button
                                className="btn btn-outline-secondary"
                                disabled={updating}
                                onClick={() =>
                                  updateQuantity(item.id, item.quantity + 1)
                                }
                              >
                                +
                              </button>
                            </div>
                          </td>
                          <td className="text-end fw-bold">
                            {money(item.product.price * item.quantity)}
                          </td>
                          <td>
                            <button
                              className="btn btn-sm btn-outline-danger"
                              disabled={updating}
                              onClick={() => removeItem(item.id)}
                            >
                              ✕
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="col-lg-4">
                <div className="card border-0 shadow-sm">
                  <div className="card-body">
                    <h5 className="card-title fw-bold mb-3">Order Summary</h5>
                    <div className="d-flex justify-content-between mb-2">
                      <span>Subtotal</span>
                      <span>{money(subtotal)}</span>
                    </div>
                    <div className="d-flex justify-content-between mb-2">
                      <span>Shipping</span>
                      <span>{shippingFee > 0 ? money(shippingFee) : "Free"}</span>
                    </div>
                    <hr />
                    <div className="d-flex justify-content-between fw-bold mb-3">
                      <span>Total</span>
                      <span>{money(total)}</span>
                    </div>
                    <Link
                      href="/checkout"
                      className="btn btn-dark w-100"
                      onClick={() => router.prefetch("/checkout")}
                    >
                      Proceed to Checkout
                    </Link>
                    <Link
                      href="/products"
                      className="btn btn-outline-dark w-100 mt-2"
                    >
                      Continue Shopping
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
        {toast && <Toast message={toast} onClose={() => setToast("")} />}
      </main>
    </>
  );
}
