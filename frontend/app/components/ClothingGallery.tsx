"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";

/* ─── keyframes ─────────────────────────────────────────────────────────────── */
const CSS = `
@keyframes swing {
  0%   { transform: rotate(0deg);    }
  16%  { transform: rotate(-11deg);  }
  34%  { transform: rotate(8deg);    }
  50%  { transform: rotate(-5deg);   }
  64%  { transform: rotate(2.5deg);  }
  76%  { transform: rotate(-1.2deg); }
  86%  { transform: rotate(0.5deg);  }
  94%  { transform: rotate(-0.1deg); }
  100% { transform: rotate(0deg);    }
}
`;

/* ─── data ──────────────────────────────────────────────────────────────────── */
interface Product {
  id: number;
  name: string;
  category: string;
  price: number;
  color: string;
  image: string;
  sizes: string[];
  tag?: string;
}

const P: Product[] = [
  { id: 1, name: "Dual Hood Oversized",      category: "Hoodie",     price: 79,  color: "Slate Grey",  image: "/images/hoodie-grey.webp",  sizes: ["XS","S","M","L","XL"],       tag: "New"      },
  { id: 2, name: "Village Royale Collegiate", category: "Sweatshirt", price: 69,  color: "Cream",       image: "/images/hoodie-cream.webp", sizes: ["XS","S","M","L","XL","XXL"], tag: "Trending" },
  { id: 3, name: "Trackhawks Demons",         category: "Hoodie",     price: 85,  color: "Washed Blue", image: "/images/hoodie-blue.webp",  sizes: ["S","M","L","XL"],            tag: "Featured" },
  { id: 4, name: "Merino Wool Overcoat",      category: "Coat",       price: 450, color: "Charcoal",    image: "/images/hoodie-grey.webp",  sizes: ["XS","S","M","L"]                            },
  { id: 5, name: "Aero Frame Shades",         category: "Accessory",  price: 185, color: "Black",       image: "/images/hoodie-cream.webp", sizes: ["One Size"]                                  },
];

/* ─── wire hanger SVG ────────────────────────────────────────────────────────── */
function Hanger() {
  const c = "#b8b4b0";
  return (
    <svg viewBox="0 0 70 48" width={70} height={48} style={{ display: "block", overflow: "visible" }} aria-hidden>
      {/* stem */}
      <line x1="35" y1="11" x2="35" y2="2" stroke={c} strokeWidth="2" strokeLinecap="round"/>
      {/* hook */}
      <path d="M35,2 C35,-3 40,-4 43,-2 C46,0 47,5 45,8 C43,11 39,12 36,11"
        fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      {/* left shoulder */}
      <path d="M35,11 C31,22 17,36 2,44" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round"/>
      {/* right shoulder */}
      <path d="M35,11 C39,22 53,36 68,44" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round"/>
      {/* crossbar */}
      <line x1="2" y1="44" x2="68" y2="44" stroke={c} strokeWidth="2" strokeLinecap="round"/>
    </svg>
  );
}

/* ─── price tag ──────────────────────────────────────────────────────────────── */
function PriceTag({ price }: { price: number }) {
  return (
    <div style={{
      position: "absolute", top: 28, right: -6,
      display: "flex", flexDirection: "column", alignItems: "center",
      pointerEvents: "none", zIndex: 5,
    }}>
      <div style={{ width: 1, height: 10, background: "#bbb" }} />
      <div style={{
        background: "#fff", border: "1px solid #ddd",
        borderRadius: 2, padding: "2px 6px",
        fontSize: 9, fontWeight: 700, color: "#1a1612",
        letterSpacing: "0.02em",
        boxShadow: "0 1px 4px rgba(0,0,0,0.1)",
        whiteSpace: "nowrap",
      }}>
        ${price}
      </div>
    </div>
  );
}

