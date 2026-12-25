export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function statusClass(status: string) {
  const value = status.toUpperCase();
  if (value === "PENDING") return "bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-200";
  if (value === "SHIPPED") return "bg-blue-100 text-blue-800 dark:bg-blue-400/15 dark:text-blue-200";
  if (value === "DELIVERED") return "bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200";
  if (value === "CANCELLED") return "bg-red-100 text-red-800 dark:bg-red-400/15 dark:text-red-200";
  if (value === "PAID") return "bg-violet-100 text-violet-800 dark:bg-violet-400/15 dark:text-violet-200";
  if (value === "ACTIVE") return "bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200";
  if (value === "DISABLED") return "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200";
  return "bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200";
}

export function shortDate(value?: string) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
}
