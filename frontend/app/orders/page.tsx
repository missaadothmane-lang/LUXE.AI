"use client";

import { useEffect, useMemo, useState } from "react";

import { Skeleton } from "@/components/Card";
import DataTable, { type Column } from "@/components/DataTable";
import Toast from "@/components/Toast";
import { api, money, type Order } from "@/lib/api";
import { shortDate, statusClass } from "@/lib/utils";

const statuses = ["PENDING", "PAID", "SHIPPED", "DELIVERED", "CANCELLED"];

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [toast, setToast] = useState("");

  const loadOrders = () => {
    setLoading(true);
    api.get<Order[]>("/api/admin/orders?size=100")
      .then(setOrders)
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    void Promise.resolve().then(loadOrders);
  }, []);

  const visibleOrders = useMemo(() => {
    return statusFilter === "ALL" ? orders : orders.filter((order) => order.status?.toUpperCase() === statusFilter);
  }, [orders, statusFilter]);

  const updateStatus = async (order: Order, status: string) => {
    await api.put<Order>(`/api/admin/orders/${order.id}/status`, { status });
    setToast(`Order #${order.id} moved to ${status}`);
    loadOrders();
  };

  const cancelOrder = async (order: Order) => {
    await api.delete(`/api/admin/orders/${order.id}`);
    setToast(`Order #${order.id} cancelled`);
    loadOrders();
  };

  const columns: Column<Order>[] = [
    { key: "id", header: "ID", render: (order) => <span className="font-medium">#{order.id}</span> },
    { key: "user", header: "User", render: (order) => order.email ?? `User ${order.user_id ?? "-"}` },
    { key: "total", header: "Total", render: (order) => money(order.total_price ?? order.total ?? 0) },
    { key: "status", header: "Status", render: (order) => <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(order.status)}`}>{order.status}</span> },
    { key: "date", header: "Date", render: (order) => shortDate(order.created_at) },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (order) => (
        <div className="flex justify-end gap-2">
          <select className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900" value={order.status} onChange={(event) => updateStatus(order, event.target.value)}>
            {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
          <button className="rounded-xl border border-red-200 px-3 py-1.5 text-sm text-red-600 transition hover:bg-red-50 dark:border-red-400/30 dark:hover:bg-red-400/10" onClick={() => cancelOrder(order)} type="button">Cancel</button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <select className="h-11 rounded-2xl border border-slate-200 bg-white px-4 text-sm dark:border-slate-800 dark:bg-slate-900" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
          <option value="ALL">All statuses</option>
          {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
        </select>
      </div>

      {loading ? <Skeleton className="h-96" /> : <DataTable columns={columns} data={visibleOrders} />}
      {toast && <Toast message={toast} onClose={() => setToast("")} />}
    </div>
  );
}
