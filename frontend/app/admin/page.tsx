"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

import Card, { Skeleton } from "@/components/Card";
import Chart from "@/components/Chart";
import DataTable, { type Column } from "@/components/DataTable";
import { Package, RefreshCw, ShoppingCart, Users } from "@/components/icons";
import { Download } from "lucide-react";
import { api, apiFetch, money, type Order, type Product, type User } from "@/lib/api";
import { cn, shortDate, statusClass } from "@/lib/utils";

type Period = "7d" | "30d" | "90d" | "all";

const periodOptions: Array<{ label: string; value: Period }> = [
  { label: "7 days", value: "7d" },
  { label: "30 days", value: "30d" },
  { label: "90 days", value: "90d" },
  { label: "All time", value: "all" },
];

const periodDays: Record<Exclude<Period, "all">, number> = {
  "7d": 7, "30d": 30, "90d": 90,
};

type KpiCardProps = {
  label: string;
  value: string;
  trend: string;
  icon: ReactNode;
  trendTone?: "positive" | "negative" | "neutral";
};

function KpiCard({ label, value, trend, icon, trendTone = "neutral" }: KpiCardProps) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-medium uppercase tracking-widest text-slate-400 dark:text-slate-500">
            {label}
          </p>
          <p className="mt-2 truncate text-[26px] font-medium tabular-nums text-slate-950 dark:text-white">
            {value}
          </p>
        </div>
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {icon}
        </div>
      </div>
      <p className={cn(
        "mt-3 text-[11px] font-medium",
        trendTone === "positive" && "text-emerald-600 dark:text-emerald-400",
        trendTone === "negative" && "text-red-500 dark:text-red-400",
        trendTone === "neutral" && "text-slate-400 dark:text-slate-500",
      )}>
        {trend}
      </p>
    </Card>
  );
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function getOrderTotal(o: Order) { return o.total_price ?? o.total ?? 0; }

function getOrderRevenue(o: Order) {
  const status = o.status?.toUpperCase();
  const total = getOrderTotal(o);
  if (status === "DELIVERED" || status === "PAID" || status === "SHIPPED") {
    return total;
  }
  if (status === "CANCELLED") {
    return -total;
  }
  return 0;
}

function getDate(value?: string) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function subDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() - days);
  return next;
}

function sameDayLabel(date: Date) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(date);
}

function monthLabel(date: Date) {
  return new Intl.DateTimeFormat("en-US", { month: "short" }).format(date);
}

function formatDelta(current: number, previous: number) {
  if (previous === 0) return {
    label: current > 0 ? "New activity in this period" : "No activity in previous period",
    tone: "neutral" as const,
  };
  const delta = ((current - previous) / previous) * 100;
  return {
    label: `${delta >= 0 ? "+" : ""}${delta.toFixed(1)}% vs previous period`,
    tone: delta >= 0 ? "positive" as const : "negative" as const,
  };
}

function filterByPeriod<T extends { created_at?: string }>(items: T[], period: Period, now: Date) {
  if (period === "all") return items;
  const start = subDays(now, periodDays[period]);
  return items.filter((item) => { const d = getDate(item.created_at); return d ? d >= start && d <= now : false; });
}

function filterPreviousPeriod<T extends { created_at?: string }>(items: T[], period: Period, now: Date) {
  if (period === "all") return [];
  const days = periodDays[period];
  const currentStart = subDays(now, days);
  const previousStart = subDays(currentStart, days);
  return items.filter((item) => { const d = getDate(item.created_at); return d ? d >= previousStart && d < currentStart : false; });
}

function buildSalesData(orders: Order[], period: Period, now: Date) {
  if (period === "all") {
    const buckets = new Map<string, { label: string; value: number; time: number }>();
    orders.forEach((order) => {
      const d = getDate(order.created_at);
      if (!d) return;
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      const bucket = buckets.get(key) ?? { label: monthLabel(d), value: 0, time: d.getTime() };
      bucket.value += getOrderRevenue(order);
      buckets.set(key, bucket);
    });
    const values = [...buckets.values()].sort((a, b) => a.time - b.time).slice(-6);
    return values.length ? values.map(({ label, value }) => ({ label, value })) : [{ label: "No data", value: 0 }];
  }
  const days = periodDays[period];
  const interval = days <= 7 ? 1 : days <= 30 ? 5 : 15;
  const start = subDays(now, days - 1);
  const buckets = Array.from({ length: Math.ceil(days / interval) }, (_, i) => ({
    label: sameDayLabel(subDays(start, -i * interval)), value: 0,
  }));
  orders.forEach((order) => {
    const d = getDate(order.created_at);
    if (!d || d < start || d > now) return;
    const idx = Math.min(Math.floor((d.getTime() - start.getTime()) / 86400000 / interval), buckets.length - 1);
    buckets[idx].value += getOrderRevenue(order);
  });
  return buckets;
}

