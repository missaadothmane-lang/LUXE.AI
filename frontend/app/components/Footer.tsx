'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

const Footer: React.FC = () => {
  const handleSubmit = (e: React.FormEvent): void => {
    e.preventDefault();
  };

  return (
    <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto max-w-6xl px-6 py-14">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-4">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <p className="mb-2 text-[14px] font-medium tracking-[0.1em] text-slate-950 dark:text-white">
              LUXE.AI
            </p>
            <p className="text-[12px] leading-relaxed text-slate-500 dark:text-slate-400">
              Elevating shopping through neural personalization.
            </p>
          </div>

          {/* Shop */}
          <div>
            <p className="mb-3 text-[11px] font-medium uppercase tracking-widest text-slate-400">
              Shop
            </p>
            <ul className="space-y-2">
              {["New Arrivals", "Categories", "AI Picks"].map((label) => (
                <li key={label}>
                  <span className="text-[13px] text-slate-500 dark:text-slate-400">
                    {label}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Support */}
          <div>
            <p className="mb-3 text-[11px] font-medium uppercase tracking-widest text-slate-400">
              Support
            </p>
            <ul className="space-y-2">
              {[
                { label: "Returns", href: null },
                { label: "Privacy Policy", href: null },
                { label: "Contact Us", href: "/contact" },
              ].map(({ label, href }) => (
                <li key={label}>
                  {href ? (
                    <Link
                      href={href}
                      style={{ textDecoration: "none" }}
                      className="text-[13px] text-slate-500 transition hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
                    >
                      {label}
                    </Link>
                  ) : (
                    <span className="text-[13px] text-slate-500 dark:text-slate-400">
                      {label}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Newsletter */}
          <div>
            <p className="mb-3 text-[11px] font-medium uppercase tracking-widest text-slate-400">
              Newsletter
            </p>
            <form onSubmit={handleSubmit} className="flex gap-2">
              <input
                type="email"
                placeholder="Email address"
                className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] text-slate-950 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-slate-500"
              />
              <button
                type="submit"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-950 text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
              >
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </div>

        <div className="mt-12 border-t border-slate-200 pt-6 dark:border-slate-800">
          <p className="text-center text-[11px] text-slate-400">
            © 2026 LUXE.AI. Effortless luxury via intelligence.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;