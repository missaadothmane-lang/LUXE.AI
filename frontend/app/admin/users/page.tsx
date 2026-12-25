"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Pencil, Trash2, Loader2 } from "lucide-react";
import { apiFetch, type User, type UserInput } from "@/lib/api";
import Pagination from "@/components/Pagination";

const emptyUser: UserInput = { name: "", email: "", password: "", role: "customer" };

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-[13px] text-slate-950 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-slate-500 dark:focus:ring-slate-800";

const labelClass =
  "mb-1.5 block text-[12px] font-medium text-slate-600 dark:text-slate-400";

function AdminUsersPageContent() {
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  
  const searchParams = useSearchParams();
  const searchQuery = searchParams ? (searchParams.get("search")?.toLowerCase() || "") : "";

  const filteredUsers = useMemo(() => {
    if (!searchQuery) return users;
    return users.filter((user) => {
      return (
        user.name.toLowerCase().includes(searchQuery) ||
        user.email.toLowerCase().includes(searchQuery) ||
        (user.role ?? "").toLowerCase().includes(searchQuery) ||
        `#${user.id}`.includes(searchQuery) ||
        String(user.id).includes(searchQuery)
      );
    });
  }, [users, searchQuery]);

  const [prevSearchQuery, setPrevSearchQuery] = useState(searchQuery);
  if (searchQuery !== prevSearchQuery) {
    setPrevSearchQuery(searchQuery);
    setCurrentPage(1);
  }

  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredUsers.slice(start, start + pageSize);
  }, [filteredUsers, currentPage]);

  const totalPages = Math.ceil(filteredUsers.length / pageSize);
  const [form, setForm] = useState<UserInput>(emptyUser);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState("");

  const loadUsers = () => apiFetch<User[]>("/auth/users").then(setUsers);

  useEffect(() => {
    Promise.all([
      apiFetch<User>("/auth/me").then(setCurrentUser).catch(() => setCurrentUser(null)),
      loadUsers().catch(() => setUsers([])),
    ]).finally(() => setLoading(false));
  }, []);

  const resetForm = () => { setForm(emptyUser); setEditingId(null); setError(""); };

  const saveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const payload = { ...form };
    if (editingId && !payload.password) delete payload.password;
    try {
      await apiFetch<User>(
        editingId ? `/auth/users/${editingId}` : "/auth/users",
        { method: editingId ? "PUT" : "POST", body: JSON.stringify(payload) },
      );
      await loadUsers();
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : "User save failed");
    }
  };

  const editUser = (user: User) => {
    setEditingId(user.id);
    setForm({ name: user.name, email: user.email, password: "", role: user.role });
  };

  const deleteUser = async (userId: number) => {
    if (!window.confirm("Delete this user?")) return;
    await apiFetch(`/auth/users/${userId}`, { method: "DELETE" });
    await loadUsers();
  };

  if (loading || !currentUser) return (
    <div className="flex flex-col items-center justify-center py-20">
      <Loader2 className="h-8 w-8 animate-spin text-slate-900 dark:text-white" />
      <p className="mt-4 text-[13px] font-medium text-slate-500 dark:text-slate-400">
        Loading users...
      </p>
    </div>
  );

  if (currentUser.role?.toUpperCase() !== "ADMIN") return (
    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-400">
      Admin access required.
    </div>
  );

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <p className="mb-1 text-[10px] font-medium uppercase tracking-widest text-slate-400">
            Admin
          </p>
          <h1 className="text-[22px] font-medium text-slate-950 dark:text-white">
            Users
          </h1>
        </div>
        <div className="flex gap-2">
          {[
            { href: "/admin", label: "Dashboard" },
            { href: "/admin/products", label: "Products" },
            { href: "/admin/orders", label: "Orders" },
          ].map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              style={{ textDecoration: "none" }}
              className="rounded-lg border border-slate-200 px-3 py-2 text-[12px] font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {label}
            </Link>
          ))}
        </div>
      </div>

      {/* Form */}
      <section className="mb-8 rounded-2xl border border-slate-200 p-6 dark:border-slate-800">
        <h2 className="mb-5 text-[15px] font-medium text-slate-950 dark:text-white">
          {editingId ? "Edit user" : "Create user"}
        </h2>

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-[12px] text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-400">
            {error}
          </div>
        )}

        <form onSubmit={saveUser} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className={labelClass}>Name</label>
              <input
                className={inputClass}
                placeholder="Full name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div>
              <label className={labelClass}>Email</label>
              <input
                type="email"
                className={inputClass}
                placeholder="user@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>
            <div>
              <label className={labelClass}>Password</label>
              <input
                type="password"
                className={inputClass}
                placeholder={editingId ? "Leave empty to keep" : "Password"}
                value={form.password ?? ""}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required={!editingId}
              />
            </div>
            <div>
              <label className={labelClass}>Role</label>
              <select
                className={inputClass}
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
              >
                <option value="customer">Customer</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              className="rounded-lg bg-slate-950 px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
            >
              {editingId ? "Update user" : "Create user"}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border border-slate-200 px-4 py-2.5 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900">
                {["ID", "Name", "Email", "Role", ""].map((h) => (
                  <th
                    key={h}
                    className="px-4 py-3 text-[11px] font-medium uppercase tracking-widest text-slate-400"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {paginatedUsers.map((user) => (
                <tr
                  key={user.id}
                  className="bg-white transition hover:bg-slate-50 dark:bg-slate-950 dark:hover:bg-slate-900"
                >
                  <td className="px-4 py-3 text-[12px] text-slate-400">
                    #{user.id}
                  </td>
                  <td className="px-4 py-3 text-[13px] font-medium text-slate-950 dark:text-white">
                    {user.name}
                  </td>
                  <td className="px-4 py-3 text-[13px] text-slate-500">
                    {user.email}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      user.role?.toUpperCase() === "ADMIN"
                        ? "bg-slate-950 text-white dark:bg-white dark:text-slate-955"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                    }`}>
                      {user.role}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => editUser(user)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-slate-400 hover:text-slate-955 dark:border-slate-700 dark:hover:border-slate-500 dark:hover:text-white"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteUser(user.id)}
                        disabled={user.id === currentUser.id}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-red-400 transition hover:border-red-300 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense fallback={<div className="py-5 text-slate-500">Loading users...</div>}>
      <AdminUsersPageContent />
    </Suspense>
  );
}