function buildTopProducts(orders: Order[], products: Product[]) {
  const productNames = new Map(products.map((p) => [p.id, p.name]));
  const totals = new Map<number, number>();
  orders.forEach((order) => {
    order.items?.forEach((item) => totals.set(item.product_id, (totals.get(item.product_id) ?? 0) + item.quantity));
  });
  const sold = [...totals.entries()].sort(([, a], [, b]) => b - a).slice(0, 6)
    .map(([id, value]) => ({ label: (productNames.get(id) ?? `#${id}`).split(" ")[0], value }));
  if (sold.length) return sold;
  return products.slice().sort((a, b) => b.stock - a.stock).slice(0, 6)
    .map((p) => ({ label: p.name.split(" ")[0], value: p.stock }));
}

function csvValue(value: string | number | undefined) {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function AdminDashboardPage() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoaded, setAuthLoaded] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [period, setPeriod] = useState<Period>("30d");

  const isAdmin = currentUser?.role?.toUpperCase() === "ADMIN";

  const loadDashboard = useCallback(() => {
    if (!isAdmin) return;
    setLoading(true);
    setError("");
    Promise.all([
      api.get<User[]>("/api/admin/users?size=100"),
      api.get<Product[]>("/products"),
      api.get<Order[]>("/api/admin/orders?size=100"),
    ])
      .then(([u, p, o]) => { setUsers(u); setProducts(p); setOrders(o); })
      .catch((err: unknown) => {
        setUsers([]); setProducts([]); setOrders([]);
        setError(err instanceof Error ? err.message : "Unable to load dashboard data");
      })
      .finally(() => setLoading(false));
  }, [isAdmin]);

  useEffect(() => {
    apiFetch<User>("/auth/me").then(setCurrentUser).catch(() => setCurrentUser(null)).finally(() => setAuthLoaded(true));
  }, []);

  useEffect(() => {
    if (!authLoaded) return;
    if (isAdmin) { void Promise.resolve().then(loadDashboard); return; }
    void Promise.resolve().then(() => setLoading(false));
  }, [authLoaded, isAdmin, loadDashboard]);

  const now = useMemo(() => new Date(), []);
  const currentOrders  = useMemo(() => filterByPeriod(orders, period, now), [orders, period, now]);
  const previousOrders = useMemo(() => filterPreviousPeriod(orders, period, now), [orders, period, now]);
  const currentUsers   = useMemo(() => filterByPeriod(users, period, now), [users, period, now]);
  const previousUsers  = useMemo(() => filterPreviousPeriod(users, period, now), [users, period, now]);

  const revenue         = useMemo(() => currentOrders.reduce((s, o) => s + getOrderRevenue(o), 0), [currentOrders]);
  const previousRevenue = useMemo(() => previousOrders.reduce((s, o) => s + getOrderRevenue(o), 0), [previousOrders]);

  const revenueTrend = formatDelta(revenue, previousRevenue);
  const orderTrend   = formatDelta(currentOrders.length, previousOrders.length);
  const userTrend    = formatDelta(currentUsers.length, previousUsers.length);

  const lowStockCount = products.filter((p) => p.stock < 5).length;
  const paidOrders    = currentOrders.filter((o) => ["PAID","SHIPPED","DELIVERED"].includes(o.status?.toUpperCase())).length;
  const pendingOrders = currentOrders.filter((o) => o.status?.toUpperCase() === "PENDING").length;
  const salesData     = useMemo(() => buildSalesData(orders, period, now), [orders, period, now]);
  const topProducts   = useMemo(() => buildTopProducts(currentOrders, products), [currentOrders, products]);

  const exportReport = () => {
    const rows = [
      ["Metric", "Value"],
      ["Period", periodOptions.find((o) => o.value === period)?.label ?? period],
      ["Revenue", revenue.toFixed(2)],
      ["Orders", currentOrders.length],
      ["New users", currentUsers.length],
      ["Products", products.length],
      ["Low stock products", lowStockCount],
      ["Paid pipeline", paidOrders],
      ["Pending orders", pendingOrders],
      ["Average order", currentOrders.length ? (revenue / currentOrders.length).toFixed(2) : "0.00"],
      [],
      ["Recent Orders"],
      ["Order ID", "Email", "Total", "Status", "Created"],
      ...currentOrders.map((order) => [
        order.id,
        order.email ?? `User ${order.user_id ?? "-"}`,
        getOrderTotal(order).toFixed(2),
        order.status,
        order.created_at ?? "",
      ]),
      [],
      ["Product Inventory"],
      ["Product ID", "Name", "Category", "Price", "Stock", "Featured", "Rating"],
      ...products.map((product) => [
        product.id,
        product.name,
        product.category,
        product.price.toFixed(2),
        product.stock,
        product.featured ? "Yes" : "No",
        product.rating.toFixed(1),
      ]),
    ];

    const csv = rows.map((row) => row.map(csvValue).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `admin-report-${period}-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const recentOrderColumns: Column<Order>[] = [
    { key: "id",     header: "Order",   render: (o) => <span className="font-medium text-slate-950 dark:text-white">#{o.id}</span> },
    { key: "user",   header: "User",    render: (o) => <span className="text-[13px] text-slate-500">{o.email ?? `User ${o.user_id ?? "-"}`}</span> },
    { key: "total",  header: "Total",   render: (o) => <span className="text-[13px] font-medium text-slate-950 dark:text-white">{money(getOrderTotal(o))}</span> },
    { key: "status", header: "Status",  render: (o) => <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${statusClass(o.status)}`}>{o.status}</span> },
    { key: "date",   header: "Created", render: (o) => <span className="text-[12px] text-slate-400">{shortDate(o.created_at)}</span> },
  ];

  if (!authLoaded) return (
    <div className="flex items-center gap-2 py-8 text-[13px] text-slate-400">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-slate-500" />
      Loading...
    </div>
  );

  if (!currentUser) return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300">
      Login with an admin account to access the dashboard.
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
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-[13px] font-medium text-slate-700 outline-none transition focus:border-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            value={period}
            onChange={(e) => setPeriod(e.target.value as Period)}
          >
            {periodOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <button
            type="button"
            disabled={loading}
            onClick={loadDashboard}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-slate-950 px-3 text-[13px] font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
            Refresh
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={exportReport}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            Export report
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700 dark:border-red-400/30 dark:bg-red-400/10 dark:text-red-300">
          {error}
        </div>
      )}

      {/* KPIs */}
      {loading ? (
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {[1,2,3,4].map((i) => <Skeleton className="h-32" key={i} />)}
        </div>
      ) : (
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard icon={<ShoppingCart className="h-5 w-5" />} label="Revenue"   trend={revenueTrend.label} trendTone={revenueTrend.tone} value={money(revenue)} />
          <KpiCard icon={<ShoppingCart className="h-5 w-5" />} label="Orders"    trend={orderTrend.label}   trendTone={orderTrend.tone}   value={String(currentOrders.length)} />
          <KpiCard icon={<Users        className="h-5 w-5" />} label="New users" trend={userTrend.label}    trendTone={userTrend.tone}    value={String(currentUsers.length)} />
          <KpiCard icon={<Package      className="h-5 w-5" />} label="Products"  trend={`${lowStockCount} low stock`} trendTone={lowStockCount ? "negative" : "positive"} value={String(products.length)} />
        </div>
      )}

      {/* Charts */}
      <div className="mt-6 grid gap-6 grid-cols-1 lg:grid-cols-2">
        <Chart data={salesData} subtitle={periodOptions.find((o) => o.value === period)?.label} title="Sales" type="line" />
        <Chart data={topProducts.length ? topProducts : [{ label: "No data", value: 0 }]} subtitle="Units sold" title="Top products" type="bar" />
      </div>

      {/* Mini stats */}
      <div className="mt-6 grid gap-4 grid-cols-1 md:grid-cols-3">
        {[
          { label: "Paid pipeline",  value: paidOrders,    sub: "Paid, shipped, or delivered" },
          { label: "Pending orders", value: pendingOrders, sub: "Waiting for confirmation" },
          { label: "Average order",  value: money(currentOrders.length ? revenue / currentOrders.length : 0), sub: "Based on selected period" },
        ].map(({ label, value, sub }) => (
          <Card key={label} className="p-5">
            <p className="text-[10px] font-medium uppercase tracking-widest text-slate-400 dark:text-slate-500">{label}</p>
            <p className="mt-2 text-[26px] font-medium tabular-nums text-slate-950 dark:text-white">{value}</p>
            <p className="mt-2 text-[11px] text-slate-400 dark:text-slate-500">{sub}</p>
          </Card>
        ))}
      </div>

      {/* Recent orders */}
      <section className="mt-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[15px] font-medium text-slate-950 dark:text-white">Recent orders</h2>
          <span className="text-[12px] text-slate-400">{currentOrders.length} in view</span>
        </div>
        <DataTable columns={recentOrderColumns} data={currentOrders.slice(0, 8)} emptyText="No orders found for this period." />
      </section>
    </div>
  );
}
