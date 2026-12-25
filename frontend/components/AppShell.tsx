"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import AdminNavbar from "@/components/Navbar";
import PublicNavbar from "@/app/components/Navbar";
import Sidebar from "@/components/Sidebar";
import { useAuthStore } from "@/lib/auth";
import type { User } from "@/lib/api";
import NotFound from "@/app/not-found";

const dashboardPrefixes = [
  "/dashboard",
  "/admin",
  "/users",
  "/orders",
  "/payments",
  "/settings",
];

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isDashboardRoute = dashboardPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
  const { user, initialized: authLoaded, initialize } = useAuthStore();
  const [darkMode, setDarkMode] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    void Promise.resolve().then(() =>
      setDarkMode(localStorage.getItem("theme") === "dark"),
    );
  }, []);

  useEffect(() => {
    initialize();
  }, [initialize, pathname]);

  const toggleDarkMode = () => {
    setDarkMode((value) => {
      const next = !value;
      localStorage.setItem("theme", next ? "dark" : "light");
      return next;
    });
  };

  if (!isDashboardRoute) {
    return (
      <>
        <PublicNavbar />
        {children}
      </>
    );
  }

  if (!authLoaded) {
    return (
      <div className={darkMode ? "dark" : ""}>
        <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
          <div className="flex items-center gap-2 text-[13px] text-slate-400">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-slate-500" />
            Loading...
          </div>
        </div>
      </div>
    );
  }

  const isAdmin = user?.role?.toUpperCase() === "ADMIN";

  if (!isAdmin) {
    return (
      <div className={darkMode ? "dark" : ""}>
        <div className="min-h-screen bg-slate-50 text-slate-950 dark:bg-slate-950 dark:text-white">
          <PublicNavbar />
          <NotFound />
        </div>
      </div>
    );
  }

  return (
    <div className={darkMode ? "dark" : ""}>
      <div className="min-h-screen bg-slate-50 text-slate-950 dark:bg-slate-950 dark:text-white">
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <AdminNavbar darkMode={darkMode} onToggleDarkMode={toggleDarkMode} onMenuClick={() => setSidebarOpen(true)} />
        <main className="px-4 py-6 sm:px-6 lg:ml-72 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
