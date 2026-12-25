"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import {
  User as UserIcon,
  Mail,
  MapPin,
  Calendar,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Clock,
  CreditCard,
  Package,
  Edit2,
  ShoppingBag
} from "lucide-react";

import Modal from "@/components/Modal";
import Toast from "@/components/Toast";
import { apiFetch, money, type Order, type User } from "@/lib/api";
import { saveSession } from "@/lib/auth";
import { shortDate } from "@/lib/utils";

type AuthResponse = {
  access_token: string;
  user: User;
};

type ProfileForm = {
  name: string;
  email: string;
  address: string;
  city: string;
  password: string;
};

function profileFormFromUser(user: User): ProfileForm {
  return {
    name: user.name,
    email: user.email,
    address: user.address ?? "",
    city: user.city ?? "",
    password: "",
  };
}

export default function ProfilePage() {
  const [user, setUser] = useState<User | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [activeTab, setActiveTab] = useState<"profile" | "orders">("profile");
  const [editOpen, setEditOpen] = useState(false);
  const [profileForm, setProfileForm] = useState<ProfileForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState("");
  const [expandedOrders, setExpandedOrders] = useState<Set<number>>(new Set());

  useEffect(() => {
    apiFetch<User>("/auth/me")
      .then(setUser)
      .catch(() => setUser(null));
    apiFetch<Order[]>("/orders")
      .then(setOrders)
      .catch(() => setOrders([]));
  }, []);

  const openEditProfile = () => {
    if (!user) return;
    setProfileForm(profileFormFromUser(user));
    setFormError("");
    setEditOpen(true);
  };

  const closeEditProfile = () => {
    if (saving) return;
    setEditOpen(false);
    setProfileForm(null);
    setFormError("");
  };

  const updateProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!profileForm) return;

    setSaving(true);
    setFormError("");

    const payload = {
      name: profileForm.name,
      email: profileForm.email,
      address: profileForm.address,
      city: profileForm.city,
      ...(profileForm.password ? { password: profileForm.password } : {}),
    };

    try {
      const data = await apiFetch<AuthResponse>("/auth/me", {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      saveSession(data.access_token, data.user);
      setUser(data.user);
      setEditOpen(false);
      setProfileForm(null);
      setToast("Profile updated successfully");
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Profile update failed");
    } finally {
      setSaving(false);
    }
  };

  const toggleOrder = (orderId: number) => {
    setExpandedOrders((prev) => {
      const next = new Set(prev);
      if (next.has(orderId)) {
        next.delete(orderId);
      } else {
        next.add(orderId);
      }
      return next;
    });
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
  };

  const getStatusBadgeClass = (status: string) => {
    const s = status.toUpperCase();
    if (s === "DELIVERED" || s === "PAID" || s === "SHIPPED") {
      return "bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/30";
    }
    if (s === "CANCELLED") {
      return "bg-rose-50 text-rose-700 border-rose-100 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/30";
    }
    return "bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/30";
  };

  return (
    <main className="min-h-screen bg-slate-50/50 dark:bg-slate-950/40 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {!user ? (
          <div className="rounded-2xl border border-amber-200/80 bg-amber-50/60 p-6 text-center shadow-sm dark:border-amber-900/40 dark:bg-amber-950/20">
            <h3 className="text-sm font-semibold text-amber-900 dark:text-amber-400 mb-2">Authentification requise</h3>
            <p className="text-xs text-amber-750 dark:text-amber-500 mb-4">Veuillez vous connecter pour accéder à votre espace client.</p>
            <Link
              href="/auth/login"
              className="inline-flex h-9 items-center justify-center rounded-xl bg-slate-950 text-white dark:bg-white dark:text-slate-950 px-5 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-slate-100 transition shadow-sm"
            >
              Se connecter
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            {/* User Hero Banner */}
            <div className="relative overflow-hidden rounded-3xl border border-slate-200/60 bg-white dark:border-slate-800/80 dark:bg-slate-900/60 p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row items-center gap-6">
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center text-white text-2xl font-bold shadow-md">
                {getInitials(user.name)}
              </div>
              <div className="text-center sm:text-left space-y-1 min-w-0 flex-1">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <h1 className="text-xl font-bold text-slate-900 dark:text-white truncate">{user.name}</h1>
                  <span className="inline-flex max-w-max items-center rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[10px] font-bold text-slate-600 dark:text-slate-300 tracking-wider uppercase">
                    {user.role}
                  </span>
                </div>
                <p className="text-xs text-slate-400 dark:text-slate-500">{user.email}</p>
              </div>
            </div>

            {/* Tab Switcher */}
            <div className="flex border-b border-slate-200 dark:border-slate-800">
              <button
                onClick={() => setActiveTab("profile")}
                className={`pb-4 px-6 text-sm font-semibold border-b-2 transition-all duration-300 ${
                  activeTab === "profile"
                    ? "border-slate-900 dark:border-white text-slate-900 dark:text-white"
                    : "border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-350"
                }`}
              >
                Mon Profil
              </button>
              <button
                onClick={() => setActiveTab("orders")}
                className={`pb-4 px-6 text-sm font-semibold border-b-2 transition-all duration-300 ${
                  activeTab === "orders"
                    ? "border-slate-900 dark:border-white text-slate-900 dark:text-white"
                    : "border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-350"
                }`}
              >
                Historique des Commandes ({orders.length})
              </button>
            </div>

            {/* Profile Tab */}
            {activeTab === "profile" && (
              <div className="rounded-3xl border border-slate-200/60 bg-white dark:border-slate-800/80 dark:bg-slate-900/60 p-6 sm:p-8 shadow-sm space-y-6">
                <div>
                  <h2 className="text-md font-bold text-slate-900 dark:text-white mb-1">Informations du compte</h2>
                  <p className="text-xs text-slate-400 dark:text-slate-500">Gérez les détails de votre profil et votre adresse.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Item: Name */}
                  <div className="flex items-start gap-4 p-4 rounded-2xl border border-slate-100 dark:border-slate-800/60 bg-slate-50/40 dark:bg-slate-950/10">
                    <div className="p-2 rounded-xl bg-indigo-50 text-indigo-500 dark:bg-indigo-950/30 dark:text-indigo-400 shrink-0">
                      <UserIcon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Nom Complet</p>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-1">{user.name}</p>
                    </div>
                  </div>

                  {/* Item: Email */}
                  <div className="flex items-start gap-4 p-4 rounded-2xl border border-slate-100 dark:border-slate-800/60 bg-slate-50/40 dark:bg-slate-950/10">
                    <div className="p-2 rounded-xl bg-purple-50 text-purple-500 dark:bg-purple-950/30 dark:text-purple-400 shrink-0">
                      <Mail className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Adresse Email</p>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-1">{user.email}</p>
                    </div>
                  </div>

                  {/* Item: Address */}
                  <div className="flex items-start gap-4 p-4 rounded-2xl border border-slate-100 dark:border-slate-800/60 bg-slate-50/40 dark:bg-slate-950/10">
                    <div className="p-2 rounded-xl bg-rose-50 text-rose-500 dark:bg-rose-950/30 dark:text-rose-400 shrink-0">
                      <MapPin className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Adresse</p>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-1">{user.address || "Non spécifiée"}</p>
                    </div>
                  </div>

                  {/* Item: City */}
                  <div className="flex items-start gap-4 p-4 rounded-2xl border border-slate-100 dark:border-slate-800/60 bg-slate-50/40 dark:bg-slate-950/10">
                    <div className="p-2 rounded-xl bg-amber-50 text-amber-500 dark:bg-amber-950/30 dark:text-amber-400 shrink-0">
                      <MapPin className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Ville</p>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-1">{user.city || "Non spécifiée"}</p>
                    </div>
                  </div>

                  {/* Item: Role */}
                  <div className="flex items-start gap-4 p-4 rounded-2xl border border-slate-100 dark:border-slate-800/60 bg-slate-50/40 dark:bg-slate-950/10">
                    <div className="p-2 rounded-xl bg-emerald-50 text-emerald-500 dark:bg-emerald-950/30 dark:text-emerald-400 shrink-0">
                      <ShieldCheck className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Rôle Compte</p>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-1 text-capitalize">{user.role}</p>
                    </div>
                  </div>

                  {/* Item: Created At */}
                  <div className="flex items-start gap-4 p-4 rounded-2xl border border-slate-100 dark:border-slate-800/60 bg-slate-50/40 dark:bg-slate-950/10">
                    <div className="p-2 rounded-xl bg-sky-50 text-sky-500 dark:bg-sky-400 shrink-0">
                      <Calendar className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Membre Depuis</p>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-1">
                        {user.created_at ? shortDate(user.created_at) : "Non spécifié"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                  <button
                    type="button"
                    className="inline-flex h-9 items-center gap-2 rounded-xl bg-slate-950 text-white dark:bg-white dark:text-slate-950 px-4 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-slate-100 transition shadow-sm cursor-pointer"
                    onClick={openEditProfile}
                  >
                    <Edit2 className="h-3 w-3" />
                    Modifier le Profil
                  </button>
                </div>
              </div>
            )}

            {/* Orders Tab */}
            {activeTab === "orders" && (
              <div className="space-y-4">
                {orders.length === 0 ? (
                  <div className="rounded-3xl border border-slate-200/60 bg-white dark:border-slate-800/80 dark:bg-slate-900/60 p-10 text-center shadow-sm flex flex-col items-center justify-center space-y-4">
                    <div className="h-12 w-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500">
                      <ShoppingBag className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Aucune commande</h3>
                      <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Vous n&apos;avez pas encore passé de commande.</p>
                    </div>
                    <Link
                      href="/products"
                      className="inline-flex h-9 items-center justify-center rounded-xl bg-slate-950 text-white dark:bg-white dark:text-slate-950 px-5 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-slate-100 transition shadow-sm"
                    >
                      Découvrir nos produits
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {orders.map((order) => {
                      const isExpanded = expandedOrders.has(order.id);
                      return (
                        <div
                          key={order.id}
                          className="rounded-2xl border border-slate-200/60 bg-white dark:border-slate-800/85 dark:bg-slate-900/60 overflow-hidden shadow-sm transition-all duration-200 hover:border-slate-300 dark:hover:border-slate-700"
                        >
                          {/* Accordion Header */}
                          <div
                            onClick={() => toggleOrder(order.id)}
                            className="p-4 sm:p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 cursor-pointer hover:bg-slate-50/50 dark:hover:bg-slate-950/10 transition"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold text-slate-900 dark:text-white">Commande #{order.id}</span>
                                <span className="text-[10px] text-slate-400">
                                  {shortDate(order.created_at)}
                                </span>
                              </div>
                              <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate max-w-[250px] sm:max-w-xs">
                                Expédié à: {order.customer_name ?? user.name}, {order.city}
                              </p>
                            </div>
                            <div className="flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto shrink-0">
                              <div className="text-left sm:text-right space-y-0.5">
                                <p className="text-xs font-bold text-slate-950 dark:text-white">
                                  {money(order.total_price ?? order.total ?? 0)}
                                </p>
                                <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[9px] font-semibold ${getStatusBadgeClass(order.status)}`}>
                                  {order.status}
                                </span>
                              </div>
                              <div className="text-slate-400 dark:text-slate-500">
                                {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                              </div>
                            </div>
                          </div>

                          {/* Accordion Body: Ordered Items */}
                          {isExpanded && (
                            <div className="border-t border-slate-100 dark:border-slate-800 p-4 sm:p-5 bg-slate-50/30 dark:bg-slate-950/15 space-y-4">
                              <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Détail des Articles</h4>
                              <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
                                {(order.items ?? []).map((item) => (
                                  <div key={item.id} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
                                    <div className="flex items-center gap-3.5 min-w-0">
                                      {item.product?.image ? (
                                        <div className="relative h-11 w-11 rounded-lg overflow-hidden border border-slate-100 dark:border-slate-800 shrink-0 bg-white dark:bg-slate-900">
                                          <Image
                                            src={item.product.image}
                                            alt={item.product.name}
                                            fill
                                            sizes="44px"
                                            className="object-contain p-1"
                                          />
                                        </div>
                                      ) : (
                                        <div className="h-11 w-11 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs text-slate-400 shrink-0">
                                          Img
                                        </div>
                                      )}
                                      <div className="min-w-0">
                                        <Link
                                          href={`/products/${item.product_id}`}
                                          className="text-[13px] font-medium text-slate-900 dark:text-white hover:text-indigo-500 dark:hover:text-indigo-400 transition truncate block"
                                        >
                                          {item.product?.name ?? `Produit #${item.product_id}`}
                                        </Link>
                                        <p className="text-[11px] text-slate-400 mt-0.5">
                                          {item.quantity} × {money(item.price)}
                                        </p>
                                      </div>
                                    </div>
                                    <span className="text-xs font-bold text-slate-900 dark:text-white shrink-0">
                                      {money(item.price * item.quantity)}
                                    </span>
                                  </div>
                                ))}
                                {(order.items ?? []).length === 0 && (
                                  <p className="text-xs text-slate-400 text-center py-2">Aucun article trouvé pour cette commande.</p>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Edit Profile Modal */}
      {editOpen && profileForm && (
        <Modal title="Modifier le Profil" onClose={closeEditProfile}>
          <form onSubmit={updateProfile} className="space-y-5">
            {formError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-400/25 dark:bg-red-400/10 dark:text-red-300">
                {formError}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Nom Complet</label>
                <input
                  className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 outline-none transition focus:border-slate-900 dark:border-slate-850 dark:bg-slate-950 dark:text-slate-200 dark:focus:border-white disabled:opacity-50"
                  value={profileForm.name}
                  onChange={(event) =>
                    setProfileForm({ ...profileForm, name: event.target.value })
                  }
                  required
                  disabled={saving}
                  placeholder="Ex: Jean Dupont"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Adresse Email</label>
                <input
                  type="email"
                  className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 outline-none transition focus:border-slate-900 dark:border-slate-850 dark:bg-slate-950 dark:text-slate-200 dark:focus:border-white disabled:opacity-50"
                  value={profileForm.email}
                  onChange={(event) =>
                    setProfileForm({ ...profileForm, email: event.target.value })
                  }
                  required
                  disabled={saving}
                  placeholder="Ex: jean.dupont@email.com"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Adresse</label>
                <input
                  className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 outline-none transition focus:border-slate-950 dark:bg-slate-950 dark:text-slate-200 dark:focus:border-white disabled:opacity-50"
                  value={profileForm.address}
                  onChange={(event) =>
                    setProfileForm({ ...profileForm, address: event.target.value })
                  }
                  disabled={saving}
                  placeholder="Ex: 12 Rue de la Paix"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Ville</label>
                <input
                  className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 outline-none transition focus:border-slate-950 dark:bg-slate-950 dark:text-slate-200 dark:focus:border-white disabled:opacity-50"
                  value={profileForm.city}
                  onChange={(event) =>
                    setProfileForm({ ...profileForm, city: event.target.value })
                  }
                  disabled={saving}
                  placeholder="Ex: Paris"
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Nouveau Mot de passe</label>
                <input
                  type="password"
                  className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 outline-none transition focus:border-slate-900 dark:border-slate-850 dark:bg-slate-950 dark:text-slate-200 dark:focus:border-white disabled:opacity-50"
                  placeholder="Laissez vide pour conserver le mot de passe actuel"
                  value={profileForm.password}
                  onChange={(event) =>
                    setProfileForm({ ...profileForm, password: event.target.value })
                  }
                  disabled={saving}
                />
              </div>
            </div>
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                className="inline-flex h-9 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 disabled:opacity-50"
                onClick={closeEditProfile}
                disabled={saving}
              >
                Annuler
              </button>
              <button
                type="submit"
                className="inline-flex h-9 items-center justify-center rounded-xl bg-slate-950 text-white dark:bg-white dark:text-slate-950 px-5 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-slate-100 transition shadow-sm cursor-pointer disabled:opacity-50"
                disabled={saving}
              >
                {saving ? "Enregistrement..." : "Enregistrer"}
              </button>
            </div>
          </form>
        </Modal>
      )}
      {toast && <Toast message={toast} onClose={() => setToast("")} />}
    </main>
  );
}
