"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { apiFetch, money, type Order } from "@/lib/api";

const statuses = ["Processing", "Paid", "Shipped", "Delivered", "Cancelled"];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");

  const loadOrders = () =>
    apiFetch<Order[]>("/orders")
      .then(setOrders)
      .catch(() => setOrders([]));

  useEffect(() => {
    loadOrders();
  }, []);

  const updateStatus = async (order: Order, status: string) => {
    setError("");
    try {
      await apiFetch<Order>(`/orders/${order.id}`, {
        method: "PUT",
        body: JSON.stringify({ status }),
      });
      await loadOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Order update failed");
    }
  };

  const deleteOrder = async (orderId: number) => {
    if (!window.confirm("Delete this order?")) return;
    await apiFetch(`/orders/${orderId}`, { method: "DELETE" });
    await loadOrders();
  };

  return (
    <main className="container-fluid py-5">
      <div className="d-flex flex-column flex-lg-row justify-content-between gap-3 mb-4">
        <div>
          <Link href="/admin" className="text-muted text-decoration-none">
            Back to dashboard
          </Link>
          <h1 className="fw-bold mt-3 mb-0">Orders CRUD</h1>
        </div>
        <div className="d-flex gap-2 align-self-start">
          <Link className="btn btn-outline-dark" href="/admin/products">
            Products
          </Link>
          <Link className="btn btn-outline-dark" href="/admin/users">
            Users
          </Link>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="table-responsive">
        <table className="table align-middle">
          <thead>
            <tr>
              <th>Order</th>
              <th>Customer</th>
              <th>Email</th>
              <th>Address</th>
              <th>Status</th>
              <th>Total</th>
              <th className="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td>#{order.id}</td>
                <td>{order.customer_name}</td>
                <td>{order.email}</td>
                <td>
                  {order.address}, {order.city}
                </td>
                <td>
                  <select
                    className="form-select form-select-sm"
                    value={order.status}
                    onChange={(e) => updateStatus(order, e.target.value)}
                  >
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </td>
                <td>{money(order.total_price ?? order.total ?? 0)}</td>
                <td className="text-end">
                  <button
                    className="btn btn-sm btn-outline-danger"
                    onClick={() => deleteOrder(order.id)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr>
                <td colSpan={7} className="text-muted">
                  No orders yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}