/* ─── slide-up panel ─────────────────────────────────────────────────────────── */
function Panel({ product, open, onClose }: { product: Product | null; open: boolean; onClose: () => void }) {
  const [sel, setSel] = useState<string | null>(null);
  React.useEffect(() => { if (open) setSel(null); }, [open, product]);
  if (!product) return null;
  return (
    <>
      <div onClick={onClose} style={{
        position: "fixed", inset: 0,
        background: "rgba(0,0,0,0.18)", backdropFilter: "blur(3px)",
        zIndex: 40,
        opacity: open ? 1 : 0, pointerEvents: open ? "auto" : "none",
        transition: "opacity .3s",
      }} />
      <div style={{
        position: "fixed", bottom: 0, left: 0, right: 0,
        background: "#fff", borderRadius: "20px 20px 0 0",
        padding: "0 24px 36px",
        zIndex: 50,
        transform: open ? "translateY(0)" : "translateY(100%)",
        transition: "transform .42s cubic-bezier(.4,0,.2,1)",
        maxHeight: "88vh", overflowY: "auto",
        boxShadow: "0 -6px 40px rgba(0,0,0,.12)",
      }}>
        <div style={{ display: "flex", justifyContent: "center", padding: "16px 0 12px" }}>
          <div style={{ width: 36, height: 4, background: "#e4e0dc", borderRadius: 2 }} />
        </div>
        <p style={{ fontSize: 11, letterSpacing: "0.12em", color: "#a09890", textTransform: "uppercase", marginBottom: 4 }}>
          {product.category} · {product.color}
        </p>
        <h3 style={{ fontSize: 20, fontWeight: 700, color: "#1a1612", marginBottom: 4 }}>{product.name}</h3>
        <p style={{ fontSize: 18, color: "#2a2622", fontWeight: 500, marginBottom: 20 }}>${product.price}</p>
        <p style={{ fontSize: 11, letterSpacing: "0.1em", color: "#a09890", textTransform: "uppercase", marginBottom: 10 }}>Taille</p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 24 }}>
          {product.sizes.map((sz) => (
            <button key={sz} onClick={() => setSel(sz)} style={{
              padding: "8px 16px",
              border: sel === sz ? "2px solid #1a1612" : "1.5px solid #e0dcd8",
              borderRadius: 6,
              background: sel === sz ? "#1a1612" : "#fff",
              color: sel === sz ? "#fff" : "#2a2622",
              fontSize: 13, fontWeight: 500, cursor: "pointer", transition: "all .18s",
            }}>{sz}</button>
          ))}
        </div>
        <Link href="/products" style={{
          display: "block", textAlign: "center",
          background: "#1a1612", color: "#fff",
          borderRadius: 10, padding: "14px 0",
          fontSize: 13, fontWeight: 600,
          letterSpacing: "0.1em", textDecoration: "none", textTransform: "uppercase",
        }}>
          Voir le produit complet
        </Link>
      </div>
    </>
  );
}

