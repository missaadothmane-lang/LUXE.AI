"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ElementType } from "react";
import {
  Bell,
  LayoutDashboard,
  Package,
  Settings,
  ShoppingCart,
  Tag,
  Users,
} from "@/components/icons";
import { Sparkles } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: ElementType<{ className?: string }>;
  activePaths?: string[];
  badge?: number;
};

const navItems: NavItem[] = [
  {
    href: "/admin",
    label: "Dashboard",
    icon: LayoutDashboard,
    activePaths: ["/admin"],
  },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { href: "/admin/categories", label: "Categories", icon: Tag },
  { href: "/admin/reviews", label: "Reviews", icon: Bell },
  { href: "/admin/contacts", label: "Contacts", icon: Users },
  { href: "/admin/quiz", label: "Quiz AI", icon: Sparkles },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

type SidebarProps = {
  open?: boolean;
  onClose?: () => void;
};

export default function Sidebar({ open = false, onClose = () => {} }: SidebarProps) {
  const pathname = usePathname();
  const [orderCount, setOrderCount] = useState<number>(0);

  useEffect(() => {
    const loadOrderCount = async () => {
      try {
        const count = await apiFetch<number>("/api/admin/orders/count");
        setOrderCount(count);
      } catch {
        setOrderCount(0);
      }
    };
    void loadOrderCount();
  }, []);

  const isActive = (item: NavItem) => {
    const paths = item.activePaths ?? [item.href];
    return paths.some((path) => {
      if (path === "/admin") return pathname === "/admin";
      return pathname === path || pathname.startsWith(`${path}/`);
    });
  };

  const renderNavLinks = (onLinkClick?: () => void) => (
    <nav className="space-y-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = isActive(item);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onLinkClick}
            className={cn(
              "flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium [text-decoration:none] text-slate-600 transition hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-white",
              active &&
                "bg-slate-950 text-white shadow-sm hover:bg-slate-950 hover:text-white dark:bg-white dark:text-slate-950 dark:hover:bg-white dark:hover:text-slate-950",
            )}
          >
            <Icon className="h-4 w-4" />
            {item.label}
            {item.href === "/admin/orders" && orderCount > 0 && (
              <span className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-700 dark:bg-amber-400/15 dark:text-amber-200">
                {orderCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-slate-200 bg-white px-4 py-5 shadow-sm dark:border-slate-800 dark:bg-slate-950 lg:block">
        <Link href="/" className="mb-8 flex items-center gap-3 px-2 [text-decoration:none]">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-slate-950 text-white dark:bg-white dark:text-slate-950">
            <LayoutDashboard className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
              LUXE.AI
            </p>
            <p className="text-[15px] font-medium leading-none text-slate-950 dark:text-white">
              Admin Console
            </p>
          </div>
        </Link>
        {renderNavLinks()}
        <div className="absolute bottom-5 left-4 right-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-950 dark:text-white">
            <Bell className="h-4 w-4" />
            Smart alerts
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Slide-over Drawer */}
      <div className={cn("fixed inset-0 z-50 lg:hidden transition-opacity duration-300", open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none")}>
        {/* Backdrop */}
        <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm" onClick={onClose} />
        
        {/* Drawer */}
        <aside className={cn("absolute inset-y-0 left-0 z-50 w-72 bg-white px-4 py-5 shadow-xl dark:bg-slate-955 transition-transform duration-300 ease-in-out flex flex-col", open ? "translate-x-0" : "-translate-x-full")}>
          <div className="flex items-center justify-between mb-8">
            <Link href="/" onClick={onClose} className="flex items-center gap-3 px-2 [text-decoration:none]">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-slate-950 text-white dark:bg-white dark:text-slate-950">
                <LayoutDashboard className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                  LUXE.AI
                </p>
                <p className="text-[15px] font-medium leading-none text-slate-950 dark:text-white">
                  Admin Console
                </p>
              </div>
            </Link>
            <button onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-900" aria-label="Close sidebar">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            {renderNavLinks(onClose)}
          </div>
          <div className="mt-auto rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-950 dark:text-white">
              <Bell className="h-4 w-4" />
              Smart alerts
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
