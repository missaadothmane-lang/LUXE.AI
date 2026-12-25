"use client";

import { useEffect, useMemo, useState } from "react";
import { Mail, RefreshCw, Trash2, Loader2 } from "lucide-react";
import Pagination from "@/components/Pagination";

import Card, { Skeleton } from "@/components/Card";
import { apiFetch, type ContactMessage, type User } from "@/lib/api";
import { shortDate } from "@/lib/utils";

export default function AdminContactsPage() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoaded, setAuthLoaded] = useState(false);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const isAdmin = user?.role?.toUpperCase() === "ADMIN";

  const filteredMessages = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return messages;
    return messages.filter((message) =>
      [
        message.name,
        message.email,
        message.subject,
        message.message,
      ].some((value) => value.toLowerCase().includes(needle)),
    );
  }, [messages, query]);

  useEffect(() => {
    setCurrentPage(1);
  }, [query]);

  const paginatedMessages = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredMessages.slice(start, start + pageSize);
  }, [filteredMessages, currentPage]);

  const totalPages = Math.ceil(filteredMessages.length / pageSize);

  const loadMessages = async () => {
    setLoading(true);
    setError("");
    try {
      setMessages(await apiFetch<ContactMessage[]>("/api/contact"));
    } catch (err) {
      setMessages([]);
      setError(err instanceof Error ? err.message : "Unable to load contact messages");
    } finally {
      setLoading(false);
    }
  };

  const deleteMessage = async (message: ContactMessage) => {
    if (!window.confirm(`Delete message from ${message.name}?`)) return;
    setDeletingId(message.id);
    setError("");
    try {
      await apiFetch(`/api/contact/${message.id}`, { method: "DELETE" });
      setMessages((items) => items.filter((item) => item.id !== message.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete contact message");
    } finally {
      setDeletingId(null);
    }
  };

  useEffect(() => {
    apiFetch<User>("/auth/me")
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setAuthLoaded(true));
  }, []);

  useEffect(() => {
    if (!authLoaded) return;
    if (isAdmin) {
      void loadMessages();
      return;
    }
    setLoading(false);
  }, [authLoaded, isAdmin]);

  if (!authLoaded || loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-slate-900 dark:text-white" />
        <p className="mt-4 text-[13px] font-medium text-slate-500 dark:text-slate-400">
          Loading contact messages...
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300">
        Login with an admin account to access contact messages.
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-400">
        Admin access required.
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <p className="mb-1 text-[10px] font-medium uppercase tracking-widest text-slate-400">
            Admin
          </p>
          <h1 className="text-[22px] font-medium text-slate-950 dark:text-white">
            Contacts
          </h1>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            placeholder="Search messages..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <button
            type="button"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 text-[13px] font-medium text-white transition hover:bg-slate-800 disabled:opacity-60 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
            disabled={loading}
            onClick={loadMessages}
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700 dark:border-red-400/30 dark:bg-red-400/10 dark:text-red-300">
          {error}
        </div>
      )}

      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900">
                {["Sender", "Subject", "Message", "Date", ""].map((header) => (
                  <th
                    key={header}
                    className="px-4 py-3 text-[11px] font-medium uppercase tracking-widest text-slate-400"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {paginatedMessages.map((message) => (
                <tr
                  key={message.id}
                  className="bg-white transition hover:bg-slate-50 dark:bg-slate-950 dark:hover:bg-slate-900"
                >
                  <td className="px-4 py-4">
                    <p className="text-[13px] font-medium text-slate-950 dark:text-white">
                      {message.name}
                    </p>
                    <p className="text-[12px] text-slate-500">{message.email}</p>
                  </td>
                  <td className="max-w-[220px] px-4 py-4 text-[13px] font-medium text-slate-700 dark:text-slate-200">
                    <p className="truncate">{message.subject}</p>
                  </td>
                  <td className="max-w-[360px] px-4 py-4 text-[13px] text-slate-500 dark:text-slate-400">
                    <p className="line-clamp-2">{message.message}</p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 text-[12px] text-slate-400">
                    {shortDate(message.created_at)}
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <a
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-slate-300 hover:text-slate-950 dark:border-slate-700 dark:text-slate-400 dark:hover:text-white"
                        href={`mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.subject}`)}`}
                        aria-label={`Email ${message.name}`}
                      >
                        <Mail className="h-4 w-4" />
                      </a>
                      <button
                        type="button"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 text-red-500 transition hover:bg-red-50 hover:text-red-700 disabled:opacity-40 dark:border-red-400/30 dark:hover:bg-red-400/10"
                        disabled={deletingId === message.id}
                        onClick={() => deleteMessage(message)}
                        aria-label={`Delete message from ${message.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!filteredMessages.length && (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-[13px] text-slate-400">
                    No contact messages found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />
    </div>
  );
}
