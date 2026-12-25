"use client";

import { useEffect, useMemo, useState } from "react";

import Card, { Skeleton } from "@/components/Card";
import DataTable, { type Column } from "@/components/DataTable";
import Toast from "@/components/Toast";
import { api, type User } from "@/lib/api";
import { statusClass } from "@/lib/utils";

const pageSize = 8;

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState("");

  const loadUsers = () => {
    setLoading(true);
    api
      .get<User[]>("/api/admin/users?size=100")
      .then(setUsers)
      .catch(() => setUsers([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    void Promise.resolve().then(loadUsers);
  }, []);

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const roleMatch =
        roleFilter === "ALL" || user.role?.toUpperCase() === roleFilter;
      const statusMatch =
        statusFilter === "ALL" || user.status?.toUpperCase() === statusFilter;
      return roleMatch && statusMatch;
    });
  }, [roleFilter, statusFilter, users]);

  const pagedUsers = filteredUsers.slice(
    (page - 1) * pageSize,
    page * pageSize,
  );
  const pageCount = Math.max(1, Math.ceil(filteredUsers.length / pageSize));

  const disableUser = async (user: User) => {
    await api.put<User>(`/api/admin/users/${user.id}`, { status: "DISABLED" });
    setToast(`${user.name} disabled`);
    loadUsers();
  };

  const columns: Column<User>[] = [
    {
      key: "name",
      header: "Name",
      render: (user) => <span className="font-medium">{user.name}</span>,
    },
    { key: "email", header: "Email", render: (user) => user.email },
    {
      key: "role",
      header: "Role",
      render: (user) => (
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold dark:bg-slate-800">
          {user.role}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (user) => (
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(user.status ?? "ACTIVE")}`}
        >
          {user.status ?? "ACTIVE"}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (user) => (
        <div className="flex justify-end gap-2">
          <button
            className="rounded-xl border border-slate-200 px-3 py-1.5 text-sm transition hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
            type="button"
          >
            Edit
          </button>
          <button
            className="rounded-xl border border-red-200 px-3 py-1.5 text-sm text-red-600 transition hover:bg-red-50 dark:border-red-400/30 dark:hover:bg-red-400/10"
            onClick={() => disableUser(user)}
            type="button"
          >
            Disable
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-slate-950 dark:text-white">
          Users
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Manage account roles, customer status, and administrative access.
        </p>
      </div>
      <Card className="mb-5 p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <select
            className="h-11 rounded-2xl border border-slate-200 bg-white px-4 text-sm dark:border-slate-800 dark:bg-slate-900"
            value={roleFilter}
            onChange={(event) => {
              setRoleFilter(event.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">All roles</option>
            <option value="ADMIN">Admin</option>
            <option value="CLIENT">Client</option>
          </select>
          <select
            className="h-11 rounded-2xl border border-slate-200 bg-white px-4 text-sm dark:border-slate-800 dark:bg-slate-900"
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setPage(1);
            }}
          >
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="DISABLED">Disabled</option>
          </select>
        </div>
      </Card>

      {loading ? (
        <Skeleton className="h-96" />
      ) : (
        <DataTable columns={columns} data={pagedUsers} />
      )}

      <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
        <span>
          Page {page} of {pageCount}
        </span>
        <div className="flex gap-2">
          <button
            className="rounded-xl border border-slate-200 px-3 py-2 transition disabled:opacity-40 dark:border-slate-800"
            disabled={page === 1}
            onClick={() => setPage((value) => value - 1)}
            type="button"
          >
            Previous
          </button>
          <button
            className="rounded-xl border border-slate-200 px-3 py-2 transition disabled:opacity-40 dark:border-slate-800"
            disabled={page === pageCount}
            onClick={() => setPage((value) => value + 1)}
            type="button"
          >
            Next
          </button>
        </div>
      </div>

      {toast && <Toast message={toast} onClose={() => setToast("")} />}
    </div>
  );
}
