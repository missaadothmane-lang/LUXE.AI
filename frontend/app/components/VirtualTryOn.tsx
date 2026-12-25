"use client";

import React, { useState, useRef } from "react";
import Image from "next/image";

/* ─── Animations ─────────────────────────────────────────────────────────────── */
const CSS = `
@keyframes fadeInScale {
  from { opacity: 0; transform: translateX(-50%) scale(0.9); }
  to   { opacity: 1; transform: translateX(-50%) scale(1);   }
}
@keyframes slideUp {
  from { opacity: 0; transform: translateY(6px); }
  to   { opacity: 1; transform: translateY(0);   }
}
@keyframes spin { to { transform: rotate(360deg); } }
`;

/* ─── Types ──────────────────────────────────────────────────────────────────── */
interface Product {
  id: number;
  name: string;
  category: string;
  price: number;
  color: string;
  image: string;
  tag?: string;
  /* Where the garment lands on the mannequin (% from top of panel) */
  overlayTop: string;
  overlayWidth: string;
  overlayPB: string; /* padding-bottom = aspect ratio for the garment box */
}

/* ─── Catalog ────────────────────────────────────────────────────────────────── */
const CATALOG: Product[] = [
  {
    id: 1, name: "Dual Hood Oversized", category: "Hoodie", price: 79, color: "Slate Grey",
    image: "/images/hoodie-grey.webp", tag: "New",
    overlayTop: "24%", overlayWidth: "72%", overlayPB: "90%",
  },
  {
    id: 2, name: "Village Royale Collegiate", category: "Sweatshirt", price: 69, color: "Cream",
    image: "/images/hoodie-cream.webp", tag: "Trending",
    overlayTop: "24%", overlayWidth: "72%", overlayPB: "90%",
  },
  {
    id: 3, name: "Trackhawks Demons", category: "Hoodie", price: 85, color: "Washed Blue",
    image: "/images/hoodie-blue.webp", tag: "Featured",
    overlayTop: "24%", overlayWidth: "72%", overlayPB: "90%",
  },
  {
    id: 4, name: "Merino Wool Overcoat", category: "Manteau", price: 450, color: "Charcoal",
    image: "/images/coat.jpg",
    overlayTop: "20%", overlayWidth: "82%", overlayPB: "128%",
  },
  {
    id: 5, name: "Aero Frame Shades", category: "Accessory", price: 185, color: "Black",
    image: "/images/glasses.jpg",
    overlayTop: "9%", overlayWidth: "44%", overlayPB: "36%",
  },
];

