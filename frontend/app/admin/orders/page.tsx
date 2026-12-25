"use client";

import { useCallback, useEffect, useMemo, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";

import DataTable, { type Column } from "@/components/DataTable";
import Pagination from "@/components/Pagination";
import Modal from "@/components/Modal";
import { api, apiFetch, money, type Order, type User } from "@/lib/api";
import { shortDate, statusClass } from "@/lib/utils";

const statuses = ["PENDING", "PAID", "SHIPPED", "DELIVERED", "CANCELLED"];

function AdminOrdersPageContent() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoaded, setAuthLoaded] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [orderDetailsLoading, setOrderDetailsLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const isAdmin = currentUser?.role?.toUpperCase() === "ADMIN";

  const loadOrders = useCallback(() => {
    if (!isAdmin) return;
    setLoading(true);
    setError("");
    api
      .get<Order[]>("/api/admin/orders?size=100")
      .then(setOrders)
      .catch((err: unknown) => {
        setOrders([]);
        setError(err instanceof Error ? err.message : "Unable to load orders");
      })
      .finally(() => setLoading(false));
  }, [isAdmin]);

  useEffect(() => {
    apiFetch<User>("/auth/me")
      .then(setCurrentUser)
      .catch(() => setCurrentUser(null))
      .finally(() => setAuthLoaded(true));
  }, []);

  useEffect(() => {
    if (!authLoaded) return;
    if (isAdmin) {
      void Promise.resolve().then(loadOrders);
      return;
    }
    void Promise.resolve().then(() => setLoading(false));
  }, [authLoaded, isAdmin, loadOrders]);

  const searchParams = useSearchParams();
  const searchQuery = searchParams ? (searchParams.get("search")?.toLowerCase() || "") : "";

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter]);

  const visibleOrders = useMemo(() => {
    let filtered = orders;
    if (statusFilter !== "ALL") {
      filtered = filtered.filter((order) => order.status?.toUpperCase() === statusFilter);
    }
    if (searchQuery) {
      filtered = filtered.filter((order) => {
        const idMatch = `#${order.id}`.includes(searchQuery) || String(order.id).includes(searchQuery);
        const nameMatch = (order.user?.name ?? order.customer_name ?? "").toLowerCase().includes(searchQuery);
        const emailMatch = (order.email ?? order.user?.email ?? "").toLowerCase().includes(searchQuery);
        const statusMatch = (order.status ?? "").toLowerCase().includes(searchQuery);
        return idMatch || nameMatch || emailMatch || statusMatch;
      });
    }
    return filtered;
  }, [orders, statusFilter, searchQuery]);

  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return visibleOrders.slice(start, start + pageSize);
  }, [visibleOrders, currentPage]);

  const totalPages = Math.ceil(visibleOrders.length / pageSize);

  const updateStatus = async (order: Order, status: string) => {
    setError("");
    try {
      const updatedOrder = await api.put<Order>(`/api/admin/orders/${order.id}/status`, { status });
      if (selectedOrder?.id === order.id) {
        setSelectedOrder(updatedOrder);
      }
      await loadOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Order update failed");
    }
  };

  const openOrderDetails = async (order: Order) => {
    setSelectedOrder(order);
    setOrderDetailsLoading(true);
    setError("");
    try {
      const detail = await api.get<Order>(`/api/admin/orders/${order.id}`);
      setSelectedOrder(detail);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load order details");
    } finally {
      setOrderDetailsLoading(false);
    }
  };

  const cancelOrder = async (order: Order) => {
    if (!window.confirm(`Cancel order #${order.id}?`)) return;
    setError("");
    try {
      await api.delete(`/api/admin/orders/${order.id}`);
      await loadOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Order cancellation failed");
    }
  };

  const columns: Column<Order>[] = [
    {
      key: "id",
      header: "Order",
      render: (order) => (
        <button className="font-medium text-slate-950 underline-offset-4 hover:underline dark:text-white" onClick={() => openOrderDetails(order)} type="button">
          #{order.id}
        </button>
      ),
    },
    {
      key: "customer",
      header: "Customer",
      render: (order) => {
        const name = order.user?.name ?? order.customer_name ?? "Guest User";
        const email = order.email ?? order.user?.email;
        return (
          <div className="flex flex-col">
            <span className="font-semibold text-slate-900 dark:text-slate-100">{name}</span>
            {email && <span className="text-xs text-slate-500 dark:text-slate-400">{email}</span>}
          </div>
        );
      },
    },
    { key: "total", header: "Total", render: (order) => money(order.total_price ?? order.total ?? 0) },
    {
      key: "status",
      header: "Status",
      render: (order) => (
        <select className={`rounded-full border-0 px-2.5 py-1 text-xs font-semibold outline-none ${statusClass(order.status)}`} value={order.status} onChange={(event) => updateStatus(order, event.target.value)}>
          {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
        </select>
      ),
    },
    { key: "date", header: "Created", render: (order) => shortDate(order.created_at) },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (order) => (
        <button className="rounded-xl border border-red-200 px-3 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50" disabled={order.status?.toUpperCase() === "DELIVERED" || order.status?.toUpperCase() === "CANCELLED"} onClick={() => cancelOrder(order)} type="button">
          Cancel
        </button>
      ),
    },
  ];

  if (!authLoaded) return (
    <div className="flex flex-col items-center justify-center py-20">
      <Loader2 className="h-8 w-8 animate-spin text-slate-900 dark:text-white" />
      <p className="mt-4 text-[13px] font-medium text-slate-500 dark:text-slate-400">
        Loading...
      </p>
    </div>
  );
  if (!currentUser) return <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-800">Login with an admin account to access orders.</div>;
  if (!isAdmin) return <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700">Admin access required.</div>;

  return (
    <div>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Admin</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-950 dark:text-white">Orders</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select className="h-11 rounded-2xl border border-slate-200 bg-white px-4 text-sm dark:border-slate-800 dark:bg-slate-900" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="ALL">All statuses</option>
            {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
          <button className="h-11 rounded-2xl bg-slate-950 px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-slate-950" disabled={loading} onClick={loadOrders} type="button">
            Refresh
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-slate-900 dark:text-white" />
          <p className="mt-4 text-[13px] font-medium text-slate-500 dark:text-slate-400">
            Loading orders...
          </p>
        </div>
      ) : (
        <>
          <DataTable columns={columns} data={paginatedOrders} emptyText="No orders found." />
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </>
      )}

      {selectedOrder && (
        <Modal title={`Order #${selectedOrder.id}`} onClose={() => setSelectedOrder(null)}>
          {orderDetailsLoading ? (
            <div className="py-6 text-sm text-slate-500">Loading order details...</div>
          ) : (
            <div className="space-y-6 text-sm">
              {/* Order Info & Status Header */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400">Placed on</span>
                  <p className="text-base font-semibold text-slate-900 dark:text-white">
                    {selectedOrder.created_at ? new Date(selectedOrder.created_at).toLocaleString() : "-"}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-500 dark:text-slate-400 block mb-1">Status</span>
                  <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider ${statusClass(selectedOrder.status)}`}>
                    {selectedOrder.status}
                  </span>
                </div>
              </div>

              {/* Customer, User, and Shipping grid */}
              <div className="grid gap-4 sm:grid-cols-2">
                {/* Customer Account Details */}
                <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 dark:border-slate-800/80 dark:bg-slate-950/20">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">User Account</h3>
                  <div className="space-y-2">
                    <div>
                      <span className="text-xs text-slate-400 block">Full Name</span>
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {selectedOrder.user?.name ?? "No registered account name"}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 block">Email Address</span>
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {selectedOrder.user?.email ?? "No registered account email"}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 block">User ID</span>
                      <span className="font-medium text-slate-600 dark:text-slate-400">
                        {selectedOrder.user_id ? `#${selectedOrder.user_id}` : "Guest checkout"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Shipping & Delivery Details */}
                <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 dark:border-slate-800/80 dark:bg-slate-950/20">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">Shipping Address</h3>
                  <div className="space-y-2">
                    <div>
                      <span className="text-xs text-slate-400 block">Recipient Name</span>
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {selectedOrder.customer_name || "Not provided"}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 block">Contact Email</span>
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {selectedOrder.email || "Not provided"}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 block">Shipping Location</span>
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {[selectedOrder.address, selectedOrder.city].filter(Boolean).join(", ") || "Not provided"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Line Items Table */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">Line Items</h3>
                <div className="overflow-hidden rounded-xl border border-slate-100 dark:border-slate-800">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500 dark:bg-slate-950/50 dark:text-slate-400">
                        <tr>
                          <th className="px-4 py-2.5 font-semibold">Product</th>
                          <th className="px-4 py-2.5 font-semibold text-center">Quantity</th>
                          <th className="px-4 py-2.5 font-semibold text-right">Unit Price</th>
                          <th className="px-4 py-2.5 font-semibold text-right">Line Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                        {(selectedOrder.items ?? []).map((item) => (
                          <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/10">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                {item.product?.image ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={item.product.image}
                                    alt={item.product.name}
                                    className="h-10 w-10 rounded-lg object-cover bg-slate-50 dark:bg-slate-800"
                                  />
                                ) : (
                                  <div className="h-10 w-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs text-slate-400">
                                    Img
                                  </div>
                                )}
                                <div>
                                  <p className="font-medium text-slate-800 dark:text-slate-200">
                                    {item.product?.name ?? `Product #${item.product_id}`}
                                  </p>
                                  <p className="text-xs text-slate-400">ID: #{item.product_id}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-center text-slate-700 dark:text-slate-200">
                              {item.quantity}
                            </td>
                            <td className="px-4 py-3 text-right text-slate-700 dark:text-slate-200">
                              {money(item.price)}
                            </td>
                            <td className="px-4 py-3 text-right font-medium text-slate-900 dark:text-white">
                              {money(item.price * item.quantity)}
                            </td>
                          </tr>
                        ))}
                        {(selectedOrder.items ?? []).length === 0 && (
                          <tr>
                            <td className="px-4 py-6 text-center text-slate-500" colSpan={4}>
                              No items in this order.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Financial Totals block */}
              <div className="flex justify-end pt-2">
                <div className="w-full max-w-xs rounded-xl border border-slate-100 bg-slate-50/30 p-4 dark:border-slate-800/60 dark:bg-slate-950/10 space-y-2.5">
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>Subtotal</span>
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {money(
                        (selectedOrder.items ?? []).reduce(
                          (sum, item) => sum + item.price * item.quantity,
                          0
                        )
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>Shipping Fee</span>
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {money(selectedOrder.shipping_fee ?? 0)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200/60 pt-2.5 text-sm font-bold text-slate-900 dark:border-slate-800 dark:text-white">
                    <span>Order Total</span>
                    <span className="text-base text-slate-950 dark:text-white">
                      {money(selectedOrder.total_price ?? selectedOrder.total ?? 0)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<div className="py-5 text-slate-500">Loading orders...</div>}>
      <AdminOrdersPageContent />
    </Suspense>
  );
}