/* ─── main component ─────────────────────────────────────────────────────────── */
export default function ClothingGallery() {
  const [sel, setSel]   = useState(2);
  const [anim, setAnim] = useState<number | null>(null);
  const [panel, setPanel] = useState(false);

  const click = (i: number) => {
    if (i === sel) { setPanel(true); return; }
    setAnim(i);
    setSel(i);
    setTimeout(() => setAnim(null), 1050);
  };

  return (
    /* ── Pure white background — required for mix-blend-mode: multiply to work ── */
    <section style={{ width: "100%", background: "#ffffff", padding: "48px 0 36px", overflow: "hidden" }}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      {/* header */}
      <div style={{ textAlign: "center", marginBottom: 32, padding: "0 20px" }}>
        <p style={{ fontSize: 10, letterSpacing: "0.22em", color: "#aaa", textTransform: "uppercase", marginBottom: 8 }}>
          Collection
        </p>
        <h2 style={{ fontSize: "clamp(20px,3vw,30px)", fontWeight: 700, color: "#1a1612", margin: 0 }}>
          Notre sélection
        </h2>
      </div>

      {/* ── rail + items ── */}
      <div style={{ position: "relative", width: "100%", overflowX: "auto", overflowY: "visible" }}>

        {/* metallic rail */}
        <div aria-hidden style={{
          position: "absolute",
          top: 18,
          left: 0, right: 0,
          height: 5,
          background: "linear-gradient(180deg,#eae6e2 0%,#ccc8c4 25%,#b8b4b0 50%,#cac6c2 75%,#dedad6 100%)",
          borderRadius: 3,
          boxShadow: "0 2px 12px rgba(0,0,0,0.10), inset 0 1px 2px rgba(255,255,255,0.5)",
          zIndex: 0,
        }} />

        {/* end caps */}
        {(["left", "right"] as const).map((s) => (
          <div key={s} aria-hidden style={{
            position: "absolute", top: 11, [s]: 24,
            width: 15, height: 15, borderRadius: "50%",
            background: "radial-gradient(circle at 38% 32%, #eae6e2 0%, #c2beba 55%, #9e9c98 100%)",
            boxShadow: "0 2px 7px rgba(0,0,0,.18)",
            zIndex: 1,
          }} />
        ))}

        {/* items row — all visible simultaneously, no card background */}
        <div style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "center",
          gap: "clamp(16px,4vw,56px)",
          paddingTop: 18,
          paddingBottom: 24,
          paddingLeft: 56,
          paddingRight: 56,
          position: "relative",
          zIndex: 1,
          minWidth: "max-content",
        }}>
          {P.map((product, i) => {
            const isSel  = i === sel;
            const isAnim = anim === i;
            return (
              <div
                key={product.id}
                onClick={() => click(i)}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  cursor: "pointer",
                  flexShrink: 0,
                  /* Scale selected item — pivot at hook (top centre) */
                  transform: isSel ? "scale(1.18)" : "scale(1)",
                  transformOrigin: "50% 0",
                  transition: "transform 0.42s cubic-bezier(0.4,0,0.2,1)",
                  zIndex: isSel ? 5 : 1,
                }}
              >
                {/* swing wrapper */}
                <div style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  transformOrigin: "50% 0",
                  animation: isAnim ? "swing 1.05s cubic-bezier(0.4,0,0.2,1) forwards" : "none",
                }}>

                  {/* hanger + price tag */}
                  <div style={{ position: "relative", width: 70, flexShrink: 0 }}>
                    <Hanger />
                    <PriceTag price={product.price} />
                  </div>

                  {/*
                   * GARMENT IMAGE — no card, no background, no border radius.
                   *
                   * The parent <section> has background:#ffffff (pure white).
                   * mix-blend-mode:multiply on the <img> makes white pixels
                   * in the product photo disappear — only the garment is visible.
                   * This is identical to how the reference site works.
                   *
                   * objectFit:contain shows the full garment from collar to hem.
                   * marginTop:-2 closes the tiny gap between hanger crossbar and garment top.
                   */}
                  <div style={{
                    position: "relative",
                    width: 110,
                    height: 170,
                    marginTop: -2,
                    /* NO background, NO border, NO borderRadius, NO boxShadow */
                    background: "transparent",
                  }}>
                    <Image
                      src={product.image}
                      alt={product.name}
                      fill
                      sizes="140px"
                      style={{
                        objectFit: "contain",
                        objectPosition: "center top",
                        /* KEY: multiplies against white → white areas disappear */
                        mixBlendMode: "multiply",
                      }}
                    />

                    {/* tag badge (NEW / TRENDING / FEATURED) */}
                    {product.tag && (
                      <div style={{
                        position: "absolute", top: 4, left: 2,
                        background: "rgba(20,16,12,.85)", color: "#fff",
                        fontSize: 7, fontWeight: 700,
                        letterSpacing: "0.1em", textTransform: "uppercase",
                        padding: "2px 6px", borderRadius: 2,
                      }}>
                        {product.tag}
                      </div>
                    )}
                  </div>

                  {/* name — fades in only when selected */}
                  <div style={{
                    marginTop: 10,
                    textAlign: "center",
                    width: 110,
                    opacity: isSel ? 1 : 0,
                    transition: "opacity .35s ease",
                    pointerEvents: isSel ? "auto" : "none",
                    minHeight: 38,
                  }}>
                    <p style={{ fontSize: 8, letterSpacing: "0.14em", color: "#aaa", textTransform: "uppercase", marginBottom: 2 }}>
                      {product.category}
                    </p>
                    <p style={{ fontSize: 11, fontWeight: 700, color: "#1a1612", lineHeight: 1.3, margin: 0 }}>
                      {product.name}
                    </p>
                  </div>

                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* CTA button + dot indicators */}
      <div style={{ textAlign: "center", marginTop: 14 }}>
        <button
          onClick={() => setPanel(true)}
          style={{
            background: "transparent",
            border: "1.5px solid #1a1612",
            borderRadius: 20, padding: "7px 22px",
            fontSize: 10, fontWeight: 700,
            letterSpacing: "0.1em", color: "#1a1612",
            textTransform: "uppercase", cursor: "pointer",
            transition: "all 0.2s",
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = "#1a1612"; e.currentTarget.style.color = "#fff"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "#1a1612"; }}
        >
          Voir le produit
        </button>
      </div>

      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 7, marginTop: 18 }}>
        {P.map((_, i) => (
          <button
            key={i}
            onClick={() => click(i)}
            aria-label={`Produit ${i + 1}`}
            style={{
              height: 5,
              width: i === sel ? 24 : 5,
              borderRadius: 3,
              background: i === sel ? "#1a1612" : "#ccc",
              border: "none", cursor: "pointer", padding: 0,
              transition: "all .3s cubic-bezier(.4,0,.2,1)",
            }}
          />
        ))}
      </div>

      <Panel product={P[sel] ?? null} open={panel} onClose={() => setPanel(false)} />
    </section>
  );
}