/* ─── Component ─────────────────────────────────────────────────────────────── */
export default function VirtualTryOn() {
  const [activeProduct, setActiveProduct]   = useState<Product | null>(null);
  const [history, setHistory]               = useState<Product[]>([]);
  const [categoryFilter, setCategoryFilter] = useState("Tous");
  const [imgKey, setImgKey]                 = useState(0);
  const [customModelUrl, setCustomModelUrl] = useState<string | null>(null);
  const [loading, setLoading]               = useState(false);
  const [modelGender, setModelGender]       = useState<"homme" | "femme">("homme");
  const fileRef = useRef<HTMLInputElement>(null);

  const categories = ["Tous", ...Array.from(new Set(CATALOG.map((p) => p.category)))];
  const filtered   = categoryFilter === "Tous" ? CATALOG : CATALOG.filter((p) => p.category === categoryFilter);

  const handleSelect = (product: Product) => {
    if (activeProduct?.id === product.id) return;
    setLoading(true);
    setHistory((prev) => activeProduct ? [activeProduct, ...prev.slice(0, 8)] : prev);
    setActiveProduct(product);
    setImgKey((k) => k + 1);
    setTimeout(() => setLoading(false), 400);
  };

  const undo  = () => {
    if (history.length === 0) { setActiveProduct(null); return; }
    const [prev, ...rest] = history;
    setActiveProduct(prev); setHistory(rest); setImgKey((k) => k + 1);
  };
  const reset = () => { setActiveProduct(null); setHistory([]); setImgKey((k) => k + 1); };
  const download = () => {
    if (!activeProduct) return;
    const a = document.createElement("a");
    a.href = activeProduct.image;
    a.download = `luxe-ai-${activeProduct.name.toLowerCase().replace(/\s+/g, "-")}.jpg`;
    a.target = "_blank"; a.click();
  };
  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => { setCustomModelUrl(reader.result as string); reset(); };
    reader.readAsDataURL(file);
  };

  /* The mannequin base */
  const mannequinSrc = customModelUrl ?? "/images/mannequin-male-realistic.svg";

  return (
    <div style={{ display: "flex", height: "calc(100vh - 72px)", background: "#f5f4f2", overflow: "hidden" }}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      {/* ══════════════════════════════════════════════════════════════
          LEFT — Mannequin
      ══════════════════════════════════════════════════════════════ */}
      <div style={{
        width: "44%", minWidth: 300,
        display: "flex", flexDirection: "column",
        background: "#ffffff",
        borderRight: "1px solid #ede9e4",
        overflow: "hidden",
      }}>

        {/* Header */}
        <div style={{ padding: "14px 20px 10px", borderBottom: "1px solid #ede9e4", flexShrink: 0 }}>
          <p style={{ fontSize: 9, letterSpacing: "0.2em", color: "#b0aca8", textTransform: "uppercase", margin: "0 0 2px" }}>
            Virtual Try-On
          </p>
          <h1 style={{ fontSize: 17, fontWeight: 700, color: "#1a1612", margin: 0 }}>Essayage virtuel</h1>
        </div>

        {/* Options */}
        <div style={{ padding: "9px 18px", borderBottom: "1px solid #ede9e4", flexShrink: 0, display: "flex", gap: 7, alignItems: "center" }}>
          <span style={{ fontSize: 9, letterSpacing: "0.15em", color: "#b0aca8", textTransform: "uppercase", fontWeight: 700, marginRight: 2 }}>
            CHOISIR LE MODÈLE
          </span>
          <button onClick={() => { setCustomModelUrl(null); reset(); }} style={{
            padding: "5px 14px", borderRadius: 20, fontSize: 10, fontWeight: 700, cursor: "pointer",
            border: !customModelUrl ? "2px solid #1a1612" : "1.5px solid #e0dcd8",
            background: !customModelUrl ? "#1a1612" : "#fff",
            color: !customModelUrl ? "#fff" : "#2a2622", transition: "all 0.18s",
          }}>
            Modèle Homme 1
          </button>
          <button onClick={() => fileRef.current?.click()} style={{
            padding: "5px 14px", borderRadius: 20, fontSize: 10, fontWeight: 700, cursor: "pointer",
            border: customModelUrl ? "2px solid #1a1612" : "1.5px dashed #c4c0bc",
            background: customModelUrl ? "#1a1612" : "transparent",
            color: customModelUrl ? "#fff" : "#6a6460", transition: "all 0.18s",
          }}>
            {customModelUrl ? "✓ Ma photo" : "+ Ma photo"}
          </button>
          <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handleUpload} />
        </div>

        {/* ── Mannequin display ── */}
        <div style={{
          flex: 1, position: "relative", overflow: "hidden",
          background: "#f0ede8", /* neutral warm grey - good for mannequin contrast */
        }}>

          {/* Spinner */}
          {loading && (
            <div style={{
              position: "absolute", inset: 0, zIndex: 10,
              background: "rgba(255,255,255,0.75)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <div style={{
                width: 32, height: 32, borderRadius: "50%",
                border: "3px solid #e0dcd8", borderTopColor: "#1a1612",
                animation: "spin 0.65s linear infinite",
              }} />
            </div>
          )}

          {/* Base — mannequin SVG */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={mannequinSrc}
            alt="Mannequin"
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "contain",
              objectPosition: "center top",
            }}
          />

          {/*
           * ── Garment overlay ──────────────────────────────────────────
           * The mannequin SVG has a WHITE background → mix-blend-mode:multiply
           * removes the white background of product images, leaving only
           * the garment fabric visible over the mannequin figure.
           *
           * overlayTop calibrated per garment type:
           *   Hoodie / Sweatshirt → 22%  (torso)
           *   Manteau / Coat      → 19%  (shoulders → knees)
           *   Glasses             →  7%  (face)
           */}
          {activeProduct && !loading && (
            <div
              key={imgKey}
              style={{
                position: "absolute",
                top: activeProduct.overlayTop,
                left: "50%",
                transform: "translateX(-50%)",
                width: activeProduct.overlayWidth,
                pointerEvents: "none",
                zIndex: 2,
                animation: "fadeInScale 0.3s cubic-bezier(0.4,0,0.2,1) forwards",
              }}
            >
              <div style={{ position: "relative", width: "100%", paddingBottom: activeProduct.overlayPB }}>
                <Image
                  src={activeProduct.image}
                  alt={activeProduct.name}
                  fill
                  sizes="280px"
                  style={{
                    objectFit: "contain",
                    objectPosition: "center top",
                    mixBlendMode: "multiply",
                    filter: "drop-shadow(0 6px 18px rgba(0,0,0,0.20))",
                  }}
                />
              </div>
            </div>
          )}

          {/* Active garment badge */}
          {activeProduct && !loading && (
            <div style={{
              position: "absolute", top: 8, left: 8, zIndex: 3,
              background: "rgba(26,22,18,0.84)", color: "#fff",
              padding: "3px 9px", borderRadius: 4,
              fontSize: 9, fontWeight: 700, letterSpacing: "0.09em", textTransform: "uppercase",
              backdropFilter: "blur(4px)",
              animation: "slideUp 0.25s ease forwards",
            }}>
              {activeProduct.name}
            </div>
          )}

          {/* Empty state */}
          {!activeProduct && !loading && (
            <div style={{
              position: "absolute", bottom: 16, left: 0, right: 0,
              display: "flex", justifyContent: "center", pointerEvents: "none", zIndex: 2,
            }}>
              <div style={{
                background: "rgba(255,255,255,0.93)", backdropFilter: "blur(8px)",
                borderRadius: 10, padding: "9px 18px",
                boxShadow: "0 2px 12px rgba(0,0,0,0.08)", textAlign: "center",
              }}>
                <p style={{ fontSize: 12, fontWeight: 600, color: "#1a1612", margin: "0 0 2px" }}>
                  👗 Sélectionnez un vêtement
                </p>
                <p style={{ fontSize: 10, color: "#a09890", margin: 0 }}>
                  Cliquez sur &quot;Essayer&quot; dans le catalogue →
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Action buttons */}
        <div style={{
          padding: "10px 14px", borderTop: "1px solid #ede9e4",
          display: "flex", gap: 7, background: "#fff", flexShrink: 0,
        }}>
          <button onClick={undo} disabled={history.length === 0 && !activeProduct} style={{
            flex: 1, padding: "8px 0", borderRadius: 7,
            border: "1.5px solid #e0dcd8", background: "#fff",
            color: "#2a2622", fontSize: 10, fontWeight: 700,
            cursor: (history.length === 0 && !activeProduct) ? "not-allowed" : "pointer",
            opacity: (history.length === 0 && !activeProduct) ? 0.4 : 1,
            transition: "all 0.18s",
          }}>← Précédent</button>
          <button onClick={reset} style={{
            flex: 1, padding: "8px 0", borderRadius: 7,
            border: "1.5px solid #e0dcd8", background: "#fff",
            color: "#2a2622", fontSize: 10, fontWeight: 700, cursor: "pointer",
            transition: "all 0.18s",
          }}>Réinitialiser</button>
          <button onClick={download} disabled={!activeProduct} style={{
            flex: 1, padding: "8px 0", borderRadius: 7, border: "none",
            background: activeProduct ? "#1a1612" : "#e0dcd8",
            color: activeProduct ? "#fff" : "#a0a098",
            fontSize: 10, fontWeight: 700,
            cursor: activeProduct ? "pointer" : "not-allowed", transition: "all 0.18s",
          }}>↓ Télécharger</button>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════
          RIGHT — Catalog
      ══════════════════════════════════════════════════════════════ */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>

        {/* Header + filters */}
        <div style={{ padding: "14px 20px 10px", borderBottom: "1px solid #ede9e4", background: "#fff", flexShrink: 0 }}>
          <h2 style={{ fontSize: 14, fontWeight: 700, color: "#1a1612", margin: "0 0 10px" }}>Catalogue</h2>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {categories.map((cat) => (
              <button key={cat} onClick={() => setCategoryFilter(cat)} style={{
                padding: "4px 12px", borderRadius: 20, fontSize: 10, fontWeight: 700,
                border: categoryFilter === cat ? "2px solid #1a1612" : "1.5px solid #e0dcd8",
                background: categoryFilter === cat ? "#1a1612" : "#fff",
                color: categoryFilter === cat ? "#fff" : "#2a2622",
                cursor: "pointer", transition: "all 0.18s",
              }}>{cat}</button>
            ))}
          </div>
        </div>

        {/* Product grid */}
        <div style={{ flex: 1, overflowY: "auto", padding: 14 }}>
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(145px, 1fr))",
            gap: 12,
          }}>
            {filtered.map((product) => {
              const isActive = activeProduct?.id === product.id;
              return (
                <div key={product.id} style={{
                  borderRadius: 11, overflow: "hidden",
                  border: isActive ? "2.5px solid #1a1612" : "1.5px solid #ede9e4",
                  background: "#fff", cursor: "pointer",
                  transition: "all 0.22s ease",
                  transform: isActive ? "scale(1.03)" : "scale(1)",
                  boxShadow: isActive ? "0 8px 24px rgba(0,0,0,0.13)" : "0 2px 8px rgba(0,0,0,0.05)",
                }}>
                  <div style={{ position: "relative", height: 162, background: "#f4f1ee" }}>
                    <Image
                      src={product.image}
                      alt={product.name}
                      fill sizes="200px"
                      style={{ objectFit: "contain", objectPosition: "center", padding: 8 }}
                    />
                    {product.tag && (
                      <div style={{
                        position: "absolute", top: 7, left: 7,
                        background: "rgba(20,16,12,.86)", color: "#fff",
                        fontSize: 7, fontWeight: 700, letterSpacing: "0.1em",
                        textTransform: "uppercase", padding: "2px 6px", borderRadius: 2,
                      }}>{product.tag}</div>
                    )}
                    {isActive && (
                      <div style={{
                        position: "absolute", top: 7, right: 7,
                        width: 20, height: 20, borderRadius: "50%",
                        background: "#1a1612",
                        display: "flex", alignItems: "center", justifyContent: "center",
                      }}>
                        <span style={{ color: "#fff", fontSize: 11, fontWeight: 700 }}>✓</span>
                      </div>
                    )}
                  </div>
                  <div style={{ padding: "8px 10px 10px" }}>
                    <p style={{ fontSize: 8, letterSpacing: "0.1em", color: "#a09890", textTransform: "uppercase", margin: "0 0 2px" }}>
                      {product.category}
                    </p>
                    <p style={{ fontSize: 11, fontWeight: 700, color: "#1a1612", lineHeight: 1.3, margin: "0 0 5px" }}>
                      {product.name}
                    </p>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 7 }}>
                      <span style={{ fontSize: 13, fontWeight: 700, color: "#1a1612" }}>${product.price}</span>
                      <span style={{ fontSize: 9, color: "#b0aca8", fontWeight: 600 }}>{product.color}</span>
                    </div>
                    <button onClick={() => handleSelect(product)} style={{
                      width: "100%", padding: "7px 0", borderRadius: 6, border: "none",
                      background: isActive ? "#1a1612" : "#f0ede8",
                      color: isActive ? "#fff" : "#1a1612",
                      fontSize: 9, fontWeight: 700, letterSpacing: "0.09em",
                      textTransform: "uppercase", cursor: "pointer", transition: "all 0.18s",
                    }}>
                      {isActive ? "✓ Porté" : "Essayer"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
