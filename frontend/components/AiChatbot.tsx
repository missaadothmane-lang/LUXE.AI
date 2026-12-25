"use client";

import Link from "next/link";
import Image from "next/image";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  Sparkles,
  Send,
  X,
  MessageCircle,
  ArrowUpRight,
  Heart,
  ShoppingBag,
  Star,
  ArrowLeft,
  Check,
  Loader2,
  ShoppingCart,
} from "lucide-react";

import { api, type ChatbotResponse, type Product } from "@/lib/api";
import { money } from "@/lib/api";
import { getStyleProfile } from "@/lib/style";
import { addWishlistItem, removeWishlistItem, readWishlist } from "@/lib/wishlist";

type ChatMessage = {
  id: number;
  role: "user" | "assistant";
  text: string;
  provider?: string;
  products?: Product[];
};

const STARTER_MESSAGES: ChatMessage[] = [
  {
    id: 1,
    role: "assistant",
    text: "Bonjour. Je suis votre conseiller personnel LUXE.AI. Comment puis-je vous aider aujourd'hui ?",
    provider: "assistant",
  },
];

const QUICK_SUGGESTIONS = [
  "Montres élégantes",
  "Manteau d'hiver",
  "Pulls chauds en laine",
  "Sélection best-sellers",
];

export default function AiChatbot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(STARTER_MESSAGES);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [wishlistIds, setWishlistIds] = useState<Set<number>>(new Set());
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [addingToCartId, setAddingToCartId] = useState<number | null>(null);
  const [addedToCartId, setAddedToCartId] = useState<number | null>(null);

  const styleProfile = useMemo(() => {
    if (!open) return null;
    return getStyleProfile();
  }, [open]);

  useEffect(() => {
    const loadWishlist = () => {
      const list = readWishlist();
      setWishlistIds(new Set(list.map((p) => p.id)));
    };
    loadWishlist();
    window.addEventListener("wishlist-changed", loadWishlist);
    return () => window.removeEventListener("wishlist-changed", loadWishlist);
  }, []);

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    const closeOnEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOpen(false); setSelectedProduct(null); }
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("keydown", closeOnEscape); };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    messagesEndRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages, loading, open]);

  const handleSendMessage = async (textToSend: string) => {
    const message = textToSend.trim();
    if (!message || loading) return;

    setMessages((c) => [...c, { id: Date.now(), role: "user", text: message }]);
    setInput("");
    setLoading(true);

    try {
      const response = await api.post<ChatbotResponse>("/api/ai/chat", {
        message,
        profile: styleProfile,
      });
      setMessages((c) => [
        ...c,
        { id: Date.now() + 1, role: "assistant", text: response.reply, provider: response.provider, products: response.products },
      ]);
    } catch (error) {
      setMessages((c) => [
        ...c,
        { id: Date.now() + 1, role: "assistant", text: error instanceof Error ? error.message : "Le chatbot est temporairement indisponible.", provider: "error" },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleWishlist = (product: Product, e?: React.MouseEvent) => {
    e?.preventDefault(); e?.stopPropagation();
    if (wishlistIds.has(product.id)) {
      removeWishlistItem(product.id);
      setWishlistIds((prev) => { const next = new Set(prev); next.delete(product.id); return next; });
    } else {
      addWishlistItem(product);
      setWishlistIds((prev) => new Set(prev).add(product.id));
    }
  };

  const handleAddToCart = async (product: Product, e?: React.MouseEvent) => {
    e?.preventDefault(); e?.stopPropagation();
    if (addingToCartId !== null) return;
    setAddingToCartId(product.id);
    try {
      await api.post("/cart", { product_id: product.id, quantity: 1 });
      setAddedToCartId(product.id);
      window.dispatchEvent(new Event("cart-changed"));
      setTimeout(() => setAddedToCartId(null), 2000);
    } catch {
      alert("Veuillez vous connecter pour ajouter des articles au panier.");
    } finally {
      setAddingToCartId(null);
    }
  };

  const handleAskAboutProduct = (product: Product, prompt: string) => {
    setSelectedProduct(null);
    handleSendMessage(prompt);
  };

  const onFormSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    handleSendMessage(input);
  };

  return (
    <div className="ai-chatbot" data-open={open}>
      {open && (
        <section
          className="
            ai-chatbot__panel flex flex-col overflow-hidden
            rounded-2xl border border-slate-200/60 dark:border-slate-800/60
            shadow-[0_8px_40px_-8px_rgba(0,0,0,0.18)] dark:shadow-[0_8px_40px_-8px_rgba(0,0,0,0.6)]
            bg-white dark:bg-[#0c0c0e]
          "
          style={{ height: 540, maxHeight: "calc(100vh - 6.5rem)" }}
          aria-label="AI shopping chatbot"
          role="dialog"
        >
          {/* ── Header ── */}
          <header className="flex items-center justify-between px-4 py-3 bg-[#0f0f11] shrink-0">
            {selectedProduct ? (
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedProduct(null)}
                  className="h-7 w-7 rounded-lg flex items-center justify-center text-white/40 hover:bg-white/10 hover:text-white transition cursor-pointer"
                  aria-label="Retour"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                </button>
                <div>
                  <p className="text-[9px] font-semibold uppercase tracking-widest text-white/35">Aperçu produit</p>
                  <h2 className="text-[13px] font-medium text-white truncate max-w-[180px]">{selectedProduct.name}</h2>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <div className="relative h-8 w-8 rounded-full bg-white/8 flex items-center justify-center">
                  <Sparkles className="h-3.5 w-3.5 text-white" />
                  <span className="absolute -bottom-0.5 -right-0.5 flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500 border-2 border-[#0f0f11]" />
                  </span>
                </div>
                <div>
                  <p className="text-[9px] font-semibold uppercase tracking-widest text-white/35">Assistant IA</p>
                  <h2 className="text-[13px] font-medium text-white">Shopping Advisor</h2>
                </div>
              </div>
            )}
            <button
              type="button"
              className="h-7 w-7 rounded-lg flex items-center justify-center text-white/40 hover:bg-white/10 hover:text-white transition cursor-pointer"
              onClick={() => { setOpen(false); setSelectedProduct(null); }}
              aria-label="Fermer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </header>

          {/* ── Product Quick View ── */}
          {selectedProduct ? (
            <div className="flex-1 flex flex-col min-h-0 bg-white dark:bg-[#0c0c0e]">
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {/* Image */}
                <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800/60 flex items-center justify-center">
                  <Image src={selectedProduct.image} alt={selectedProduct.name} fill className="object-contain p-4" />
                  <button
                    type="button"
                    onClick={(e) => handleToggleWishlist(selectedProduct, e)}
                    className="absolute top-2.5 right-2.5 h-8 w-8 rounded-full bg-white dark:bg-slate-900 shadow-sm border border-slate-100 dark:border-slate-800 flex items-center justify-center hover:scale-105 active:scale-95 transition cursor-pointer"
                    aria-label={wishlistIds.has(selectedProduct.id) ? "Retirer des favoris" : "Ajouter aux favoris"}
                  >
                    <Heart className={`h-4 w-4 transition-colors ${wishlistIds.has(selectedProduct.id) ? "fill-red-500 text-red-500" : "text-slate-400"}`} />
                  </button>
                </div>

                {/* Info */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[9px] font-semibold uppercase tracking-widest text-slate-400">{selectedProduct.category}</span>
                    {selectedProduct.stock > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/30 px-2 py-0.5 text-[9px] font-semibold text-emerald-600 dark:text-emerald-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        En stock
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 dark:bg-red-950/30 px-2 py-0.5 text-[9px] font-semibold text-red-600 dark:text-red-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                        Rupture
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-medium text-slate-900 dark:text-white">{selectedProduct.name}</h3>
                  <div className="flex items-center gap-1.5 mt-1.5">
                    <div className="flex">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className={`h-3 w-3 ${i < Math.round(selectedProduct.rating) ? "fill-amber-400 text-amber-400" : "text-slate-200 dark:text-slate-700"}`} />
                      ))}
                    </div>
                    <span className="text-[11px] text-slate-400">{selectedProduct.rating.toFixed(1)}</span>
                  </div>
                </div>

                {/* Description */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/60">
                  <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest mb-1.5">Description</p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">{selectedProduct.description}</p>
                </div>

                {/* AI questions */}
                <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/20 p-3.5">
                  <div className="flex items-center gap-1.5 mb-2.5">
                    <Sparkles className="h-3 w-3 text-slate-600 dark:text-slate-400" />
                    <span className="text-[9px] font-semibold uppercase tracking-widest text-slate-500">Poser une question</span>
                  </div>
                  <div className="space-y-1.5">
                    {[
                      `Peux-tu m'en dire plus sur "${selectedProduct.name}" ?`,
                      `Quels sont les points forts de "${selectedProduct.name}" ?`,
                      `Propose des articles pour compléter ce look.`,
                    ].map((s, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleAskAboutProduct(selectedProduct, s)}
                        className="w-full text-left rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c0c0e] px-3 py-2 text-[10px] text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-900/40 transition cursor-pointer"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Footer CTA */}
              <div className="p-3 border-t border-slate-100 dark:border-slate-800/60 bg-white dark:bg-[#0c0c0e] flex items-center gap-3 shrink-0">
                <div>
                  <p className="text-[9px] font-semibold uppercase tracking-widest text-slate-400">Prix</p>
                  <p className="text-base font-semibold text-slate-900 dark:text-white">{money(selectedProduct.price)}</p>
                </div>
                <button
                  type="button"
                  onClick={(e) => handleAddToCart(selectedProduct, e)}
                  disabled={addingToCartId === selectedProduct.id || selectedProduct.stock <= 0}
                  className={`flex-1 h-10 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-40 ${
                    addedToCartId === selectedProduct.id
                      ? "bg-emerald-500 text-white"
                      : "bg-[#0f0f11] text-white hover:bg-slate-800 dark:hover:bg-slate-100 dark:bg-white dark:text-slate-950"
                  }`}
                >
                  {addingToCartId === selectedProduct.id ? (
                    <><Loader2 className="h-4 w-4 animate-spin" />Ajout en cours…</>
                  ) : addedToCartId === selectedProduct.id ? (
                    <><Check className="h-4 w-4 stroke-[2.5px]" />Ajouté !</>
                  ) : (
                    <><ShoppingCart className="h-4 w-4" />Ajouter au panier</>
                  )}
                </button>
              </div>
            </div>

          ) : (
            /* ── Chat View ── */
            <>
              <div className="flex-1 overflow-y-auto bg-slate-50/60 dark:bg-[#0a0a0c] px-4 py-4 space-y-3">
                {messages.map((msg) => (
                  <div key={msg.id} className="space-y-2">
                    <div className={`flex items-end gap-2 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
                      {msg.role === "assistant" && (
                        <div className="h-6 w-6 rounded-full bg-[#0f0f11] flex items-center justify-center flex-shrink-0">
                          <Sparkles className="h-3 w-3 text-white" />
                        </div>
                      )}
                      <div
                        className={`max-w-[80%] px-3.5 py-2.5 text-xs leading-relaxed ${
                          msg.role === "user"
                            ? "bg-[#0f0f11] text-white rounded-2xl rounded-br-[4px]"
                            : "bg-white dark:bg-[#161618] text-slate-800 dark:text-slate-100 border border-slate-100/80 dark:border-slate-800/60 rounded-2xl rounded-bl-[4px]"
                        }`}
                        style={{ width: "fit-content" }}
                      >
                        <p className="whitespace-pre-line">{msg.text}</p>
                        {msg.provider && msg.role === "assistant" && msg.provider !== "assistant" && (
                          <span className="mt-1 block text-[8px] font-semibold uppercase tracking-wider text-slate-400">via {msg.provider}</span>
                        )}
                      </div>
                    </div>

                    {/* Product cards */}
                    {msg.products && msg.products.length > 0 && (
                      <div className="flex gap-2.5 overflow-x-auto pb-2 pt-0.5 pl-8 -mx-1 px-1 scrollbar-thin">
                        {msg.products.map((p) => {
                          const isFav = wishlistIds.has(p.id);
                          const isAdding = addingToCartId === p.id;
                          const isAdded = addedToCartId === p.id;
                          return (
                            <div
                              key={p.id}
                              className="group flex-shrink-0 w-[145px] rounded-2xl border border-slate-150 dark:border-slate-800 bg-white dark:bg-[#161618] overflow-hidden hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-200"
                            >
                              {/* Image */}
                              <div
                                onClick={() => setSelectedProduct(p)}
                                className="relative h-[88px] bg-slate-50 dark:bg-slate-900/60 flex items-center justify-center cursor-pointer"
                              >
                                <Image src={p.image} alt={p.name} fill sizes="145px" className="object-contain p-2 transition-transform duration-300 group-hover:scale-105" />
                                <button
                                  type="button"
                                  onClick={(e) => handleToggleWishlist(p, e)}
                                  className="absolute top-1.5 right-1.5 h-6 w-6 rounded-full bg-white/95 dark:bg-slate-900/90 border border-slate-100 dark:border-slate-800 flex items-center justify-center hover:scale-110 active:scale-95 transition cursor-pointer"
                                  aria-label={isFav ? "Retirer" : "Ajouter aux favoris"}
                                >
                                  <Heart className={`h-3 w-3 ${isFav ? "fill-red-500 text-red-500" : "text-slate-400"}`} />
                                </button>
                              </div>

                              {/* Info */}
                              <div className="p-2.5">
                                <p className="text-[8.5px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500">{p.category}</p>
                                <p
                                  className="text-[10.5px] font-medium text-slate-900 dark:text-white mt-0.5 truncate cursor-pointer hover:text-slate-600 dark:hover:text-slate-300 transition"
                                  title={p.name}
                                  onClick={() => setSelectedProduct(p)}
                                >
                                  {p.name}
                                </p>
                                <div className="flex items-center gap-0.5 mt-1 mb-2">
                                  {[...Array(5)].map((_, i) => (
                                    <Star key={i} className={`h-2.5 w-2.5 ${i < Math.round(p.rating) ? "fill-amber-400 text-amber-400" : "text-slate-200 dark:text-slate-700"}`} />
                                  ))}
                                  <span className="text-[9px] text-slate-400 ml-0.5">{p.rating.toFixed(1)}</span>
                                </div>
                                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/60">
                                  <span className="text-[11px] font-semibold text-slate-900 dark:text-white">{money(p.price)}</span>
                                  <div className="flex gap-1">
                                    <button
                                      type="button"
                                      onClick={(e) => handleAddToCart(p, e)}
                                      disabled={isAdding || p.stock <= 0}
                                      className={`h-6 w-6 rounded-lg flex items-center justify-center transition cursor-pointer ${isAdded ? "bg-emerald-500 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-900 hover:text-white dark:hover:bg-white dark:hover:text-slate-950"}`}
                                      title="Ajouter au panier"
                                    >
                                      {isAdding ? <Loader2 className="h-3 w-3 animate-spin" /> : isAdded ? <Check className="h-3 w-3 stroke-[3px]" /> : <ShoppingBag className="h-3 w-3" />}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setSelectedProduct(p)}
                                      className="h-6 px-2 rounded-lg bg-[#0f0f11] dark:bg-white text-white dark:text-slate-950 text-[9px] font-semibold flex items-center gap-0.5 hover:bg-slate-700 dark:hover:bg-slate-100 transition cursor-pointer"
                                    >
                                      Voir <ArrowUpRight className="h-2.5 w-2.5" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}

                {/* Typing indicator */}
                {loading && (
                  <div className="flex gap-1.5 items-center bg-white dark:bg-[#161618] border border-slate-100 dark:border-slate-800 rounded-2xl rounded-bl-[4px] px-4 py-3 w-fit">
                    {[0, 150, 300].map((delay) => (
                      <div key={delay} className="h-1.5 w-1.5 rounded-full bg-slate-400 dark:bg-slate-500 animate-bounce" style={{ animationDelay: `${delay}ms` }} />
                    ))}
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Suggestion chips */}
              {messages.length === 1 && !loading && (
                <div className="px-4 pt-3 pb-2.5 border-t border-slate-100/80 dark:border-slate-800/60 bg-white dark:bg-[#0c0c0e] shrink-0">
                  <p className="text-[9px] font-semibold uppercase tracking-widest text-slate-400 mb-2">Suggestions</p>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_SUGGESTIONS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => handleSendMessage(s)}
                        className="rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c0c0e] px-3 py-1.5 text-[10px] text-slate-600 dark:text-slate-400 hover:border-slate-400 dark:hover:border-slate-600 hover:text-slate-900 dark:hover:text-white transition cursor-pointer"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Input form */}
              <form
                className="flex gap-2 px-3 py-2.5 border-t border-slate-100/80 dark:border-slate-800/60 bg-white dark:bg-[#0c0c0e] shrink-0"
                onSubmit={onFormSubmit}
              >
                <input
                  ref={inputRef}
                  className="
                    flex-1 h-10 rounded-xl text-xs px-3.5
                    border border-slate-200/80 dark:border-slate-800
                    bg-slate-50 dark:bg-slate-900/50
                    text-slate-900 dark:text-white
                    placeholder:text-slate-400 dark:placeholder:text-slate-500
                    focus:outline-none focus:border-slate-400 dark:focus:border-slate-600
                    focus:bg-white dark:focus:bg-[#161618]
                    transition
                  "
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Écrivez un message…"
                  aria-label="Message"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || loading}
                  className="h-10 w-10 rounded-xl bg-[#0f0f11] dark:bg-white text-white dark:text-slate-950 flex items-center justify-center hover:bg-slate-800 dark:hover:bg-slate-100 transition disabled:opacity-35 cursor-pointer flex-shrink-0"
                  aria-label="Envoyer"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </>
          )}
        </section>
      )}

      {/* Launcher */}
      <button
        type="button"
        className="ai-chatbot__launcher h-13 w-13 rounded-full bg-[#0f0f11] dark:bg-white text-white dark:text-slate-950 shadow-xl flex items-center justify-center hover:scale-105 active:scale-95 transition pointer-events-auto cursor-pointer"
        onClick={() => setOpen((v) => !v)}
        aria-label="Ouvrir le chatbot"
        aria-expanded={open}
      >
        {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
      </button>
    </div>
  );
}