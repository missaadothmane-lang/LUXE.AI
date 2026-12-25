"use client";

import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-[calc(100vh-60px)] flex-col items-center justify-center px-4 text-center">
      <div className="max-w-md">
        <span className="mb-4 inline-block rounded-full bg-slate-100 px-3 py-1 text-[10px] font-medium uppercase tracking-widest text-slate-500 dark:bg-slate-900 dark:text-slate-400">
          404 - Page Not Found
        </span>
        <h1 className="mb-3 text-[22px] font-medium text-slate-950 dark:text-white">
          Page Not Found
        </h1>
        <p className="mb-8 text-[13px] leading-relaxed text-slate-500 dark:text-slate-400">
          The page you are looking for does not exist, has been removed, or is temporarily unavailable.
        </p>
        <div className="flex justify-center">
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center rounded-lg bg-slate-950 px-5 text-[13px] font-medium text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
            style={{ textDecoration: "none" }}
          >
            Go Back Home
          </Link>
        </div>
      </div>
    </main>
  );
}
