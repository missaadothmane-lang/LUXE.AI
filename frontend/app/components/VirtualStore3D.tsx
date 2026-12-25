"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type * as THREE from "three";
import { apiFetch, money, type Product as ApiProduct } from "@/lib/api";

/* ─── Types & Room Catalogs ────────────────────────────────────────────────── */
type RoomGender = "homme" | "femme";
type WallSection = "hoodies" | "vestes" | "pantalons" | "accessoires";
type CutoutMode = "garment" | "pants" | "svg" | "plaque";

interface ColorSwatch {
  name: string;
  hex: string;
  tint: string;
}

interface RecolorSpec {
  targetHex: string;
  midLuma: number;
}

interface StoreItem {
  id: string;
  dbId: number;
  matchNames: string[];
  cat: WallSection;
  title: string;
  price: number;
  kind: string;
  image: string;
  gallery: string[];
  cutoutMode: CutoutMode;
  recolor?: RecolorSpec;
  px: [number, number];
  sizes: string[];
  colors: ColorSwatch[];
  stock: number;
}

const SECTION_LABELS: Record<WallSection, string> = {
  hoodies: "Hoodies",
  vestes: "Vestes",
  pantalons: "Pantalons",
  accessoires: "Accessoires",
};

const ROOM_ITEMS: Record<RoomGender, StoreItem[]> = {
  homme: [
    /* ── Mur 1 : Hoodies Homme ── */
    {
      id: "h-hoodie-1",
      dbId: 8,
      matchNames: ["Dual Hood Oversized Sweatshirt", "Dual Hood Oversized"],
      cat: "hoodies",
      title: "Dual Hood Oversized",
      price: 79,
      kind: "Slate Grey · Molleton Lourd",
      image: "/images/hoodie-grey.webp",
      gallery: ["/images/hoodie-grey.webp"],
      cutoutMode: "garment",
      px: [600, 790],
      sizes: ["XS", "S", "M", "L", "XL"],
      colors: [
        { name: "Slate Grey", hex: "#7e8a97", tint: "#fff7ed" },
        { name: "Olive Désert", hex: "#6b7857", tint: "#d5e0b8" },
        { name: "Anthracite", hex: "#30343b", tint: "#8c93a0" },
      ],
      stock: 25,
    },
    {
      id: "h-hoodie-2",
      dbId: 9,
      matchNames: ["Village Royale Collegiate Sweatshirt", "Village Royale Collegiate"],
      cat: "hoodies",
      title: "Village Royale Collegiate",
      price: 69,
      kind: "Crème · Broderie Campus",
      image: "/images/hoodie-cream.webp",
      gallery: ["/images/hoodie-cream.webp"],
      cutoutMode: "garment",
      px: [600, 790],
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      colors: [
        { name: "Crème", hex: "#ede6d8", tint: "#fff7ed" },
        { name: "Sauge", hex: "#8ea18a", tint: "#c9dcc5" },
        { name: "Terracotta", hex: "#9b5a49", tint: "#ebc1b4" },
      ],
      stock: 30,
    },
    {
      id: "h-hoodie-3",
      dbId: 10,
      matchNames: ["Trackhawks Demons Washed Hoodie", "Trackhawks Demons"],
      cat: "hoodies",
      title: "Trackhawks Demons",
      price: 85,
      kind: "Bleu Délavé · Coupe Boxy",
      image: "/images/hoodie-blue.webp",
      gallery: ["/images/hoodie-blue.webp"],
      cutoutMode: "garment",
      px: [600, 790],
      sizes: ["S", "M", "L", "XL"],
      colors: [
        { name: "Bleu Délavé", hex: "#5a729e", tint: "#fff7ed" },
        { name: "Cobalt", hex: "#2f4e8c", tint: "#a8c5ff" },
        { name: "Noir Délavé", hex: "#383b42", tint: "#8b909a" },
      ],
      stock: 20,
    },
    {
      id: "h-hoodie-4",
      dbId: 8,
      matchNames: [],
      cat: "hoodies",
      title: "Atelier Noir Essential",
      price: 95,
      kind: "Noir Profond · Coton Bio",
      image: "/images/femme-hoodie-cream.jpg",
      gallery: ["/images/femme-hoodie-cream.jpg"],
      cutoutMode: "garment",
      recolor: { targetHex: "#24272d", midLuma: 0.88 },
      px: [600, 790],
      sizes: ["S", "M", "L", "XL"],
      colors: [
        { name: "Noir Atelier", hex: "#24272d", tint: "#fff7ed" },
        { name: "Taupe", hex: "#8c7f72", tint: "#f0dcc8" },
      ],
      stock: 18,
    },

    /* ── Mur 2 : Vestes Homme ── */
    {
      id: "h-veste-1",
      dbId: 4,
      matchNames: ["Merino Wool Overcoat"],
      cat: "vestes",
      title: "Bomber Laine Olive",
      price: 245,
      kind: "Laine Vierge · Col Montant",
      image: "/images/veste-bomber.jpg",
      gallery: ["/images/veste-bomber.jpg"],
      cutoutMode: "garment",
      px: [600, 760],
      sizes: ["S", "M", "L", "XL"],
      colors: [
        { name: "Olive Foncé", hex: "#3a3c32", tint: "#fff7ed" },
        { name: "Kaki Atelier", hex: "#646d54", tint: "#dce5c8" },
      ],
      stock: 14,
    },
    {
      id: "h-veste-2",
      dbId: 4,
      matchNames: [],
      cat: "vestes",
      title: "Blazer Tailleur Noir",
      price: 390,
      kind: "Laine Froide · Coupe Structurée",
      image: "/images/veste-blazer.jpg",
      gallery: ["/images/veste-blazer.jpg"],
      cutoutMode: "garment",
      px: [600, 760],
      sizes: ["46", "48", "50", "52"],
      colors: [
        { name: "Noir Intense", hex: "#1b1c20", tint: "#fff7ed" },
        { name: "Bleu Nuit", hex: "#1e2a3c", tint: "#bdd2f5" },
      ],
      stock: 10,
    },
    {
      id: "h-veste-3",
      dbId: 4,
      matchNames: [],
      cat: "vestes",
      title: "Blouson Cuir Espresso",
      price: 540,
      kind: "Cuir Pleine Fleur · Zip Argent",
      image: "/images/veste-leather.jpg",
      gallery: ["/images/veste-leather.jpg"],
      cutoutMode: "garment",
      px: [600, 760],
      sizes: ["S", "M", "L", "XL"],
      colors: [
        { name: "Espresso", hex: "#3a2923", tint: "#fff7ed" },
        { name: "Acajou", hex: "#68352a", tint: "#f2bfb2" },
      ],
      stock: 7,
    },
    {
      id: "h-veste-4",
      dbId: 4,
      matchNames: [],
      cat: "vestes",
      title: "Bomber Laine Camel",
      price: 265,
      kind: "Camel · Bord-Côte Fin",
      image: "/images/veste-bomber.jpg",
      gallery: ["/images/veste-bomber.jpg"],
      cutoutMode: "garment",
      recolor: { targetHex: "#a87e54", midLuma: 0.25 },
      px: [600, 760],
      sizes: ["S", "M", "L", "XL"],
      colors: [
        { name: "Camel", hex: "#a87e54", tint: "#fff7ed" },
        { name: "Brun Tabac", hex: "#6b4c35", tint: "#d6b8a0" },
      ],
      stock: 11,
    },

    /* ── Mur 3 : Pantalons Homme ── */
    {
      id: "h-pant-1",
      dbId: 8,
      matchNames: [],
      cat: "pantalons",
      title: "Pantalon Plissé Noir",
      price: 165,
      kind: "Laine Mérinos · Coupe Large",
      image: "/images/pantalon-noir.jpg",
      gallery: ["/images/pantalon-noir.jpg"],
      cutoutMode: "pants",
      px: [520, 820],
      sizes: ["38", "40", "42", "44", "46"],
      colors: [
        { name: "Noir", hex: "#1c1d20", tint: "#fff7ed" },
        { name: "Anthracite", hex: "#3c4048", tint: "#cfd6e0" },
      ],
      stock: 19,
    },
    {
      id: "h-pant-2",
      dbId: 9,
      matchNames: [],
      cat: "pantalons",
      title: "Chino Décontracté Sable",
      price: 135,
      kind: "Twill Coton · Coupe Droite",
      image: "/images/pantalon-beige.jpg",
      gallery: ["/images/pantalon-beige.jpg"],
      cutoutMode: "pants",
      px: [520, 820],
      sizes: ["38", "40", "42", "44"],
      colors: [
        { name: "Sable", hex: "#c7b296", tint: "#fff7ed" },
        { name: "Sauge", hex: "#7d8c75", tint: "#d0dfc8" },
      ],
      stock: 22,
    },
    {
      id: "h-pant-3",
      dbId: 10,
      matchNames: [],
      cat: "pantalons",
      title: "Pantalon Indigo Atelier",
      price: 155,
      kind: "Sergé Indigo · Taille Moyenne",
      image: "/images/pantalon-beige.jpg",
      gallery: ["/images/pantalon-beige.jpg"],
      cutoutMode: "pants",
      recolor: { targetHex: "#2d4368", midLuma: 0.72 },
      px: [520, 820],
      sizes: ["38", "40", "42", "44"],
      colors: [
        { name: "Indigo Brut", hex: "#2d4368", tint: "#fff7ed" },
        { name: "Bleu Ardoise", hex: "#4d6480", tint: "#d2e3f8" },
      ],
      stock: 16,
    },
    {
      id: "h-pant-4",
      dbId: 8,
      matchNames: [],
      cat: "pantalons",
      title: "Chino Olive Tailleur",
      price: 145,
      kind: "Gabardine Olive · Coupe Fluide",
      image: "/images/pantalon-beige.jpg",
      gallery: ["/images/pantalon-beige.jpg"],
      cutoutMode: "pants",
      recolor: { targetHex: "#5d684a", midLuma: 0.72 },
      px: [520, 820],
      sizes: ["38", "40", "42", "44", "46"],
      colors: [
        { name: "Olive", hex: "#5d684a", tint: "#fff7ed" },
        { name: "Taupe", hex: "#7d7265", tint: "#e5dcd1" },
      ],
      stock: 15,
    },

    /* ── Mur 4 : Accessoires Homme (Pegboard inchangé) ── */
    {
      id: "h-acc-1",
      dbId: 6,
      matchNames: ["Aero Frame Shades"],
      cat: "accessoires",
      title: "Aero Frame Shades",
      price: 185,
      kind: "Acétate · Or Brossé",
      image: "/images/glasses.jpg",
      gallery: ["/images/glasses.jpg"],
      cutoutMode: "plaque",
      px: [600, 420],
      sizes: ["Taille Unique"],
      colors: [
        { name: "Or & Noir", hex: "#b8955a", tint: "#fff7ed" },
        { name: "Titane Fumé", hex: "#5a6069", tint: "#cad2de" },
      ],
      stock: 22,
    },
    {
      id: "h-acc-2",
      dbId: 5,
      matchNames: ["Luna Bangle Watch"],
      cat: "accessoires",
      title: "Luna Bangle Watch",
      price: 320,
      kind: "Or & Acier · Horlogerie",
      image: "/images/watch2.jpg",
      gallery: ["/images/watch2.jpg"],
      cutoutMode: "plaque",
      px: [480, 560],
      sizes: ["38 mm", "41 mm"],
      colors: [{ name: "Or & Acier", hex: "#c9a86a", tint: "#fff7ed" }],
      stock: 16,
    },
    {
      id: "h-acc-3",
      dbId: 1,
      matchNames: ["Titanium Series Watch"],
      cat: "accessoires",
      title: "Titanium Series Watch",
      price: 1250,
      kind: "Titane · Verre Saphir",
      image: "/images/watch1.jpg",
      gallery: ["/images/watch1.jpg"],
      cutoutMode: "plaque",
      px: [480, 560],
      sizes: ["42 mm"],
      colors: [{ name: "Titane Squelette", hex: "#9aa0a8", tint: "#fff7ed" }],
      stock: 12,
    },
  ],

  femme: [
    /* ── Mur 1 : Hoodies Femme ── */
    {
      id: "f-hoodie-1",
      dbId: 9,
      matchNames: [],
      cat: "hoodies",
      title: "Hoodie Cropped Crème",
      price: 89,
      kind: "Coton Épais · Coupe Courte",
      image: "/images/femme-hoodie-cream.jpg",
      gallery: ["/images/femme-hoodie-cream.jpg"],
      cutoutMode: "garment",
      px: [600, 780],
      sizes: ["XXS", "XS", "S", "M", "L"],
      colors: [
        { name: "Crème Douce", hex: "#efe7d8", tint: "#fff7ed" },
        { name: "Rose Poudré", hex: "#c28c92", tint: "#f5ccd0" },
        { name: "Sauge", hex: "#859981", tint: "#cee0c8" },
      ],
      stock: 24,
    },
    {
      id: "f-hoodie-2",
      dbId: 9,
      matchNames: [],
      cat: "hoodies",
      title: "Hoodie Rose Poudré",
      price: 92,
      kind: "Molleton Bouclé · Capuche Doublée",
      image: "/images/femme-hoodie-cream.jpg",
      gallery: ["/images/femme-hoodie-cream.jpg"],
      cutoutMode: "garment",
      recolor: { targetHex: "#c28790", midLuma: 0.88 },
      px: [600, 780],
      sizes: ["XS", "S", "M", "L"],
      colors: [
        { name: "Rose Poudré", hex: "#c28790", tint: "#fff7ed" },
        { name: "Prune Douce", hex: "#844d5c", tint: "#d8b4be" },
      ],
      stock: 19,
    },
    {
      id: "f-hoodie-3",
      dbId: 8,
      matchNames: [],
      cat: "hoodies",
      title: "Hoodie Sauge Atelier",
      price: 95,
      kind: "Sauge Pastel · Épaules Tombantes",
      image: "/images/femme-hoodie-cream.jpg",
      gallery: ["/images/femme-hoodie-cream.jpg"],
      cutoutMode: "garment",
      recolor: { targetHex: "#7f947c", midLuma: 0.88 },
      px: [600, 780],
      sizes: ["XS", "S", "M", "L"],
      colors: [
        { name: "Sauge", hex: "#7f947c", tint: "#fff7ed" },
        { name: "Céladon", hex: "#9eb3ab", tint: "#dceee7" },
      ],
      stock: 17,
    },
    {
      id: "f-hoodie-4",
      dbId: 10,
      matchNames: [],
      cat: "hoodies",
      title: "Hoodie Velours Noir",
      price: 98,
      kind: "Noir Velouté · Coton Peigné",
      image: "/images/femme-hoodie-cream.jpg",
      gallery: ["/images/femme-hoodie-cream.jpg"],
      cutoutMode: "garment",
      recolor: { targetHex: "#23252a", midLuma: 0.88 },
      px: [600, 780],
      sizes: ["XS", "S", "M", "L"],
      colors: [
        { name: "Noir Velours", hex: "#23252a", tint: "#fff7ed" },
        { name: "Gris Perle", hex: "#949aa3", tint: "#d6dce5" },
      ],
      stock: 21,
    },

    /* ── Mur 2 : Vestes Femme ── */
    {
      id: "f-veste-1",
      dbId: 4,
      matchNames: ["Merino Wool Overcoat"],
      cat: "vestes",
      title: "Manteau Laine Mérinos",
      price: 450,
      kind: "Laine Brossée · Longueur Atelier",
      image: "/images/coat-cutout.svg",
      gallery: ["/images/coat.jpg", "/images/coat-cutout.svg"],
      cutoutMode: "svg",
      px: [420, 620],
      sizes: ["34", "36", "38", "40", "42"],
      colors: [
        { name: "Charcoal", hex: "#2d3238", tint: "#fff7ed" },
        { name: "Camel", hex: "#a67e56", tint: "#ffe0b8" },
      ],
      stock: 9,
    },
    {
      id: "f-veste-2",
      dbId: 4,
      matchNames: [],
      cat: "vestes",
      title: "Blazer Tailleur Noir",
      price: 380,
      kind: "Coupe Cintrée · Revers Satin",
      image: "/images/veste-blazer.jpg",
      gallery: ["/images/veste-blazer.jpg"],
      cutoutMode: "garment",
      px: [600, 760],
      sizes: ["34", "36", "38", "40"],
      colors: [
        { name: "Noir Couture", hex: "#1a1b1f", tint: "#fff7ed" },
        { name: "Marine", hex: "#1f2d42", tint: "#bed2f0" },
      ],
      stock: 13,
    },
    {
      id: "f-veste-3",
      dbId: 4,
      matchNames: [],
      cat: "vestes",
      title: "Blouson Cuir Bordeaux",
      price: 520,
      kind: "Agneau Souple · Bordeaux Profond",
      image: "/images/veste-leather.jpg",
      gallery: ["/images/veste-leather.jpg"],
      cutoutMode: "garment",
      recolor: { targetHex: "#6f2e38", midLuma: 0.22 },
      px: [600, 760],
      sizes: ["34", "36", "38", "40"],
      colors: [
        { name: "Bordeaux", hex: "#6f2e38", tint: "#fff7ed" },
        { name: "Chocolat", hex: "#4a3028", tint: "#dec4b8" },
      ],
      stock: 8,
    },
    {
      id: "f-veste-4",
      dbId: 4,
      matchNames: [],
      cat: "vestes",
      title: "Veste Courte Sable",
      price: 275,
      kind: "Lainage Doux · Ton Sable",
      image: "/images/veste-bomber.jpg",
      gallery: ["/images/veste-bomber.jpg"],
      cutoutMode: "garment",
      recolor: { targetHex: "#b89f82", midLuma: 0.25 },
      px: [600, 760],
      sizes: ["34", "36", "38", "40"],
      colors: [
        { name: "Sable Doré", hex: "#b89f82", tint: "#fff7ed" },
        { name: "Bois de Rose", hex: "#a67b7e", tint: "#f0d0d2" },
      ],
      stock: 12,
    },

    /* ── Mur 3 : Pantalons Femme ── */
    {
      id: "f-pant-1",
      dbId: 8,
      matchNames: [],
      cat: "pantalons",
      title: "Palazzo Taille Haute Noir",
      price: 175,
      kind: "Crêpe & Laine · Tomber Fluide",
      image: "/images/pantalon-noir.jpg",
      gallery: ["/images/pantalon-noir.jpg"],
      cutoutMode: "pants",
      px: [520, 820],
      sizes: ["34", "36", "38", "40", "42"],
      colors: [
        { name: "Noir", hex: "#1b1c20", tint: "#fff7ed" },
        { name: "Slate", hex: "#434852", tint: "#cfd6e0" },
      ],
      stock: 18,
    },
    {
      id: "f-pant-2",
      dbId: 9,
      matchNames: [],
      cat: "pantalons",
      title: "Pantalon Fluide Écru",
      price: 155,
      kind: "Soie & Coton · Plis Devant",
      image: "/images/pantalon-beige.jpg",
      gallery: ["/images/pantalon-beige.jpg"],
      cutoutMode: "pants",
      recolor: { targetHex: "#eae1d2", midLuma: 0.72 },
      px: [520, 820],
      sizes: ["34", "36", "38", "40"],
      colors: [
        { name: "Écru", hex: "#eae1d2", tint: "#fff7ed" },
        { name: "Rose Sépia", hex: "#cfa9a4", tint: "#f7dcd8" },
      ],
      stock: 16,
    },
    {
      id: "f-pant-3",
      dbId: 9,
      matchNames: [],
      cat: "pantalons",
      title: "Pantalon Tailleur Sable",
      price: 160,
      kind: "Gabardine · Coupe Droite",
      image: "/images/pantalon-beige.jpg",
      gallery: ["/images/pantalon-beige.jpg"],
      cutoutMode: "pants",
      px: [520, 820],
      sizes: ["34", "36", "38", "40", "42"],
      colors: [{ name: "Sable", hex: "#c7b296", tint: "#fff7ed" }],
      stock: 20,
    },
    {
      id: "f-pant-4",
      dbId: 10,
      matchNames: [],
      cat: "pantalons",
      title: "Pantalon Bordeaux Couture",
      price: 180,
      kind: "Lainage Fin · Taille Haute",
      image: "/images/pantalon-beige.jpg",
      gallery: ["/images/pantalon-beige.jpg"],
      cutoutMode: "pants",
      recolor: { targetHex: "#6f313b", midLuma: 0.72 },
      px: [520, 820],
      sizes: ["34", "36", "38", "40"],
      colors: [
        { name: "Bordeaux", hex: "#6f313b", tint: "#fff7ed" },
        { name: "Prune", hex: "#54344c", tint: "#decce0" },
      ],
      stock: 14,
    },

    /* ── Mur 4 : Accessoires Femme (Pegboard même style) ── */
    {
      id: "f-acc-1",
      dbId: 2,
      matchNames: ["Essence Nuit Fragrance"],
      cat: "accessoires",
      title: "Essence Nuit Fragrance",
      price: 210,
      kind: "Ambre · Cèdre · Agrumes",
      image: "/images/perfume.jpg",
      gallery: ["/images/perfume.jpg"],
      cutoutMode: "plaque",
      px: [440, 620],
      sizes: ["50 ml", "100 ml"],
      colors: [{ name: "Extrait Nuit", hex: "#151518", tint: "#fff7ed" }],
      stock: 20,
    },
    {
      id: "f-acc-2",
      dbId: 5,
      matchNames: [],
      cat: "accessoires",
      title: "Sac Sculptural Cuir",
      price: 680,
      kind: "Cuir Lisse · Fermoir Or",
      image: "/images/femme-sac.svg",
      gallery: ["/images/femme-sac.svg"],
      cutoutMode: "svg",
      px: [420, 420],
      sizes: ["Taille Unique"],
      colors: [
        { name: "Noir & Or", hex: "#1e2024", tint: "#fff7ed" },
        { name: "Bordeaux", hex: "#6b2e37", tint: "#e6b8bf" },
      ],
      stock: 10,
    },
    {
      id: "f-acc-3",
      dbId: 6,
      matchNames: ["Aero Frame Shades"],
      cat: "accessoires",
      title: "Aero Frame Shades",
      price: 185,
      kind: "Acétate · Or Brossé",
      image: "/images/glasses.jpg",
      gallery: ["/images/glasses.jpg"],
      cutoutMode: "plaque",
      px: [600, 420],
      sizes: ["Taille Unique"],
      colors: [{ name: "Or & Noir", hex: "#b8955a", tint: "#fff7ed" }],
      stock: 22,
    },
    {
      id: "f-acc-4",
      dbId: 5,
      matchNames: ["Luna Bangle Watch"],
      cat: "accessoires",
      title: "Luna Bangle Watch",
      price: 320,
      kind: "Bracelet Fin · Or & Acier",
      image: "/images/watch2.jpg",
      gallery: ["/images/watch2.jpg"],
      cutoutMode: "plaque",
      px: [480, 560],
      sizes: ["34 mm", "38 mm"],
      colors: [{ name: "Or & Acier", hex: "#c9a86a", tint: "#fff7ed" }],
      stock: 16,
    },
  ],
};

const POSTERS_BY_ROOM: Record<RoomGender, string[]> = {
  homme: ["/images/hero-suit.jpg", "/images/mannequin-male.jpg", "/images/coat.jpg", "/images/fashion-category.jpg"],
  femme: ["/images/coat.jpg", "/images/fashion-category.jpg", "/images/perfume.jpg", "/images/hero-suit.jpg"],
};

/* ─── CSS ──────────────────────────────────────────────────────────────────── */
const CSS = `
.vs3 {
  --vs-ink: #111111;
  --vs-wall: #e8e1d6;
  --vs-feature: #26342d;
  --vs-ok: #2f9e4f;
  position: relative;
  display: block;
  width: 100%;
  height: calc(100svh - 60px);
  min-height: 540px;
  overflow: hidden;
  background: var(--vs-wall);
  color: var(--vs-ink);
  font-family: Inter, var(--font-geist-sans), system-ui, sans-serif;
  -webkit-font-smoothing: antialiased;
  isolation: isolate;
}
.vs3 * { box-sizing: border-box; }
.vs3 button { font: inherit; color: inherit; }
.vs3 p, .vs3 h2 { margin: 0; }
.vs3-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  opacity: 0;
  transition: opacity 0.45s ease;
  touch-action: pan-y;
  cursor: grab;
}
.vs3.is-ready .vs3-canvas { opacity: 1; }
.vs3.is-switching .vs3-canvas { opacity: 0.15; }
.vs3.is-drag .vs3-canvas { cursor: grabbing; }
.vs3.is-point .vs3-canvas { cursor: pointer; }
.vs3-vig {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background: radial-gradient(120% 90% at 50% 45%, rgba(0,0,0,0) 55%, rgba(20,14,8,0.32) 100%);
}
.vs3-load {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-size: 12px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  opacity: 0.55;
  transition: opacity 0.4s;
  pointer-events: none;
}
.vs3.is-ready .vs3-load { opacity: 0; }
.vs3-mast {
  position: absolute;
  left: 50%;
  top: clamp(14px, 2.4svh, 24px);
  transform: translateX(-50%);
  z-index: 3;
  text-align: center;
  pointer-events: none;
  color: #fff;
  text-shadow: 0 1px 12px rgba(0,0,0,0.4);
}
.vs3-mast b {
  display: block;
  font: italic 900 clamp(15px, 1.4vw, 20px)/1 'Arial Black', sans-serif;
  letter-spacing: -0.02em;
  text-transform: uppercase;
}
.vs3-mast span {
  display: block;
  margin-top: 4px;
  font-size: 8.5px;
  letter-spacing: 0.32em;
  text-transform: uppercase;
  opacity: 0.72;
}

/* Directional Arrow Switch between Chambre Homme <-> Chambre Femme */
.vs3-room-arrow {
  position: absolute;
  top: clamp(14px, 2.6svh, 26px);
  right: clamp(14px, 2.4vw, 28px);
  z-index: 8;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 9px 16px;
  border: 1px solid rgba(255, 255, 255, 0.45);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.86);
  -webkit-backdrop-filter: blur(16px) saturate(1.4);
  backdrop-filter: blur(16px) saturate(1.4);
  box-shadow: 0 8px 24px rgba(17, 17, 17, 0.18);
  color: #111;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;
}
.vs3-room-arrow:hover {
  background: #111;
  color: #fff !important;
  transform: translateY(-1px);
  box-shadow: 0 12px 28px rgba(17, 17, 17, 0.24);
}
.vs3-room-arrow svg {
  transition: transform 0.2s ease;
}
.vs3-room-arrow:hover svg.arrow-right {
  transform: translateX(3px);
}
.vs3-room-arrow:hover svg.arrow-left {
  transform: translateX(-3px);
}
.vs3.is-open .vs3-room-arrow {
  opacity: 0;
  pointer-events: none;
}

.vs3-menu {
  position: absolute;
  left: 50%;
  bottom: clamp(16px, 3.2svh, 30px);
  transform: translateX(-50%);
  z-index: 6;
  display: flex;
  gap: 2px;
  padding: 4px;
  max-width: calc(100% - 24px);
  overflow-x: auto;
  scrollbar-width: none;
  background: rgba(255, 255, 255, 0.84);
  -webkit-backdrop-filter: blur(16px) saturate(1.4);
  backdrop-filter: blur(16px) saturate(1.4);
  border-radius: 999px;
  box-shadow: 0 1px 0 rgba(0,0,0,0.04), 0 10px 30px rgba(20,20,20,0.14);
}
.vs3-menu::-webkit-scrollbar { display: none; }
.vs3-menu button {
  flex: none;
  padding: 9px 16px;
  border: 0;
  border-radius: 999px;
  background: none;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  color: rgba(17, 17, 17, 0.65);
  transition: background 0.25s, color 0.25s;
}
.vs3-menu button:hover { color: #111; }
.vs3-menu button.is-on { background: #111; color: #fff; }
.vs3-hint {
  position: absolute;
  left: 0;
  right: 0;
  bottom: calc(clamp(16px, 3.2svh, 30px) + 54px);
  z-index: 3;
  text-align: center;
  font-size: 11px;
  letter-spacing: 0.08em;
  color: rgba(255, 255, 255, 0.88);
  text-shadow: 0 1px 8px rgba(0,0,0,0.48);
  pointer-events: none;
  transition: opacity 0.5s;
}
.vs3:not(.is-store) .vs3-hint { opacity: 0; }
.vs3-cap {
  position: absolute;
  left: 0;
  top: 0;
  z-index: 3;
  white-space: nowrap;
  padding: 6px 13px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.88);
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
  box-shadow: 0 6px 18px rgba(0,0,0,0.18);
  font-size: 12px;
  line-height: 1.4;
  color: rgba(17, 17, 17, 0.72);
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.3s;
  will-change: transform;
  translate: -50% 0;
  text-align: center;
}
.vs3-cap b { font-weight: 600; color: #111; }
.vs3-cap.is-on { opacity: 1; }

.vs3-panel {
  position: absolute;
  right: clamp(16px, 4vw, 64px);
  top: 50%;
  z-index: 7;
  width: min(360px, calc(100% - 32px));
  max-height: calc(100% - 36px);
  overflow-y: auto;
  scrollbar-width: none;
  transform: translate(24px, -50%);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.4s, transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1);
  padding: 20px 22px 18px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.84);
  -webkit-backdrop-filter: blur(22px) saturate(1.5);
  backdrop-filter: blur(22px) saturate(1.5);
  box-shadow: 0 1px 0 rgba(255,255,255,0.85) inset, 0 0 0 1px rgba(0,0,0,0.06), 0 24px 60px rgba(20,20,20,0.16);
}
.vs3-panel::-webkit-scrollbar { display: none; }
.vs3.is-open .vs3-panel { opacity: 1; transform: translate(0, -50%); pointer-events: auto; }
.vs3-grab { display: none; }
.vs3-top { display: flex; align-items: center; justify-content: space-between; margin: -6px -6px 10px 0; }
.vs3-pager {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border-radius: 999px;
  background: rgba(17, 17, 17, 0.06);
}
.vs3-pager button {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  cursor: pointer;
  transition: background 0.2s;
}
.vs3-pager button:hover { background: #fff; box-shadow: 0 1px 4px rgba(0,0,0,0.1); }
.vs3-pager span {
  min-width: 40px;
  text-align: center;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.04em;
  color: rgba(17, 17, 17, 0.65);
}
.vs3-x {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  margin-left: auto;
  border: 0;
  border-radius: 50%;
  background: rgba(17, 17, 17, 0.07);
  cursor: pointer;
  transition: background 0.2s;
}
.vs3-x:hover { background: rgba(17, 17, 17, 0.14); }
.vs3-pi { display: grid; gap: 3px; }
.vs3-pcat { font-size: 11px; color: rgba(17, 17, 17, 0.5); text-transform: uppercase; letter-spacing: 0.08em; }
.vs3-pname { font-size: 19px; font-weight: 600; letter-spacing: -0.01em; line-height: 1.22; }
.vs3-pprice { margin-top: 4px !important; font-size: 15px; font-weight: 700; }
.vs3-pcolor { font-size: 11.5px; color: rgba(17, 17, 17, 0.58); }
.vs3-links-row { display: flex; align-items: center; gap: 14px; margin-top: 6px; }
.vs3-more {
  font-size: 12px;
  color: rgba(17, 17, 17, 0.65);
  text-decoration: underline !important;
  text-underline-offset: 3px;
}
.vs3-more:hover { color: #111; }
.vs3-gal { display: flex; gap: 6px; margin-top: 12px; overflow-x: auto; scrollbar-width: none; }
.vs3-gal::-webkit-scrollbar { display: none; }
.vs3-th {
  flex: 0 0 auto;
  width: 48px;
  height: 56px;
  padding: 0;
  border: 1px solid rgba(17, 17, 17, 0.14);
  border-radius: 8px;
  background: #f4f1ec;
  overflow: hidden;
  cursor: zoom-in;
  transition: border-color 0.2s;
}
.vs3-th.is-on { border-color: #111; box-shadow: 0 0 0 1px #111 inset; }
.vs3-th img { width: 100%; height: 100%; object-fit: cover; display: block; }
.vs3-opt { margin-top: 14px; }
.vs3-opt-top { display: flex; justify-content: space-between; font-size: 12px; font-weight: 500; margin-bottom: 8px; color: #111; }
.vs3-opt-top b { font-weight: 400; color: rgba(17, 17, 17, 0.6); margin-left: 6px; }
.vs3-sw-row { display: flex; flex-wrap: wrap; gap: 8px; }
.vs3-sw {
  position: relative;
  width: 32px;
  height: 32px;
  padding: 0;
  border-radius: 50%;
  border: 1px solid rgba(17, 17, 17, 0.18);
  cursor: pointer;
  box-shadow: 0 0 0 2px #fff inset;
  transition: transform 0.15s, box-shadow 0.2s;
}
.vs3-sw:hover { transform: scale(1.06); }
.vs3-sw.is-on { border-color: #111; box-shadow: 0 0 0 2px #fff inset, 0 0 0 1.5px #111; }
.vs3-vals { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.vs3-vals button {
  height: 36px;
  border: 1px solid rgba(17, 17, 17, 0.15);
  border-radius: 9px;
  background: rgba(255, 255, 255, 0.72);
  cursor: pointer;
  font-size: 12.5px;
  font-weight: 500;
  transition: border-color 0.2s, background 0.2s, color 0.2s;
}
.vs3-vals button:hover { border-color: rgba(17, 17, 17, 0.5); }
.vs3-vals button.is-on { background: #111; color: #fff; border-color: #111; }
.vs3-qty { display: flex; justify-content: space-between; align-items: center; margin-top: 14px; font-size: 12px; font-weight: 500; }
.vs3-step {
  display: flex;
  align-items: center;
  border: 1px solid rgba(17, 17, 17, 0.14);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.72);
}
.vs3-step button { width: 32px; height: 32px; border: 0; background: none; cursor: pointer; font-size: 15px; }
.vs3-step span { min-width: 28px; text-align: center; font-size: 13px; font-weight: 600; }
.vs3-add {
  width: 100%;
  height: 44px;
  margin-top: 16px;
  border: 0;
  border-radius: 999px;
  background: #111;
  color: #fff !important;
  cursor: pointer;
  font-size: 13.5px;
  font-weight: 600;
  transition: background 0.3s, transform 0.15s, opacity 0.2s;
}
.vs3-add:hover { background: #262626; }
.vs3-add:active { transform: scale(0.985); }
.vs3-add.is-done { background: var(--vs-ok); }
.vs3-add.is-busy { opacity: 0.75; pointer-events: none; }
.vs3-view {
  display: block;
  margin-top: 10px;
  text-align: center;
  font-size: 12px;
  font-weight: 500;
  color: rgba(17, 17, 17, 0.72);
}
.vs3-view:hover { color: #111; }

.vs3-toast {
  position: absolute;
  left: 50%;
  top: 66px;
  z-index: 10;
  transform: translateX(-50%);
  pointer-events: auto;
}
.vs3-toast p {
  padding: 9px 16px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.94);
  box-shadow: 0 8px 24px rgba(0,0,0,0.14);
  font-size: 12.5px;
  font-weight: 500;
  color: #111;
  display: flex;
  align-items: center;
  gap: 8px;
}

.vs3-zoom {
  position: absolute;
  inset: 0;
  z-index: 20;
  display: grid;
  place-items: center;
  background: rgba(18, 18, 16, 0.92);
  -webkit-backdrop-filter: blur(6px);
  backdrop-filter: blur(6px);
}
.vs3-zoom img {
  width: auto;
  height: auto;
  max-width: min(88%, 900px);
  max-height: 82%;
  object-fit: contain;
  border-radius: 8px;
  background: #fff;
}
.vs3-zb {
  position: absolute;
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  border: 0;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.92);
  color: #111;
  cursor: pointer;
}
.vs3-zx { top: 16px; right: 16px; }
.vs3-zp { left: 16px; top: 50%; margin-top: -21px; }
.vs3-zn { right: 16px; top: 50%; margin-top: -21px; }
.vs3-zc { position: absolute; bottom: 18px; left: 0; right: 0; text-align: center; font-size: 12px; color: rgba(255,255,255,0.75); }

.vs3-fly {
  position: fixed;
  left: 0;
  top: 0;
  z-index: 2147483000;
  pointer-events: none;
  will-change: transform, opacity;
  filter: drop-shadow(0 12px 18px rgba(0,0,0,0.25));
}

.vs3-flat { display: none; }
.vs3.is-flat { height: auto; min-height: 0; overflow: visible; padding: 64px 20px 48px; }
.vs3.is-flat > :not(.vs3-flat):not(.vs3-mast):not(.vs3-room-arrow) { display: none !important; }
.vs3.is-flat .vs3-mast { color: #111; text-shadow: none; }
.vs3.is-flat .vs3-flat {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(46%, 200px), 1fr));
  gap: 16px;
}
.vs3-card { text-decoration: none; color: inherit; display: grid; gap: 4px; }
.vs3-cpic { position: relative; display: block; aspect-ratio: 4/5; border-radius: 12px; background: rgba(255,255,255,0.65); }
.vs3-cpic img { position: absolute; inset: 10%; width: 80%; height: 80%; object-fit: contain; }
.vs3-cname { font-size: 13px; font-weight: 600; margin-top: 4px; }
.vs3-cprice { font-size: 12px; opacity: 0.7; }

@media (max-width: 760px) {
  .vs3-room-arrow {
    top: 12px;
    right: 12px;
    padding: 7px 12px;
    font-size: 11.5px;
    gap: 6px;
  }
  .vs3-panel {
    left: 12px;
    right: 12px;
    top: auto;
    bottom: 12px;
    width: auto;
    max-height: 70%;
    transform: translateY(30px);
    padding: 10px 14px 14px;
    border-radius: 20px;
    background: rgba(252, 251, 249, 0.96);
    touch-action: pan-x;
  }
  .vs3.is-open .vs3-panel { transform: none; }
  .vs3.is-open .vs3-menu { opacity: 0; pointer-events: none; }
  .vs3-grab { display: block; width: 36px; height: 4px; margin: 0 auto 6px; border-radius: 4px; background: rgba(17,17,17,0.18); }
}
@media (prefers-reduced-motion: reduce) {
  .vs3-panel, .vs3-cap { transition: none; }
}
`;

/* ─── Image -> Cutout / Recolor / Hanger Texture Builder ───────────────────── */
function hexToRgb(hexStr: string): [number, number, number] {
  const clean = hexStr.replace("#", "");
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function loadBoutiqueTexture(
  THREEModule: typeof THREE,
  url: string,
  mode: CutoutMode,
  recolor: RecolorSpec | undefined,
  onDone: (tex: THREE.CanvasTexture, w: number, h: number) => void,
  onError: () => void,
): void {
  const tryLoad = (useCors: boolean) => {
    const img = new window.Image();
    if (useCors) img.crossOrigin = "anonymous";
    img.onload = () => {
      const iw = img.naturalWidth || img.width || 600;
      const ih = img.naturalHeight || img.height || 750;

      if (mode === "svg") {
        const c = document.createElement("canvas");
        c.width = iw;
        c.height = ih;
        const ctx = c.getContext("2d");
        if (ctx) ctx.drawImage(img, 0, 0, iw, ih);
        const tex = new THREEModule.CanvasTexture(c);
        tex.colorSpace = THREEModule.SRGBColorSpace;
        tex.anisotropy = 8;
        tex.needsUpdate = true;
        onDone(tex, iw, ih);
        return;
      }

      if (mode === "plaque") {
        const scale = Math.min(1, 640 / Math.max(iw, ih));
        const w = Math.max(64, Math.round(iw * scale));
        const h = Math.max(64, Math.round(ih * scale));
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const ctx = c.getContext("2d");
        if (ctx) {
          const r = Math.min(28, Math.round(Math.min(w, h) * 0.08));
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(4, 4, w - 8, h - 8, r);
          ctx.clip();
          ctx.drawImage(img, 0, 0, w, h);
          ctx.restore();
          ctx.strokeStyle = "rgba(239, 229, 207, 0.34)";
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.roundRect(6, 6, w - 12, h - 12, Math.max(4, r - 2));
          ctx.stroke();
        }
        const tex = new THREEModule.CanvasTexture(c);
        tex.colorSpace = THREEModule.SRGBColorSpace;
        tex.anisotropy = 8;
        tex.needsUpdate = true;
        onDone(tex, w, h);
        return;
      }

      // "garment" or "pants": perimeter flood-fill off-white/neutral studio backdrop -> transparent, optional recolor, add hanger
      const maxDim = 680;
      const scale = Math.min(1, maxDim / Math.max(iw, ih));
      const sw = Math.max(64, Math.round(iw * scale));
      const sh = Math.max(64, Math.round(ih * scale));

      const tmp = document.createElement("canvas");
      tmp.width = sw;
      tmp.height = sh;
      const tctx = tmp.getContext("2d");
      if (!tctx) {
        onError();
        return;
      }
      tctx.drawImage(img, 0, 0, sw, sh);

      let minX = 0;
      let minY = 0;
      let maxX = sw - 1;
      let maxY = sh - 1;
      let hadTransparentBackdrop = false;

      try {
        const idata = tctx.getImageData(0, 0, sw, sh);
        const d = idata.data;

        const visited = new Uint8Array(sw * sh);
        const queue = new Int32Array(sw * sh);
        let head = 0;
        let tail = 0;
        let borderClearCount = 0;

        const tryEnqueue = (idx: number, pr: number, pg: number, pb: number, isBorder: boolean) => {
          if (visited[idx]) return;
          const p = idx * 4;
          const a = d[p + 3];
          if (a < 16) {
            visited[idx] = 1;
            queue[tail++] = idx;
            if (isBorder) borderClearCount++;
            return;
          }
          const r = d[p];
          const g = d[p + 1];
          const b = d[p + 2];
          const minC = Math.min(r, g, b);
          const maxC = Math.max(r, g, b);
          const chroma = maxC - minC;
          const stepDelta = Math.max(Math.abs(r - pr), Math.abs(g - pg), Math.abs(b - pb));
          if (minC >= 200 && chroma <= 14 && (isBorder || stepDelta <= 15)) {
            visited[idx] = 1;
            queue[tail++] = idx;
            if (isBorder) borderClearCount++;
          }
        };

        for (let x = 0; x < sw; x++) {
          const top = x * 4;
          tryEnqueue(x, d[top], d[top + 1], d[top + 2], true);
          const botIdx = (sh - 1) * sw + x;
          const bot = botIdx * 4;
          tryEnqueue(botIdx, d[bot], d[bot + 1], d[bot + 2], true);
        }
        for (let y = 0; y < sh; y++) {
          const leftIdx = y * sw;
          const left = leftIdx * 4;
          tryEnqueue(leftIdx, d[left], d[left + 1], d[left + 2], true);
          const rightIdx = y * sw + (sw - 1);
          const right = rightIdx * 4;
          tryEnqueue(rightIdx, d[right], d[right + 1], d[right + 2], true);
        }

        while (head < tail) {
          const idx = queue[head++];
          const p = idx * 4;
          const pr = d[p];
          const pg = d[p + 1];
          const pb = d[p + 2];
          d[p + 3] = 0;
          const x = idx % sw;
          const y = (idx - x) / sw;
          if (x > 0) tryEnqueue(idx - 1, pr, pg, pb, false);
          if (x + 1 < sw) tryEnqueue(idx + 1, pr, pg, pb, false);
          if (y > 0) tryEnqueue(idx - sw, pr, pg, pb, false);
          if (y + 1 < sh) tryEnqueue(idx + sw, pr, pg, pb, false);
        }

        hadTransparentBackdrop = borderClearCount > (sw + sh) * 0.25;

        for (let y = 1; y < sh - 1; y++) {
          for (let x = 1; x < sw - 1; x++) {
            const idx = y * sw + x;
            if (visited[idx]) continue;
            if (visited[idx - 1] || visited[idx + 1] || visited[idx - sw] || visited[idx + sw]) {
              const p = idx * 4;
              const luma = (d[p] + d[p + 1] + d[p + 2]) / 3;
              if (luma >= 205) d[p + 3] = Math.round(d[p + 3] * 0.42);
            }
          }
        }

        if (recolor) {
          const [tr, tg, tb] = hexToRgb(recolor.targetHex);
          const mid = recolor.midLuma;
          for (let i = 0; i < sw * sh; i++) {
            const p = i * 4;
            if (d[p + 3] === 0) continue;
            const r = d[p];
            const g = d[p + 1];
            const b = d[p + 2];
            const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
            if (mid < 0.35 && lum > 0.65 && Math.max(r, g, b) - Math.min(r, g, b) < 16) continue;
            const rel = Math.max(0.08, Math.min(1.38, lum / mid));
            d[p] = Math.min(255, Math.round(tr * rel));
            d[p + 1] = Math.min(255, Math.round(tg * rel));
            d[p + 2] = Math.min(255, Math.round(tb * rel));
          }
        }

        tctx.putImageData(idata, 0, 0);

        minX = sw;
        minY = sh;
        maxX = 0;
        maxY = 0;
        for (let y = 0; y < sh; y++) {
          for (let x = 0; x < sw; x++) {
            if (d[(y * sw + x) * 4 + 3] > 20) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }
        if (maxX <= minX || maxY <= minY) {
          minX = 0;
          minY = 0;
          maxX = sw - 1;
          maxY = sh - 1;
        }
      } catch {
        // Fallback cleanly if external CDN disallows pixel readback
      }

      const cropW = maxX - minX + 1;
      const cropH = maxY - minY + 1;
      const hookPad = Math.round(cropH * (mode === "pants" ? 0.11 : 0.14));
      const out = document.createElement("canvas");
      out.width = cropW + 24;
      out.height = cropH + hookPad + 10;
      const octx = out.getContext("2d");

      if (octx) {
        const cx = out.width / 2;
        const hookTop = Math.round(hookPad * 0.12);

        octx.save();
        octx.strokeStyle = "#cfa968";
        octx.lineWidth = Math.max(4, Math.round(out.width * 0.015));
        octx.lineCap = "round";
        octx.beginPath();
        octx.moveTo(cx, hookPad + 8);
        octx.lineTo(cx, hookTop + 26);
        octx.bezierCurveTo(cx, hookTop, cx + 24, hookTop, cx + 24, hookTop + 17);
        octx.bezierCurveTo(cx + 24, hookTop + 28, cx + 11, hookTop + 32, cx + 4, hookTop + 28);
        octx.stroke();

        const drawCropped = () => {
          if (!hadTransparentBackdrop) {
            octx.save();
            octx.beginPath();
            octx.roundRect(12, hookPad, cropW, cropH, Math.min(20, Math.round(cropW * 0.06)));
            octx.clip();
            octx.drawImage(tmp, minX, minY, cropW, cropH, 12, hookPad, cropW, cropH);
            octx.restore();
          } else {
            octx.drawImage(tmp, minX, minY, cropW, cropH, 12, hookPad, cropW, cropH);
          }
        };

        if (mode === "pants") {
          const barW = Math.round(cropW * 0.96);
          const barY = Math.round(hookPad * 0.72);
          octx.fillStyle = "#8c6841";
          octx.strokeStyle = "#5c4227";
          octx.lineWidth = 2;
          octx.beginPath();
          octx.roundRect(cx - barW / 2, barY, barW, Math.max(10, Math.round(hookPad * 0.18)), 4);
          octx.fill();
          octx.stroke();

          drawCropped();

          const clipOffset = Math.round(cropW * 0.34);
          const clipW = Math.max(10, Math.round(cropW * 0.055));
          const clipH = Math.max(18, Math.round(hookPad * 0.42));
          for (const sx of [-1, 1]) {
            const rx = cx + sx * clipOffset - clipW / 2;
            octx.fillStyle = "#cfa968";
            octx.fillRect(rx, barY - 2, clipW, clipH);
            octx.fillStyle = "#7a5e2f";
            octx.fillRect(rx + 2, barY + clipH - 6, clipW - 4, 4);
          }
        } else {
          const armSpan = Math.round(cropW * 0.28);
          const neckY = hookPad + 20;
          octx.strokeStyle = "#8f6b43";
          octx.lineWidth = Math.max(7, Math.round(out.width * 0.022));
          octx.beginPath();
          octx.moveTo(cx - armSpan, neckY + 26);
          octx.quadraticCurveTo(cx - armSpan * 0.45, neckY + 2, cx, neckY - 8);
          octx.quadraticCurveTo(cx + armSpan * 0.45, neckY + 2, cx + armSpan, neckY + 26);
          octx.stroke();

          drawCropped();
        }
        octx.restore();
      }

      const tex = new THREEModule.CanvasTexture(out);
      tex.colorSpace = THREEModule.SRGBColorSpace;
      tex.anisotropy = 8;
      tex.needsUpdate = true;
      onDone(tex, out.width, out.height);
    };
    img.onerror = () => {
      if (useCors) tryLoad(false);
      else onError();
    };
    img.src = url;
  };
  tryLoad(true);
}

/* ─── DB Catalog Merging ───────────────────────────────────────────────────── */
function buildRoomsCatalog(remote: ApiProduct[]): Record<RoomGender, StoreItem[]> {
  const result: Record<RoomGender, StoreItem[]> = { homme: [], femme: [] };
  for (const targetRoom of ["homme", "femme"] as RoomGender[]) {
    const consumedIds = new Set<number>();
    const merged: StoreItem[] = [];

    for (const item of ROOM_ITEMS[targetRoom]) {
      const match =
        item.matchNames.length > 0
          ? remote.find((r) => item.matchNames.some((n) => n.toLowerCase() === r.name.toLowerCase()))
          : undefined;
      if (!match) {
        merged.push(item);
        continue;
      }

      const rGender = match.store_gender?.toLowerCase();
      const rSection = match.store_section?.toLowerCase();
      if (rGender && rSection) {
        const belongsInRoom = rGender === "mixte" || rGender === targetRoom;
        if (!belongsInRoom || rSection !== item.cat) {
          continue;
        }
        consumedIds.add(match.id);
        merged.push({
          ...item,
          dbId: match.id,
          title: match.name,
          price: Number(match.price) || item.price,
          stock: match.stock ?? item.stock,
          image: match.image || item.image,
          gallery: [match.image || item.image],
          recolor: match.image && match.image !== item.image ? undefined : item.recolor,
          kind: match.description?.trim() ? match.description.trim().slice(0, 64) : item.kind,
        });
      } else {
        consumedIds.add(match.id);
        merged.push({
          ...item,
          dbId: match.id,
          price: Number(match.price) || item.price,
          stock: match.stock ?? item.stock,
        });
      }
    }

    for (const p of remote) {
      const rGender = p.store_gender?.toLowerCase();
      const rSection = p.store_section?.toLowerCase() as WallSection | undefined;
      if (!rGender || !rSection) continue;
      if (!(rSection in SECTION_LABELS)) continue;
      if (rGender !== targetRoom && rGender !== "mixte") continue;
      if (consumedIds.has(p.id)) continue;

      const cutoutMode: CutoutMode =
        rSection === "accessoires" ? "plaque" : rSection === "pantalons" ? "pants" : "garment";
      const defaultSizes =
        rSection === "accessoires"
          ? ["Taille Unique"]
          : rSection === "pantalons"
            ? targetRoom === "femme"
              ? ["34", "36", "38", "40", "42"]
              : ["38", "40", "42", "44", "46"]
            : targetRoom === "femme"
              ? ["XS", "S", "M", "L"]
              : ["S", "M", "L", "XL"];

      merged.push({
        id: `db-${targetRoom}-${rSection}-${p.id}`,
        dbId: p.id,
        matchNames: [],
        cat: rSection,
        title: p.name,
        price: Number(p.price) || 0,
        kind:
          p.description?.trim().slice(0, 64) ||
          `${targetRoom === "homme" ? "Homme" : "Femme"} · ${SECTION_LABELS[rSection]}`,
        image: p.image,
        gallery: [p.image],
        cutoutMode,
        px: rSection === "accessoires" ? [520, 520] : rSection === "pantalons" ? [520, 820] : [600, 780],
        sizes: defaultSizes,
        colors: [{ name: "Atelier", hex: "#d6cec2", tint: "#fff7ed" }],
        stock: p.stock ?? 10,
      });
    }

    result[targetRoom] = merged;
  }
  return result;
}

/* ─── Component ────────────────────────────────────────────────────────────── */
export default function VirtualStore3D() {
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);

  const [room, setRoom] = useState<RoomGender>("homme");
  const [itemsByRoom, setItemsByRoom] = useState<Record<RoomGender, StoreItem[]>>(ROOM_ITEMS);
  const itemsRef = useRef<Record<RoomGender, StoreItem[]>>(ROOM_ITEMS);
  const [catalogReady, setCatalogReady] = useState(false);
  const [catalogVersion, setCatalogVersion] = useState(0);
  const catalogSigRef = useRef<string>("");
  const initialSectionRef = useRef<"store" | WallSection>("store");

  const [mode, setMode] = useState<"store" | WallSection>("store");
  const [openIndex, setOpenIndex] = useState<number>(-1);
  const [selectedSize, setSelectedSize] = useState<string>("");
  const [selectedColorIdx, setSelectedColorIdx] = useState<number>(0);
  const [qty, setQty] = useState<number>(1);
  const [zoomIdx, setZoomIdx] = useState<number>(-1);
  const [adding, setAdding] = useState<boolean>(false);
  const [added, setAdded] = useState<boolean>(false);
  const [toast, setToast] = useState<{ text: string; needsAuth?: boolean } | null>(null);

  const engineRef = useRef<{
    goMode: (m: "store" | WallSection) => void;
    openPiece: (i: number) => void;
    closePanel: () => void;
    stepPiece: (d: number) => void;
    setColorTint: (i: number, hexColor: string) => void;
    getScreenOrigin: (i: number) => { x: number; y: number; w: number; h: number } | null;
  } | null>(null);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showToast = useCallback((text: string, needsAuth = false) => {
    setToast({ text, needsAuth });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 4500);
  }, []);

  const switchRoom = useCallback((target: RoomGender) => {
    const el = rootRef.current;
    el?.classList.add("is-switching");
    el?.classList.remove("is-open", "is-ready");
    setOpenIndex(-1);
    setZoomIdx(-1);
    setMode("store");
    setTimeout(() => {
      setRoom(target);
      el?.classList.remove("is-switching");
    }, 180);
  }, []);

  // Sync live DB products into the 3D boutique (including admin-added Homme/Femme items)
  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get("room")?.toLowerCase();
    const sectionParam = params.get("section")?.toLowerCase();
    if (roomParam === "homme" || roomParam === "femme") {
      setRoom(roomParam);
    }
    if (
      sectionParam === "hoodies" ||
      sectionParam === "vestes" ||
      sectionParam === "pantalons" ||
      sectionParam === "accessoires"
    ) {
      initialSectionRef.current = sectionParam;
    }

    const syncCatalog = (isInitial = false) => {
      const failSafe = isInitial
        ? setTimeout(() => {
            if (active) setCatalogReady(true);
          }, 2500)
        : null;

      apiFetch<ApiProduct[]>("/products", { cache: "no-store" })
        .then((remote) => {
          if (!active || !Array.isArray(remote)) return;
          const sig = remote
            .map(
              (p) =>
                `${p.id}:${p.name}:${p.price}:${p.image}:${p.stock}:${p.store_gender ?? ""}:${p.store_section ?? ""}`,
            )
            .join("|");
          if (sig === catalogSigRef.current && !isInitial) return;

          catalogSigRef.current = sig;
          const updated = buildRoomsCatalog(remote);
          itemsRef.current = updated;
          setItemsByRoom(updated);
          if (!isInitial) {
            setCatalogVersion((v) => v + 1);
          }
        })
        .catch(() => {})
        .finally(() => {
          if (failSafe) clearTimeout(failSafe);
          if (active && isInitial) setCatalogReady(true);
        });
    };

    syncCatalog(true);
    const onFocus = () => syncCatalog(false);
    window.addEventListener("focus", onFocus);
    window.addEventListener("products-changed", onFocus);
    return () => {
      active = false;
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("products-changed", onFocus);
    };
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (zoomIdx >= 0) setZoomIdx(-1);
        else if (openIndex >= 0) engineRef.current?.closePanel();
      } else if (openIndex >= 0 && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
        const d = e.key === "ArrowRight" ? 1 : -1;
        if (zoomIdx >= 0) {
          const gal = itemsRef.current[room][openIndex]?.gallery || [];
          if (gal.length > 1) setZoomIdx((z) => (z + d + gal.length) % gal.length);
        } else {
          engineRef.current?.stepPiece(d);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openIndex, zoomIdx, room]);

  // Mobile sheet pull-down gesture
  useEffect(() => {
    const pn = panelRef.current;
    if (!pn) return;
    let y0: number | null = null;
    let dy = 0;
    const onDown = (e: PointerEvent) => {
      if (window.innerWidth > 760 || e.pointerType === "mouse") return;
      const target = e.target as HTMLElement;
      if (target.closest("button, input, select, a, label")) return;
      y0 = e.clientY;
      dy = 0;
      pn.style.transition = "none";
      try {
        pn.setPointerCapture(e.pointerId);
      } catch { }
    };
    const onMove = (e: PointerEvent) => {
      if (y0 === null) return;
      dy = Math.max(0, e.clientY - y0);
      pn.style.transform = `translateY(${dy}px)`;
    };
    const onUp = () => {
      if (y0 === null) return;
      y0 = null;
      pn.style.transition = "";
      pn.style.transform = "";
      if (dy > 70) engineRef.current?.closePanel();
    };
    pn.addEventListener("pointerdown", onDown);
    pn.addEventListener("pointermove", onMove);
    pn.addEventListener("pointerup", onUp);
    pn.addEventListener("pointercancel", onUp);
    return () => {
      pn.removeEventListener("pointerdown", onDown);
      pn.removeEventListener("pointermove", onMove);
      pn.removeEventListener("pointerup", onUp);
      pn.removeEventListener("pointercancel", onUp);
    };
  }, []);

  /* ─── Three.js 3D Room Engine (rebuilt cleanly per room: Homme / Femme) ─── */
  useEffect(() => {
    if (!catalogReady) return;
    const el = rootRef.current;
    if (!el) return;

    let disposed = false;
    let cleanupFn: (() => void) | null = null;

    const testCanvas = document.createElement("canvas");
    let hasGL = false;
    try {
      hasGL = !!(window.WebGL2RenderingContext && testCanvas.getContext("webgl2"));
    } catch { }
    if (!hasGL) {
      el.classList.add("is-flat");
      return;
    }

    import("three").then((THREE) => {
      if (disposed) return;

      const listItems = itemsRef.current[room];
      const targetOtherRoom: RoomGender = room === "homme" ? "femme" : "homme";
      const seed = { v: room === "homme" ? 11 : 37 };
      const rnd = () => {
        seed.v = (seed.v * 16807) % 2147483647;
        return seed.v / 2147483647;
      };
      const hex = (c: THREE.Color) => "#" + c.getHexString();
      const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
      const damp = (k: number, dt: number) => 1 - Math.exp(-k * dt);
      const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
      const paint = (w: number, h: number, fn: (g: CanvasRenderingContext2D, w: number, h: number) => void) => {
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const g = c.getContext("2d");
        if (g) fn(g, w, h);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        return t;
      };

      // Symmetrical luxury boutique gallery (9.6m x 9.6m)
      const ROOM = { x: 4.8, z0: -4.8, z1: 4.8, h: 3.9 };
      const RAIL_Y = 2.02;
      const RAIL_TALLEST = 1.12;
      const cv = el.querySelector<HTMLCanvasElement>(".vs3-canvas")!;
      const capEl = el.querySelector<HTMLElement>(".vs3-cap")!;

      const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: "high-performance" });
      const lightTier =
        matchMedia("(max-width: 760px)").matches ||
        (navigator.hardwareConcurrency || 8) <= 4;
      const qState = { level: lightTier ? 1 : 0, n: 0, sum: 0 };
      renderer.setPixelRatio(Math.min(devicePixelRatio, lightTier ? 1.5 : 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.0;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;

      const scene = new THREE.Scene();
      const WALL = new THREE.Color("#e8e1d6");
      const FEATURE = new THREE.Color("#26342d");
      const FLOOR = new THREE.Color("#a89e91");
      const WOOD = new THREE.Color("#bc9f7c");
      const METAL = new THREE.Color("#b8955a");
      const GLOW = new THREE.Color("#ffd49a");
      const INK = new THREE.Color("#efe5cf");
      scene.background = WALL.clone().multiplyScalar(0.5);

      const camera = new THREE.PerspectiveCamera(52, 1, 0.05, 60);

      const pm = new THREE.PMREMGenerator(renderer);
      {
        const env = new THREE.Scene();
        env.add(
          new THREE.Mesh(
            new THREE.BoxGeometry(12, 6, 12),
            new THREE.MeshBasicMaterial({ color: WALL.clone().multiplyScalar(0.55), side: THREE.BackSide }),
          ),
        );
        for (const x of [-3, 0, 3]) {
          const p = new THREE.Mesh(
            new THREE.PlaneGeometry(0.5, 9),
            new THREE.MeshBasicMaterial({ color: GLOW.clone().multiplyScalar(5), side: THREE.DoubleSide }),
          );
          p.position.set(x, 2.9, 0);
          p.rotation.set(Math.PI / 2, 0, 0);
          env.add(p);
        }
        scene.environment = pm.fromScene(env, 0.04).texture;
        scene.environmentIntensity = 0.55;
      }

      const plaster = (base: THREE.Color, wide: boolean, strength = 1) =>
        paint(1024, 512, (g, w, h) => {
          g.fillStyle = hex(base);
          g.fillRect(0, 0, w, h);
          for (let i = 0; i < 320; i++) {
            const x = rnd() * w,
              y = rnd() * h,
              r = 30 + rnd() * 130;
            const gr = g.createRadialGradient(x, y, 0, x, y, r);
            gr.addColorStop(
              0,
              rnd() > 0.5 ? `rgba(255,255,255,${0.05 * strength})` : `rgba(40,30,20,${0.05 * strength})`,
            );
            gr.addColorStop(1, "rgba(0,0,0,0)");
            g.fillStyle = gr;
            g.fillRect(x - r, y - r, r * 2, r * 2);
          }
          const edge = (x0: number, y0: number, x1: number, y1: number, a: number) => {
            const gr = g.createLinearGradient(x0, y0, x1, y1);
            gr.addColorStop(0, `rgba(30,22,14,${a})`);
            gr.addColorStop(1, "rgba(30,22,14,0)");
            g.fillStyle = gr;
            g.fillRect(0, 0, w, h);
          };
          edge(0, h, 0, h * 0.6, 0.22);
          edge(0, 0, 0, h * 0.2, 0.12);
          edge(0, 0, w * (wide ? 0.07 : 0.1), 0, 0.2);
          edge(w, 0, w * (wide ? 0.93 : 0.9), 0, 0.2);
          for (let i = 0; i < 12000; i++) {
            g.fillStyle = `rgba(0,0,0,${rnd() * 0.032})`;
            g.fillRect(rnd() * w, rnd() * h, 1, 1);
          }
        });

      const concrete = paint(1024, 1024, (g, w, h) => {
        g.fillStyle = hex(FLOOR);
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 400; i++) {
          const x = rnd() * w,
            y = rnd() * h,
            r = 14 + rnd() * 100;
          const gr = g.createRadialGradient(x, y, 0, x, y, r);
          gr.addColorStop(0, rnd() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(60,50,40,0.06)");
          gr.addColorStop(1, "rgba(0,0,0,0)");
          g.fillStyle = gr;
          g.fillRect(x - r, y - r, r * 2, r * 2);
        }
        for (let i = 0; i < 8000; i++) {
          g.fillStyle = `rgba(40,32,24,${rnd() * 0.055})`;
          g.fillRect(rnd() * w, rnd() * h, 1.5, 1.5);
        }
        g.strokeStyle = "rgba(40,30,20,0.12)";
        g.lineWidth = 2;
        for (const p of [w / 3, (2 * w) / 3]) {
          g.beginPath();
          g.moveTo(p, 0);
          g.lineTo(p, h);
          g.stroke();
          g.beginPath();
          g.moveTo(0, p);
          g.lineTo(w, p);
          g.stroke();
        }
      });

      const grain = paint(512, 1024, (g, w, h) => {
        g.fillStyle = hex(WOOD);
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 110; i++) {
          const x = rnd() * w;
          g.strokeStyle = `rgba(90,55,25,${0.04 + rnd() * 0.1})`;
          g.lineWidth = 0.6 + rnd() * 2.2;
          g.beginPath();
          g.moveTo(x, 0);
          for (let y = 0; y <= h; y += 20) g.lineTo(x + Math.sin(y * 0.01 + i) * (3 + rnd() * 3), y);
          g.stroke();
        }
      });

      const glowTex = paint(256, 256, (g, w, h) => {
        const gr = g.createLinearGradient(0, 0, 0, h);
        gr.addColorStop(0, "rgba(255,255,255,1)");
        gr.addColorStop(0.35, "rgba(255,255,255,0.35)");
        gr.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = gr;
        g.fillRect(0, 0, w, h);
      });
      const haloTex = paint(256, 256, (g, w, h) => {
        const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
        gr.addColorStop(0, "rgba(255,255,255,0.9)");
        gr.addColorStop(0.5, "rgba(255,255,255,0.3)");
        gr.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = gr;
        g.fillRect(0, 0, w, h);
      });
      const blobTex = paint(128, 128, (g) => {
        const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        gr.addColorStop(0, "rgba(30,24,18,1)");
        gr.addColorStop(1, "rgba(30,24,18,0)");
        g.fillStyle = gr;
        g.fillRect(0, 0, 128, 128);
      });
      const coneTex = paint(64, 256, (g, w, h) => {
        const gr = g.createLinearGradient(0, 0, 0, h);
        gr.addColorStop(0, "rgba(255,255,255,0.9)");
        gr.addColorStop(0.35, "rgba(255,255,255,0.35)");
        gr.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = gr;
        g.fillRect(0, 0, w, h);
      });

      const mats = {
        wall: (wide: boolean) => new THREE.MeshStandardMaterial({ map: plaster(WALL, wide, 0.5), roughness: 0.94 }),
        feature: new THREE.MeshStandardMaterial({ map: plaster(FEATURE, true, 0.9), roughness: 0.7 }),
        floor: new THREE.MeshStandardMaterial({
          map: concrete,
          roughness: 0.3,
          metalness: 0,
          color: new THREE.Color(0.86, 0.85, 0.83),
        }),
        ceil: new THREE.MeshStandardMaterial({
          map: plaster(WALL.clone().lerp(new THREE.Color("#ffffff"), 0.3), true, 0.5),
          roughness: 1,
        }),
        wood: new THREE.MeshStandardMaterial({ map: grain, roughness: 0.55 }),
        metal: new THREE.MeshStandardMaterial({ color: METAL, roughness: 0.28, metalness: 1 }),
        black: new THREE.MeshStandardMaterial({ color: "#1b1a19", roughness: 0.45, metalness: 0.4 }),
        boucle: new THREE.MeshStandardMaterial({ color: "#efe8dc", roughness: 1 }),
        ceramic: new THREE.MeshStandardMaterial({ color: "#d9d0c3", roughness: 0.6 }),
        leaf: new THREE.MeshStandardMaterial({ color: "#6d7c52", roughness: 0.8, side: THREE.DoubleSide }),
        bark: new THREE.MeshStandardMaterial({ color: "#6d5c48", roughness: 1 }),
        light: new THREE.MeshBasicMaterial({
          color: GLOW.clone().lerp(new THREE.Color("#ffffff"), 0.4).multiplyScalar(1.6),
        }),
        rug: new THREE.MeshStandardMaterial({
          map: paint(512, 512, (g, w, h) => {
            g.fillStyle = "#b9ab95";
            g.fillRect(0, 0, w, h);
            for (let i = 0; i < 24000; i++) {
              g.fillStyle = `rgba(${rnd() > 0.5 ? "255,250,240" : "80,66,50"},${rnd() * 0.11})`;
              g.fillRect(rnd() * w, rnd() * h, 2, 2);
            }
            g.strokeStyle = "rgba(80,66,50,0.24)";
            g.lineWidth = 10;
            g.beginPath();
            g.arc(w / 2, h / 2, w * 0.44, 0, Math.PI * 2);
            g.stroke();
          }),
          roughness: 1,
        }),
      };

      const W = ROOM.x * 2,
        D = ROOM.z1 - ROOM.z0,
        ZC = (ROOM.z0 + ROOM.z1) / 2;
      const addPlane = (w: number, h: number, m: THREE.Material) => {
        const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
        p.receiveShadow = true;
        scene.add(p);
        return p;
      };
      const addBox = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
        b.position.set(x, y, z);
        b.castShadow = true;
        b.receiveShadow = true;
        scene.add(b);
        return b;
      };
      const addGlow = (w: number, h: number, x: number, y: number, z: number, ry: number, o = 0.5, tex = glowTex) => {
        const p = new THREE.Mesh(
          new THREE.PlaneGeometry(w, h),
          new THREE.MeshBasicMaterial({
            map: tex,
            color: GLOW,
            transparent: true,
            opacity: o,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        );
        p.position.set(x, y, z);
        p.rotation.set(0, ry, 0);
        p.renderOrder = 2;
        scene.add(p);
        return p;
      };
      const makeShade = (w: number, h: number, o: number) =>
        new THREE.Mesh(
          new THREE.PlaneGeometry(w, h),
          new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity: o, depthWrite: false }),
        );

      /* Room Shell */
      const floor = addPlane(W, D, mats.floor);
      floor.rotation.x = -Math.PI / 2;
      floor.position.set(0, 0, ZC);
      const ceil = addPlane(W, D, mats.ceil);
      ceil.rotation.x = Math.PI / 2;
      ceil.position.set(0, ROOM.h, ZC);
      const back = addPlane(W, ROOM.h, mats.feature);
      back.position.set(0, ROOM.h / 2, ROOM.z0);
      const front = addPlane(W, ROOM.h, mats.wall(true));
      front.position.set(0, ROOM.h / 2, ROOM.z1);
      front.rotation.y = Math.PI;
      const leftWall = addPlane(D, ROOM.h, mats.wall(false));
      leftWall.position.set(-ROOM.x, ROOM.h / 2, ZC);
      leftWall.rotation.y = Math.PI / 2;
      const rightWall = addPlane(D, ROOM.h, mats.wall(false));
      rightWall.position.set(ROOM.x, ROOM.h / 2, ZC);
      rightWall.rotation.y = -Math.PI / 2;

      // Plinth strips
      for (const [x, z, ry, len] of [
        [0, ROOM.z0 + 0.004, 0, W],
        [0, ROOM.z1 - 0.004, Math.PI, W],
        [-ROOM.x + 0.004, ZC, Math.PI / 2, D],
        [ROOM.x - 0.004, ZC, -Math.PI / 2, D],
      ] as [number, number, number, number][]) {
        const b = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.07), new THREE.MeshBasicMaterial({ color: "#2a2622" }));
        b.position.set(x, 0.035, z);
        b.rotation.y = ry;
        scene.add(b);
      }

      // Ceiling lights
      for (const x of [-2.8, 0, 2.8]) {
        const s = addBox(0.08, 0.02, D * 0.78, mats.light, x, ROOM.h - 0.005, ZC);
        s.castShadow = false;
      }

      // Lighting
      scene.add(new THREE.HemisphereLight("#fff4e6", "#5c5045", 0.55));
      const key = new THREE.DirectionalLight("#fff1dd", 0.9);
      key.position.set(1.5, 7, 2.5);
      key.target.position.set(0, 0, -1);
      key.castShadow = true;
      key.shadow.mapSize.set(2048, 2048);
      key.shadow.radius = 10;
      key.shadow.bias = -0.0005;
      Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 20 });
      scene.add(key, key.target);

      const coneMat = new THREE.MeshBasicMaterial({
        map: coneTex,
        color: GLOW,
        transparent: true,
        opacity: 0.08,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });

      const spotLight = (
        x: number,
        z: number,
        tx: number,
        ty: number,
        tz: number,
        power: number,
        angle = 0.42,
        shadow = false,
        cone = true,
      ) => {
        const s = new THREE.SpotLight(GLOW, power, 10, angle, 0.85, 2);
        s.position.set(x, ROOM.h - 0.25, z);
        s.target.position.set(tx, ty, tz);
        if (shadow && !lightTier) {
          s.castShadow = true;
          s.shadow.mapSize.set(1024, 1024);
          s.shadow.radius = 6;
          s.shadow.bias = -0.0008;
        }
        scene.add(s, s.target);
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.16, 18), mats.black);
        c.position.set(x, ROOM.h - 0.18, z);
        c.lookAt(tx, ty, tz);
        c.rotateX(Math.PI / 2);
        scene.add(c);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.04, 18), mats.light);
        lens.position.set(0, -0.081, 0);
        lens.rotation.x = Math.PI / 2;
        c.add(lens);
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 8), mats.black);
        stem.position.set(x, ROOM.h - 0.05, z);
        scene.add(stem);
        if (cone) {
          const from = new THREE.Vector3(x, ROOM.h - 0.26, z);
          const dir = new THREE.Vector3(tx, ty, tz).sub(from);
          const L = dir.length() * 0.92;
          dir.normalize();
          const m = new THREE.Mesh(new THREE.ConeGeometry(Math.tan(angle) * L * 0.72, L, 36, 1, true), coneMat);
          m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
          m.position.copy(from).addScaledVector(dir, L / 2);
          m.renderOrder = 2;
          scene.add(m);
        }
      };

      /* ── Shared Builder for the 3 Brass-Rail Walls (Hoodies, Pantalons, Vestes) ── */
      type RailWall = "hoodies" | "pantalons" | "vestes";
      interface RailWallDef {
        indices: number[];
        wallPos: THREE.Vector3;
        face: number;
        fwd: THREE.Vector3;
        right: THREE.Vector3;
        title: string;
        subtitle?: string;
        fullWidthFeature: boolean;
        gap: number;
        half: number;
      }

      const buildRailWall = (
        cat: RailWall,
        wallCentre: THREE.Vector3,
        face: number,
        title: string,
        fullWidthFeature: boolean,
        subtitle?: string,
      ): RailWallDef => {
        const indices = listItems.map((_, i) => i).filter((i) => listItems[i].cat === cat);
        const maxSafeHalf = fullWidthFeature ? 2.85 : 1.78;
        const baseGap = indices.length > 5 ? 0.50 : 0.62;
        const rawHalf = indices.length > 1 ? ((indices.length - 1) * baseGap) / 2 : 0.95;
        const gap =
          indices.length > 1 && rawHalf > maxSafeHalf
            ? (maxSafeHalf * 2) / (indices.length - 1)
            : baseGap;
        const half = indices.length > 1 ? Math.max(0.95, ((indices.length - 1) * gap) / 2) : 0.95;
        const fwd = new THREE.Vector3(Math.sin(face), 0, Math.cos(face));
        const right = new THREE.Vector3(Math.cos(face), 0, -Math.sin(face));
        const railCenter = wallCentre.clone().addScaledVector(fwd, 0.32);

        const backdropW = fullWidthFeature ? W : Math.min(half * 2 + 2.1, 5.6);
        if (!fullWidthFeature) {
          const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(backdropW, ROOM.h), mats.feature);
          backdrop.position.set(wallCentre.x + fwd.x * 0.008, ROOM.h / 2, wallCentre.z + fwd.z * 0.008);
          backdrop.rotation.y = face;
          backdrop.receiveShadow = true;
          scene.add(backdrop);
        }

        // Hidden ceiling light cove & wall glow
        const cove = new THREE.Group();
        cove.position.set(wallCentre.x + fwd.x * 0.04, ROOM.h - 0.01, wallCentre.z + fwd.z * 0.04);
        cove.rotation.y = face;
        const coveBar = new THREE.Mesh(new THREE.BoxGeometry(backdropW, 0.02, 0.06), mats.light);
        cove.add(coveBar);
        scene.add(cove);
        addGlow(backdropW, 1.7, wallCentre.x + fwd.x * 0.015, ROOM.h - 0.85, wallCentre.z + fwd.z * 0.015, face, 0.28);

        // Brass rail bar + wall arms & mounting plates
        const railLen = half * 2 + 0.9;
        const barGrp = new THREE.Group();
        barGrp.position.set(railCenter.x, RAIL_Y, railCenter.z);
        barGrp.rotation.y = face;
        scene.add(barGrp);

        const barMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, railLen, 20), mats.metal);
        barMesh.rotation.z = Math.PI / 2;
        barMesh.castShadow = true;
        barGrp.add(barMesh);

        for (const sx of [-1, 1]) {
          const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 12), mats.metal);
          arm.rotation.x = Math.PI / 2;
          arm.position.set(sx * (half + 0.4), 0, -0.16);
          barGrp.add(arm);

          const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 24), mats.metal);
          plate.rotation.x = Math.PI / 2;
          plate.position.set(sx * (half + 0.4), 0, -0.31);
          barGrp.add(plate);
        }

        // Oak plinth + LED underglow along floor
        const plinthGrp = new THREE.Group();
        plinthGrp.position.set(wallCentre.x + fwd.x * 0.19, 0.05, wallCentre.z + fwd.z * 0.19);
        plinthGrp.rotation.y = face;
        const plinthMesh = new THREE.Mesh(new THREE.BoxGeometry(half * 2 + 1.25, 0.1, 0.38), mats.wood);
        plinthMesh.castShadow = plinthMesh.receiveShadow = true;
        plinthGrp.add(plinthMesh);
        const led = new THREE.Mesh(new THREE.BoxGeometry(half * 2 + 1.25, 0.008, 0.02), mats.light);
        led.position.set(0, -0.046, 0.2);
        plinthGrp.add(led);
        scene.add(plinthGrp);

        // 3 overhead spotlights
        for (const sOffset of [-half * 0.66, 0, half * 0.66]) {
          const sp = railCenter.clone().addScaledVector(right, sOffset).addScaledVector(fwd, 1.15);
          const tg = wallCentre.clone().addScaledVector(right, sOffset);
          spotLight(sp.x, sp.z, tg.x, 1.35, tg.z, 24, 0.5, sOffset === 0);
        }

        // Backlit wall signage
        const logoTex = paint(2048, 512, (g, w, h) => {
          g.clearRect(0, 0, w, h);
          let size = 250;
          g.font = `italic 900 ${size}px 'Arial Black', sans-serif`;
          while (g.measureText(title).width > w * 0.88 && size > 56) {
            size -= 10;
            g.font = `italic 900 ${size}px 'Arial Black', sans-serif`;
          }
          g.textAlign = "center";
          g.textBaseline = "middle";
          g.shadowColor = "rgba(255,214,150,0.55)";
          g.shadowBlur = 40;
          g.fillStyle = hex(INK);
          g.fillText(title, w / 2, subtitle ? h * 0.44 : h / 2);
          g.shadowBlur = 0;
          g.fillText(title, w / 2, subtitle ? h * 0.44 : h / 2);
          if (subtitle) {
            g.font = "600 44px Inter, Arial, sans-serif";
            g.globalAlpha = 0.72;
            g.fillText(subtitle, w / 2, h * 0.78);
          }
        });
        const logoMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(2.4, 0.6),
          new THREE.MeshBasicMaterial({ map: logoTex, transparent: true, depthWrite: false }),
        );
        logoMesh.position.set(wallCentre.x + fwd.x * 0.032, 2.78, wallCentre.z + fwd.z * 0.032);
        logoMesh.rotation.y = face;
        scene.add(logoMesh);
        addGlow(3.2, 1.2, wallCentre.x + fwd.x * 0.018, 2.78, wallCentre.z + fwd.z * 0.018, face, 0.14, haloTex);

        return { indices, wallPos: wallCentre, face, fwd, right, title, subtitle, fullWidthFeature, gap, half };
      };

      const roomBadge = room === "homme" ? "CHAMBRE HOMME" : "CHAMBRE FEMME";
      const railWalls: Record<RailWall, RailWallDef> = {
        hoodies: buildRailWall("hoodies", new THREE.Vector3(0, 0, ROOM.z0), 0, "LUXE.AI", true, `HOODIES · ${roomBadge}`),
        pantalons: buildRailWall(
          "pantalons",
          new THREE.Vector3(ROOM.x, 0, 0),
          -Math.PI / 2,
          "PANTALONS",
          false,
          roomBadge,
        ),
        vestes: buildRailWall("vestes", new THREE.Vector3(0, 0, ROOM.z1), Math.PI, "VESTES", false, roomBadge),
      };

      /* ── Mur 4 : Accessoires (Left Wall Oak Pegboard "comme il est") ── */
      const accIndices = listItems.map((_, i) => i).filter((i) => listItems[i].cat === "accessoires");
      const pegCols = accIndices.length <= 6 ? 3 : accIndices.length <= 12 ? 4 : 5;
      const pegRows = Math.max(2, Math.ceil(accIndices.length / pegCols));
      const accColStep = pegCols >= 5 ? 0.54 : 0.62;
      const accRowStep = pegRows >= 4 ? 0.38 : 0.44;
      const pegW = pegCols * accColStep + 0.28;
      const pegH = Math.min(2.38, pegRows * accRowStep + 0.32);
      const pegY = 1.62;
      const pegTop = pegY + pegH / 2 - 0.24;
      const pegTex = paint(1024, 640, (g, w, h) => {
        g.fillStyle = hex(WOOD.clone().lerp(new THREE.Color("#f1e4cc"), 0.35));
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 240; i++) {
          const y = rnd() * h;
          g.strokeStyle = `rgba(120,80,40,${0.025 + rnd() * 0.05})`;
          g.lineWidth = 0.5 + rnd() * 1.2;
          g.beginPath();
          g.moveTo(0, y);
          for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.006 + i) * 2.5);
          g.stroke();
        }
        for (let y = 24; y < h; y += 40) {
          for (let x = 24; x < w; x += 40) {
            g.fillStyle = "rgba(40,24,10,0.6)";
            g.beginPath();
            g.arc(x, y, 4.5, 0, Math.PI * 2);
            g.fill();
          }
        }
      });
      const pegMat = new THREE.MeshStandardMaterial({ map: pegTex, roughness: 0.6 });
      const pegboard = new THREE.Mesh(new THREE.BoxGeometry(0.04, pegH, pegW), [
        pegMat,
        mats.wood,
        mats.wood,
        mats.wood,
        mats.wood,
        mats.wood,
      ]);
      pegboard.position.set(-ROOM.x + 0.07, pegY, 0);
      pegboard.castShadow = pegboard.receiveShadow = true;
      scene.add(pegboard);
      addGlow(pegW + 0.7, pegH + 0.7, -ROOM.x + 0.012, pegY, 0, Math.PI / 2, 0.38, haloTex);
      spotLight(-ROOM.x + 1.6, 0, -ROOM.x, 1.6, 0, 22, 0.55, true);

      /* ── Center Rug & Bouclé Bench ── */
      {
        const rug = new THREE.Mesh(new THREE.CircleGeometry(1.45, 64), mats.rug);
        rug.rotation.x = -Math.PI / 2;
        rug.position.set(-0.75, 0.006, 0.5);
        rug.receiveShadow = true;
        scene.add(rug);

        const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.36, 48), mats.boucle);
        seat.position.set(-0.75, 0.24, 0.5);
        seat.castShadow = seat.receiveShadow = true;
        scene.add(seat);

        const top = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.07, 16, 64), mats.boucle);
        top.rotation.x = Math.PI / 2;
        top.position.set(-0.75, 0.42, 0.5);
        top.castShadow = true;
        scene.add(top);

        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.06, 40), mats.black);
        base.position.set(-0.75, 0.03, 0.5);
        scene.add(base);
        spotLight(-0.75, 0.5, -0.75, 0.3, 0.5, 10, 0.5, false, false);
      }

      /* ── Olive Trees (Back Corners, clear of all 4 displays) ── */
      const addTree = (x: number, z: number) => {
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.6, 32), mats.ceramic);
        pot.position.set(x, 0.3, z);
        pot.castShadow = pot.receiveShadow = true;
        scene.add(pot);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.045, 1.7, 8), mats.bark);
        trunk.position.set(x, 1.4, z);
        trunk.rotation.z = 0.06;
        trunk.castShadow = true;
        scene.add(trunk);
        const n = 1200;
        const leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.07, 0.02), mats.leaf, n);
        const o = new THREE.Object3D();
        for (let i = 0; i < n; i++) {
          const c = Math.floor(rnd() * 6);
          const cx = [0, 0.26, -0.22, 0.14, -0.1, 0.05][c];
          const cy = [2.25, 2.0, 1.95, 1.75, 2.45, 1.6][c];
          const cz = [0, -0.12, 0.14, 0.22, -0.06, -0.2][c];
          const u = rnd() * Math.PI * 2;
          const v = Math.acos(2 * rnd() - 1);
          const r = 0.3 * Math.cbrt(rnd());
          o.position.set(
            x + cx + r * Math.sin(v) * Math.cos(u),
            cy + r * Math.cos(v) * 0.8,
            z + cz + r * Math.sin(v) * Math.sin(u),
          );
          o.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
          o.updateMatrix();
          leaves.setMatrixAt(i, o.matrix);
        }
        leaves.castShadow = true;
        scene.add(leaves);
      };
      addTree(-ROOM.x + 0.55, ROOM.z0 + 0.55);
      addTree(ROOM.x - 0.55, ROOM.z0 + 0.55);

      /* ── Posters & Lookbook Frames ── */
      const posterList = POSTERS_BY_ROOM[room];
      const addPoster = (x: number, y: number, z: number, ry: number, w: number, h: number, idx: number) => {
        const g = new THREE.Group();
        g.position.set(x, y, z);
        g.rotation.y = ry;
        scene.add(g);
        const fr = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, h + 0.06, 0.035), mats.black);
        fr.position.z = 0.018;
        fr.castShadow = true;
        g.add(fr);
        const mount = new THREE.Mesh(
          new THREE.PlaneGeometry(w, h),
          new THREE.MeshStandardMaterial({ color: "#f3efe7", roughness: 1 }),
        );
        mount.position.z = 0.036;
        g.add(mount);
        const pw = w * 0.9,
          ph = h * 0.92;
        const pm = new THREE.MeshStandardMaterial({ color: "#e8e1d6", roughness: 0.85 });
        const pic = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), pm);
        pic.position.z = 0.037;
        g.add(pic);
        new THREE.TextureLoader().load(posterList[idx % posterList.length], (t) => {
          t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = 4;
          const a = t.image.width / t.image.height;
          const f = pw / ph;
          if (a > f) {
            t.repeat.set(f / a, 1);
            t.offset.set((1 - f / a) / 2, 0);
          } else {
            t.repeat.set(1, a / f);
            t.offset.set(0, (1 - a / f) / 2);
          }
          pm.map = t;
          pm.color.set("#ffffff");
          pm.needsUpdate = true;
          kick();
        });
      };
      addPoster(-ROOM.x, 1.78, -3.05, Math.PI / 2, 0.62, 0.84, 0);
      addPoster(-ROOM.x, 1.78, 3.05, Math.PI / 2, 0.62, 0.84, 1);
      addPoster(ROOM.x, 1.78, -3.5, -Math.PI / 2, 0.62, 0.86, 2);
      addPoster(ROOM.x, 1.78, 3.5, -Math.PI / 2, 0.62, 0.86, 3);

      /* ── Dressed Corner Mannequin (Front-Left Corner) ── */
      let manq: { holder: THREE.Group; face: number; turn: number } | null = null;
      {
        const mx = -ROOM.x + 1.15,
          mz = ROOM.z1 - 1.1,
          H = 2.0,
          face = Math.atan2(-mx, -mz);
        const pool = new THREE.Mesh(
          new THREE.PlaneGeometry(0.65, 0.65),
          new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity: 0.42, depthWrite: false }),
        );
        pool.rotation.x = -Math.PI / 2;
        pool.position.set(mx, 0.003, mz);
        scene.add(pool);

        const mm = new THREE.MeshBasicMaterial({
          color: new THREE.Color(1, 0.965, 0.92),
          transparent: true,
          alphaTest: 0.03,
          depthWrite: false,
          opacity: 0,
        });
        const fig = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mm);
        const holder = new THREE.Group();
        holder.position.set(mx, 0, mz);
        holder.rotation.y = face;
        holder.add(fig);
        scene.add(holder);
        manq = { holder, face, turn: -0.25 };

        const manqSrc = room === "homme" ? "/images/mannequin-dressed.svg" : "/images/mannequin-femme-dressed.svg";
        loadBoutiqueTexture(
          THREE,
          manqSrc,
          "svg",
          undefined,
          (tex, w, h) => {
            if (disposed) {
              tex.dispose();
              return;
            }
            mm.map = tex;
            mm.opacity = 1;
            mm.needsUpdate = true;
            fig.scale.set((w / h) * H, H, 1);
            fig.position.y = H / 2;
            kick();
          },
          () => { },
        );
        spotLight(mx + 0.7, mz - 0.8, mx, 1.0, mz, 10, 0.36);
      }

      /* ── 3D Architectural Doorway Portal to Other Room (Front-Right Wall) ── */
      let portalDoorHitMesh: THREE.Mesh | null = null;
      {
        const px = ROOM.x - 1.12,
          pz = ROOM.z1 - 0.04;
        const doorGrp = new THREE.Group();
        doorGrp.position.set(px, 0, pz);
        doorGrp.rotation.y = Math.PI;
        scene.add(doorGrp);

        // Dark doorway recess + illuminated brass frame
        const portalTex = paint(512, 768, (g, w, h) => {
          const gr = g.createLinearGradient(0, 0, 0, h);
          gr.addColorStop(0, "#1d2722");
          gr.addColorStop(0.55, "#26342d");
          gr.addColorStop(1, "#161d19");
          g.fillStyle = gr;
          g.fillRect(0, 0, w, h);

          // Warm archway inner glow
          const rad = g.createRadialGradient(w / 2, h * 0.45, 20, w / 2, h * 0.45, w * 0.62);
          rad.addColorStop(0, "rgba(255, 212, 154, 0.25)");
          rad.addColorStop(1, "rgba(0,0,0,0)");
          g.fillStyle = rad;
          g.fillRect(0, 0, w, h);

          g.fillStyle = hex(INK);
          g.textAlign = "center";
          g.textBaseline = "middle";
          g.font = "600 22px Inter, Arial, sans-serif";
          g.globalAlpha = 0.75;
          g.fillText("PASSAGE", w / 2, h * 0.38);

          g.globalAlpha = 1;
          g.font = "italic 900 44px 'Arial Black', sans-serif";
          const label = room === "homme" ? "CHAMBRE" : "CHAMBRE";
          const label2 = room === "homme" ? "FEMME →" : "← HOMME";
          g.fillText(label, w / 2, h * 0.48);
          g.fillStyle = "#ffd49a";
          g.fillText(label2, w / 2, h * 0.56);
        });

        const doorPanel = new THREE.Mesh(
          new THREE.PlaneGeometry(1.12, 2.24),
          new THREE.MeshBasicMaterial({ map: portalTex }),
        );
        doorPanel.position.set(0, 1.15, 0.02);
        doorGrp.add(doorPanel);
        portalDoorHitMesh = doorPanel;

        // Brass frame mouldings
        const postL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.3, 0.06), mats.metal);
        postL.position.set(-0.59, 1.15, 0.03);
        const postR = postL.clone();
        postR.position.set(0.59, 1.15, 0.03);
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.06, 0.06), mats.metal);
        lintel.position.set(0, 2.3, 0.03);
        doorGrp.add(postL, postR, lintel);
        addGlow(1.3, 2.4, px, 1.18, pz - 0.04, Math.PI, 0.16, haloTex);
      }

      /* ── Planar Floor Reflection ── */
      const reflRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
      const mirror = new THREE.PerspectiveCamera();
      const texMatrix = new THREE.Matrix4();
      const reflUniforms = {
        tRefl: { value: reflRT.texture },
        uTex: { value: texMatrix },
        uAmt: { value: 0.38 },
        uPx: { value: new THREE.Vector2(1, 1) },
      };
      mats.floor.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, reflUniforms);
        sh.vertexShader = sh.vertexShader
          .replace("#include <common>", "#include <common>\nuniform mat4 uTex; varying vec4 vRefl;")
          .replace("#include <project_vertex>", "#include <project_vertex>\nvRefl = uTex * modelMatrix * vec4(transformed, 1.0);");
        sh.fragmentShader = sh.fragmentShader
          .replace(
            "#include <common>",
            "#include <common>\nuniform sampler2D tRefl; uniform float uAmt; uniform vec2 uPx; varying vec4 vRefl;",
          )
          .replace(
            "#include <opaque_fragment>",
            `#include <opaque_fragment>
            if (vRefl.w > 0.001 && uAmt > 0.001) {
              vec2 ruv = vRefl.xy / vRefl.w; vec3 rc = vec3(0.0);
              for (int i = 0; i < 9; i++) {
                float a = float(i) * 2.39996;
                float rr = sqrt(float(i) / 9.0) * 5.0;
                rc += texture2D(tRefl, ruv + vec2(cos(a), sin(a)) * rr * uPx).rgb;
              }
              gl_FragColor.rgb += rc / 9.0 * uAmt;
            }`,
          );
      };

      const tmpV = new THREE.Vector3(),
        tmpL = new THREE.Vector3(),
        upV = new THREE.Vector3();
      const renderReflection = () => {
        const pr = renderer.getPixelRatio();
        const w = Math.max(2, Math.round(cv.clientWidth * pr * 0.5));
        const h = Math.max(2, Math.round(cv.clientHeight * pr * 0.5));
        if (reflRT.width !== w || reflRT.height !== h) reflRT.setSize(w, h);
        reflUniforms.uPx.value.set(1 / w, 1 / h);
        camera.updateMatrixWorld();
        mirror.position.copy(camera.position).setY(-camera.position.y);
        camera.getWorldDirection(tmpV);
        tmpL.copy(camera.position).add(tmpV);
        tmpL.y = -tmpL.y;
        upV.set(0, 1, 0).applyQuaternion(camera.quaternion);
        upV.y = -upV.y;
        mirror.up.copy(upV);
        mirror.lookAt(tmpL);
        mirror.fov = camera.fov;
        mirror.aspect = camera.aspect;
        mirror.near = camera.near;
        mirror.far = camera.far;
        mirror.updateProjectionMatrix();
        mirror.updateMatrixWorld();
        texMatrix
          .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
          .multiply(mirror.projectionMatrix)
          .multiply(mirror.matrixWorldInverse);
        floor.visible = false;
        renderer.setRenderTarget(reflRT);
        renderer.render(scene, mirror);
        renderer.setRenderTarget(null);
        floor.visible = true;
      };

      /* ── Product Pieces on All 4 Walls ── */
      interface Piece {
        idx: number;
        item: StoreItem;
        holder: THREE.Group;
        mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
        mat: THREE.MeshBasicMaterial;
        sh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
        hang: boolean;
        wallDef: RailWallDef | null;
        railCoord: number;
        face: number;
        fwd: THREE.Vector3;
        right: THREE.Vector3;
        base: THREE.Vector3;
        w: number;
        h: number;
        s: number;
        z: number;
        op: number;
        off: number;
        sw: number;
        swV: number;
      }

      let pending = listItems.length;
      const markDone = () => {
        if (--pending <= 0) {
          el.classList.add("is-ready");
          kick();
        }
      };

      const pieces: Piece[] = listItems.map((item, idx) => {
        const isRail = item.cat !== "accessoires";
        const [pw, ph] = item.px;
        let h: number;
        let base = new THREE.Vector3();
        let face = 0;
        let fwd = new THREE.Vector3(0, 0, 1);
        let right = new THREE.Vector3(1, 0, 0);
        let wallDef: RailWallDef | null = null;
        let railCoord = 0;

        if (isRail) {
          wallDef = railWalls[item.cat as RailWall];
          const k = wallDef.indices.indexOf(idx);
          railCoord = k * wallDef.gap - ((wallDef.indices.length - 1) * wallDef.gap) / 2;
          face = wallDef.face;
          fwd = wallDef.fwd;
          right = wallDef.right;
          h = item.cat === "pantalons" ? 1.18 : RAIL_TALLEST;
          base
            .copy(wallDef.wallPos)
            .addScaledVector(fwd, 0.34)
            .addScaledVector(right, railCoord);
          base.y = RAIL_Y + 0.04;
        } else {
          const k = accIndices.indexOf(idx);
          h = pegRows >= 4 ? 0.24 : 0.28;
          face = Math.PI / 2;
          fwd = new THREE.Vector3(1, 0, 0);
          right = new THREE.Vector3(0, 0, -1);
          base.set(
            -ROOM.x + 0.16,
            pegTop - Math.floor(k / pegCols) * accRowStep - h / 2 + 0.06,
            ((k % pegCols) - (pegCols - 1) / 2) * accColStep,
          );
        }

        const w = (pw / ph) * h;
        const mat = new THREE.MeshBasicMaterial({
          color: new THREE.Color("#fff7ed"),
          transparent: true,
          alphaTest: 0.03,
          depthWrite: false,
        });
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
        const holder = new THREE.Group();
        holder.position.copy(base);
        holder.rotation.y = face;
        holder.add(mesh);
        scene.add(holder);
        mesh.scale.set(w, h, 1);
        if (isRail) mesh.position.y = -h / 2;

        const sh = makeShade(w * 1.2, h * 1.05, isRail ? 0.16 : 0.12);
        sh.position.set(0.05, isRail ? -h / 2 - 0.03 : -0.02, -0.03);
        if (!isRail) sh.visible = false;
        holder.add(sh);

        const piece: Piece = {
          idx,
          item,
          holder,
          mesh,
          mat,
          sh,
          hang: isRail,
          wallDef,
          railCoord,
          face,
          fwd,
          right,
          base: base.clone(),
          w,
          h,
          s: 1,
          z: 0,
          op: 1,
          off: 0,
          sw: 0,
          swV: 0,
        };

        loadBoutiqueTexture(
          THREE,
          item.image,
          item.cutoutMode,
          item.recolor,
          (tex, rw, rh) => {
            if (disposed) {
              tex.dispose();
              return;
            }
            renderer.initTexture(tex);
            mat.map = tex;
            mat.needsUpdate = true;
            piece.w = (rw / rh) * piece.h;
            if (!piece.hang && piece.w > 0.48) {
              piece.h *= 0.48 / piece.w;
              piece.w = 0.48;
            }
            mesh.scale.set(piece.w, piece.h, 1);
            markDone();
          },
          markDone,
        );

        return piece;
      });

      const lists: Record<WallSection, number[]> = {
        hoodies: railWalls.hoodies.indices,
        vestes: railWalls.vestes.indices,
        pantalons: railWalls.pantalons.indices,
        accessoires: accIndices,
      };

      /* ── Camera & Interaction State ── */
      const st = {
        mode: "store" as "store" | WallSection,
        open: -1,
        yaw: 0,
        yawTo: 0,
        railX: 0,
        railTo: 0,
        pan: 0,
        panTo: 0,
        focus: -1,
        idle: 0,
        touch: false,
        hover: -1,
        ptr: null as null | { clientX: number; clientY: number },
        drag: null as null | {
          x: number;
          y: number;
          moved: number;
          yaw0: number;
          rail0: number;
          pan0: number;
          vel: number;
          lx: number;
          t: number;
        },
      };

      const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
      const centre = V(0, 1.62, 0.25);
      const accStop = { pos: V(-2.0, 1.62, 0), look: V(-ROOM.x, 1.56, 0) };
      const cam = { pos: centre.clone().add(V(0, 0.05, 1.0)), look: V(0, 1.5, -3) };
      const tp = new THREE.Vector3(),
        tl = new THREE.Vector3(),
        v3 = new THREE.Vector3();

      let Wd = 1,
        Hd = 1,
        narrow = false,
        railDist = 2.4;
      const updateSize = () => {
        Wd = el.clientWidth || 1;
        Hd = el.clientHeight || 1;
        narrow = Wd < 760;
        renderer.setSize(Wd, Hd, false);
        camera.aspect = Wd / Hd;
        camera.fov = narrow ? 62 : 50;
        camera.updateProjectionMatrix();
        railDist = (narrow ? 2.1 : 3.05) / (2 * Math.tan((camera.fov / 2) * (Math.PI / 180))) + 0.1;
      };
      updateSize();
      const ro = new ResizeObserver(() => {
        updateSize();
        kick();
      });
      ro.observe(el);

      const ray = new THREE.Raycaster(),
        ndc = new THREE.Vector2();
      const pick = (e: { clientX: number; clientY: number }) => {
        const r = cv.getBoundingClientRect();
        ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(ndc, camera);
        const hit = ray.intersectObjects(pieces.filter((p) => p.op > 0.5).map((p) => p.mesh))[0];
        return hit ? pieces.find((p) => p.mesh === hit.object)!.idx : -1;
      };
      const isPortalHit = (e: { clientX: number; clientY: number }) => {
        if (!portalDoorHitMesh) return false;
        const r = cv.getBoundingClientRect();
        ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(ndc, camera);
        return ray.intersectObject(portalDoorHitMesh).length > 0;
      };

      const currentRailHalf = () => (st.mode !== "store" && st.mode !== "accessoires" ? railWalls[st.mode].half : 1.0);

      const goMode = (nextMode: "store" | WallSection) => {
        if (st.open >= 0) closePanel(true);
        st.mode = nextMode;
        st.hover = -1;
        st.idle = 0;
        st.panTo = 0;
        if (nextMode !== "store" && nextMode !== "accessoires") st.railTo = st.railX = 0;
        el.classList.toggle("is-store", nextMode === "store");
        setMode(nextMode);
        kick();
      };

      const openPiece = (i: number) => {
        const it = listItems[i];
        if (!it) return;
        if (st.open >= 0 && pieces[st.open]) pieces[st.open].mat.color.set("#fff7ed");
        if (st.mode !== it.cat) goMode(it.cat);
        if (pieces[i].hang) st.railTo = pieces[i].railCoord;
        st.open = i;
        el.classList.add("is-open");
        pieces[i].mat.color.set(it.colors[0]?.tint || "#fff7ed");
        setSelectedSize(it.sizes[0] || "M");
        setSelectedColorIdx(0);
        setQty(1);
        setAdded(false);
        setZoomIdx(-1);
        setOpenIndex(i);
        kick();
      };

      const closePanel = (quiet = false) => {
        if (st.open < 0) return;
        if (pieces[st.open]?.hang) st.railTo = pieces[st.open].railCoord;
        pieces[st.open].mat.color.set("#fff7ed");
        st.open = -1;
        el.classList.remove("is-open");
        setOpenIndex(-1);
        if (!quiet) kick();
      };

      const stepPiece = (d: number) => {
        if (st.open < 0) return;
        const list = lists[listItems[st.open].cat];
        const k = list.indexOf(st.open);
        openPiece(list[(k + d + list.length) % list.length]);
      };

      engineRef.current = {
        goMode,
        openPiece,
        closePanel: () => closePanel(false),
        stepPiece,
        setColorTint: (i: number, tintHex: string) => {
          const p = pieces[i];
          if (!p) return;
          p.mat.color.set(tintHex || "#fff7ed");
          kick();
        },
        getScreenOrigin: (i: number) => {
          const p = pieces[i];
          if (!p) return null;
          const r = cv.getBoundingClientRect();
          const c = p.holder.position.clone();
          if (p.hang) c.y -= (p.h * p.s) / 2;
          c.project(camera);
          return {
            x: r.left + ((c.x + 1) / 2) * r.width,
            y: r.top + ((1 - c.y) / 2) * r.height,
            w: (p.w / p.h) * 120,
            h: 120,
          };
        },
      };

      const onDown = (e: PointerEvent) => {
        if (e.target !== cv || (e.pointerType === "mouse" && e.button !== 0)) return;
        st.touch = e.pointerType !== "mouse";
        st.drag = {
          x: e.clientX,
          y: e.clientY,
          moved: 0,
          pan0: st.panTo,
          yaw0: st.yawTo,
          rail0: st.railTo,
          vel: 0,
          lx: e.clientX,
          t: performance.now(),
        };
        st.idle = 0;
        el.classList.add("is-drag");
        kick();
      };

      const onMove = (e: PointerEvent) => {
        const d = st.drag;
        const half = currentRailHalf();
        if (d) {
          const dx = e.clientX - d.x,
            now = performance.now();
          d.moved = Math.max(d.moved, Math.hypot(dx, e.clientY - d.y));
          d.vel = (e.clientX - d.lx) / Math.max(8, now - d.t);
          d.lx = e.clientX;
          d.t = now;
          if (st.mode === "store") st.yawTo = d.yaw0 - (dx / Wd) * 2.8;
          else if (st.mode === "accessoires" && st.open < 0 && narrow)
            st.panTo = clamp(d.pan0 - (dx / Wd) * 2.4, -1.25, 1.25);
          else if (st.mode !== "accessoires" && st.open < 0)
            st.railTo = clamp(d.rail0 - (dx / Wd) * (narrow ? 2.2 : 4.2), -half - 0.1, half + 0.1);
          kick();
          return;
        }
        if (e.pointerType !== "mouse" || st.open >= 0) return;
        const r = cv.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
          if (st.ptr) {
            st.ptr = null;
            st.hover = -1;
            el.classList.remove("is-point");
            kick();
          }
          return;
        }
        st.ptr = { clientX: e.clientX, clientY: e.clientY };
        if (st.mode !== "store" && st.mode !== "accessoires" && !narrow) {
          const u = clamp((e.clientX - r.left - r.width * 0.1) / (r.width * 0.8), 0, 1);
          st.railTo = (u * 2 - 1) * half;
        }
        const h = pick(e);
        const overPortal = h < 0 && st.mode === "store" && isPortalHit(e);
        st.hover = h >= 0 && (st.mode === "store" || listItems[h].cat === st.mode) ? h : -1;
        el.classList.toggle("is-point", st.hover >= 0 || overPortal);
        kick();
      };

      const onUp = (e: PointerEvent) => {
        const d = st.drag;
        st.drag = null;
        el.classList.remove("is-drag");
        if (!d) return;
        if (d.moved < 7) {
          const i = pick(e);
          if (i >= 0 && (st.mode === "store" || listItems[i].cat === st.mode || st.open >= 0)) openPiece(i);
          else if (st.mode === "store" && isPortalHit(e)) switchRoom(targetOtherRoom);
          else if (st.open >= 0) closePanel();
        } else if (
          st.open >= 0 &&
          Math.abs(e.clientX - d.x) > 45 &&
          Math.abs(e.clientX - d.x) > Math.abs(e.clientY - d.y) * 1.3
        ) {
          stepPiece(e.clientX < d.x ? 1 : -1);
        } else if (st.mode !== "store" && st.mode !== "accessoires" && narrow && st.open < 0) {
          const wallDef = railWalls[st.mode];
          const to = st.railTo - d.vel * 0.9;
          const n = Math.round((to + wallDef.half) / wallDef.gap);
          st.railTo = clamp(n * wallDef.gap - wallDef.half, -wallDef.half, wallDef.half);
        }
        kick();
      };

      cv.addEventListener("pointerdown", onDown);
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);

      let visible = true;
      const io = new IntersectionObserver((en) => {
        visible = en[0].isIntersecting;
        if (visible) kick();
      });
      io.observe(el);

      let raf = 0,
        last = 0,
        lazy = false;
      const DRIFT_END = 25;

      const frame = (now: number) => {
        raf = 0;
        if (last && now - last < (lazy ? 32 : 15)) {
          raf = requestAnimationFrame(frame);
          return;
        }
        const dt = Math.min(0.033, last ? (now - last) / 1000 : 0.016);
        last = now;
        let moving = false;
        const o = st.open;
        const calm = still();

        if (st.mode === "store") {
          if (!st.drag && !calm && st.idle < DRIFT_END && st.hover < 0) {
            st.idle += dt;
            if (st.idle > 2.5) st.yawTo += dt * 0.05;
          }
          st.yaw += (st.yawTo - st.yaw) * (calm ? 1 : damp(4, dt));
          tp.copy(centre);
          tl.set(centre.x + Math.sin(st.yaw) * 4, 1.54, centre.z - Math.cos(st.yaw) * 4);
          if (Math.abs(st.yawTo - st.yaw) > 0.0005 || (!calm && !st.drag && st.idle < DRIFT_END)) moving = true;
        } else if (st.mode === "accessoires") {
          tp.copy(accStop.pos);
          tl.copy(accStop.look);
          if (narrow) tp.sub(tl).multiplyScalar(1.45).add(tl);
          st.pan += (st.panTo - st.pan) * (calm ? 1 : damp(st.drag ? 12 : 5, dt));
          if (o < 0 && st.pan) {
            tp.z += st.pan;
            tl.z += st.pan;
          }
          if (Math.abs(st.panTo - st.pan) > 0.001) moving = true;
          if (o >= 0) {
            const p = pieces[o];
            tp.copy(p.holder.position).addScaledVector(p.fwd, narrow ? 1.05 : 0.92);
            tl.copy(p.holder.position);
            if (!narrow) {
              tp.addScaledVector(p.right, 0.28);
              tl.addScaledVector(p.right, 0.28);
            } else {
              tl.y -= 0.18;
            }
          }
        } else {
          // Uniform handling for ALL 3 brass rail walls: hoodies, pantalons, vestes
          const wDef = railWalls[st.mode];
          st.railX += (st.railTo - st.railX) * (calm ? 1 : damp(st.drag ? 12 : 5, dt));
          const coord = o >= 0 ? pieces[o].railCoord + (narrow ? 0 : 0.62) : st.railX;
          const railSpot = wDef.wallPos.clone().addScaledVector(wDef.fwd, 0.34).addScaledVector(wDef.right, coord);
          tp.copy(railSpot).addScaledVector(wDef.fwd, railDist);
          tp.y = narrow ? 1.55 : 1.78;
          tl.copy(railSpot);
          tl.y = narrow ? 1.44 : 1.62;
          if (Math.abs(st.railTo - st.railX) > 0.0005) moving = true;
        }

        const k = calm ? 1 : damp(st.drag ? 10 : 3.2, dt);
        cam.pos.lerp(tp, k);
        cam.look.lerp(tl, k);
        if (cam.pos.distanceTo(tp) + cam.look.distanceTo(tl) > 0.002) moving = true;
        camera.position.copy(cam.pos);
        camera.lookAt(cam.look);

        if (st.ptr && !narrow && o < 0 && !st.drag) {
          const h = pick(st.ptr);
          const nh = h >= 0 && (st.mode === "store" || listItems[h].cat === st.mode) ? h : -1;
          if (nh !== st.hover) {
            st.hover = nh;
            el.classList.toggle("is-point", nh >= 0);
          }
        }

        let focus = -1;
        if (st.mode !== "store" && st.mode !== "accessoires") {
          if (o >= 0) focus = o;
          else if (narrow || st.touch) {
            let best = 1e9;
            for (const i of railWalls[st.mode].indices) {
              const dist = Math.abs(pieces[i].railCoord - st.railX);
              if (dist < best) {
                best = dist;
                focus = i;
              }
            }
          } else focus = st.hover;
        } else if (o >= 0) focus = o;
        else if (st.hover >= 0) focus = st.hover;

        if (focus !== st.focus) {
          if (focus >= 0 && pieces[focus].hang) pieces[focus].swV += 0.9;
          st.focus = focus;
        }

        for (const p of pieces) {
          const isF = p.idx === focus;
          const inCat = st.mode === p.item.cat;
          const near = inCat || o >= 0 || st.mode === "store";
          const sTo = isF && near ? (p.hang ? 1.28 : 1.3) : 1;
          const zTo = isF && near ? (p.hang ? 0.22 : 0.12) : 0;

          let offTo = 0;
          if (
            p.hang &&
            focus >= 0 &&
            pieces[focus].hang &&
            pieces[focus].item.cat === p.item.cat &&
            !isF &&
            p.wallDef
          ) {
            const diff = pieces[focus].railCoord - p.railCoord;
            offTo = (-Math.sign(diff) * (o >= 0 ? 0 : 0.18)) / Math.max(1, Math.abs(diff) / p.wallDef.gap);
          }

          const opTo = o >= 0 && !isF ? 0.12 : 1;
          const kk = calm ? 1 : damp(7, dt);
          p.s += (sTo - p.s) * kk;
          p.z += (zTo - p.z) * kk;
          p.off += (offTo - p.off) * kk;
          p.op += (opTo - p.op) * kk;

          if (p.hang) {
            p.swV += (-p.sw * 38 - p.swV * 3) * dt;
            p.sw += p.swV * dt;
            if (calm) {
              p.sw = 0;
              p.swV = 0;
            }
          }

          p.holder.position
            .copy(p.base)
            .addScaledVector(p.right, p.hang ? p.off : 0)
            .addScaledVector(p.fwd, p.z);
          p.holder.rotation.z = p.hang ? p.sw * 0.08 : 0;
          p.mesh.scale.set(p.w * p.s, p.h * p.s, 1);
          if (p.hang) p.mesh.position.y = (-p.h * p.s) / 2;

          p.sh.scale.set(p.s, p.s, 1);
          p.sh.position.y = p.hang ? (-p.h * p.s) / 2 - 0.03 : -0.02;
          p.sh.position.z = -0.03 - p.z * 0.9;
          p.mat.opacity = p.op;
          p.sh.material.opacity = 0.16 * p.op * (1 - p.z * 0.6);
          p.mesh.renderOrder = isF ? 100 : 10 + p.idx;
          p.sh.renderOrder = 1;

          if (
            Math.abs(sTo - p.s) + Math.abs(zTo - p.z) + Math.abs(offTo - p.off) + Math.abs(opTo - p.op) > 0.002 ||
            Math.abs(p.sw) > 0.001 ||
            Math.abs(p.swV) > 0.01
          ) {
            moving = true;
          }
        }

        const showCap = focus >= 0 && o < 0 && (st.mode !== "store" || !narrow);
        if (showCap) {
          const p = pieces[focus];
          v3.copy(p.holder.position);
          v3.y += p.hang ? -p.h * p.s - 0.06 : -(p.h * p.s) / 2 - 0.05;
          v3.project(camera);
          capEl.style.transform = `translate(${(((v3.x + 1) / 2) * Wd).toFixed(1)}px, ${(((1 - v3.y) / 2) * Hd).toFixed(1)}px)`;
          if (capEl.dataset.i !== String(focus)) {
            capEl.dataset.i = String(focus);
            capEl.textContent = "";
            const b = document.createElement("b");
            b.textContent = p.item.title;
            capEl.append(b, document.createTextNode("  ·  " + money(p.item.price)));
          }
        }
        capEl.classList.toggle("is-on", showCap);

        if (qState.level < 1) renderReflection();
        else reflUniforms.uAmt.value = 0;

        if (moving && dt > 0) {
          qState.n++;
          qState.sum += dt;
          if (qState.n >= 45) {
            if (qState.sum / qState.n > 0.028 && qState.level < 3) {
              qState.level++;
              if (qState.level === 2) {
                renderer.setPixelRatio(1);
                updateSize();
              }
              if (qState.level === 3) {
                renderer.shadowMap.enabled = false;
                scene.traverse((obj) => {
                  const mesh = obj as THREE.Mesh;
                  if (mesh.material && !Array.isArray(mesh.material)) mesh.material.needsUpdate = true;
                });
              }
            }
            qState.n = 0;
            qState.sum = 0;
          }
        }

        if (manq) {
          const a = Math.atan2(camera.position.x - manq.holder.position.x, camera.position.z - manq.holder.position.z);
          let d = a - manq.face;
          d = Math.atan2(Math.sin(d), Math.cos(d));
          manq.holder.rotation.y = manq.face + clamp(d, -0.9, 0.9) + manq.turn;
        }

        renderer.render(scene, camera);
        lazy = st.mode === "store" && st.idle > 2.5 && !st.drag && Math.abs(st.yawTo - st.yaw) < 0.03;
        if ((moving || el.classList.contains("is-drag")) && visible) raf = requestAnimationFrame(frame);
        else last = 0;
      };

      const kick = () => {
        if (!raf) raf = requestAnimationFrame(frame);
      };
      if (initialSectionRef.current !== "store") {
        goMode(initialSectionRef.current);
        initialSectionRef.current = "store";
      }
      if (pending === 0) {
        el.classList.add("is-ready");
      }
      kick();

      cleanupFn = () => {
        el.classList.remove("is-ready");
        cancelAnimationFrame(raf);
        ro.disconnect();
        io.disconnect();
        cv.removeEventListener("pointerdown", onDown);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
        reflRT.dispose();
        pm.dispose();
        renderer.dispose();
      };
    });

    return () => {
      disposed = true;
      cleanupFn?.();
      engineRef.current = null;
    };
  }, [room, switchRoom, catalogReady, catalogVersion]);

  /* ─── Cart & Flying Animation ────────────────────────────────────────────── */
  const flyToCart = (itemIdx: number, srcImg: string) => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const origin = engineRef.current?.getScreenOrigin(itemIdx);
    if (!origin) return;
    const cartEl = document.querySelector<HTMLElement>('a[href="/cart"]');
    const cr = cartEl
      ? cartEl.getBoundingClientRect()
      : { left: window.innerWidth - 76, top: 18, width: 36, height: 36 };
    const tx = cr.left + cr.width / 2;
    const ty = cr.top + cr.height / 2;
    const img = document.createElement("img");
    img.className = "vs3-fly";
    img.src = srcImg;
    img.alt = "";
    img.style.width = `${origin.w}px`;
    img.style.height = `${origin.h}px`;
    document.body.appendChild(img);

    const cx = (origin.x + tx) / 2;
    const cy = Math.min(origin.y, ty) - 120;
    const frames: Keyframe[] = [];
    for (let k = 0; k <= 24; k++) {
      const t = k / 24,
        u = 1 - t;
      const mx = u * u * origin.x + 2 * u * t * cx + t * t * tx;
      const my = u * u * origin.y + 2 * u * t * cy + t * t * ty;
      frames.push({
        transform: `translate(${mx - origin.w / 2}px, ${my - origin.h / 2}px) scale(${1 - 0.85 * t})`,
        opacity: t > 0.85 ? 1 - ((t - 0.85) / 0.15) * 0.8 : 1,
        offset: t,
      });
    }
    img.animate(frames, { duration: 850, easing: "cubic-bezier(.45,0,.25,1)", fill: "forwards" }).finished.then(
      () => img.remove(),
      () => img.remove(),
    );
  };

  const currentItems = itemsByRoom[room];
  const activeItem = openIndex >= 0 ? currentItems[openIndex] : null;
  const activeCatList = activeItem
    ? currentItems.map((x, idx) => ({ x, idx })).filter((o) => o.x.cat === activeItem.cat)
    : [];
  const activePosInCat = activeItem ? activeCatList.findIndex((o) => o.idx === openIndex) : 0;

  const handleAddToCart = async () => {
    if (openIndex < 0 || adding || !activeItem) return;
    setAdding(true);
    try {
      await apiFetch("/cart", {
        method: "POST",
        body: JSON.stringify({ product_id: activeItem.dbId, quantity: qty }),
      });
      window.dispatchEvent(new Event("cart-changed"));
      setAdded(true);
      flyToCart(openIndex, activeItem.image);
      showToast(`${activeItem.title} ajouté au panier`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (/auth|token|login|credential/i.test(msg) || msg === "Request failed") {
        showToast("Connectez-vous pour enregistrer votre panier", true);
      } else {
        showToast(msg || "Impossible d'ajouter au panier (vérifiez le backend)", true);
      }
    } finally {
      setAdding(false);
    }
  };

  return (
    <div ref={rootRef} className={`vs3 ${mode === "store" ? "is-store" : ""} ${openIndex >= 0 ? "is-open" : ""}`}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <canvas className="vs3-canvas" role="img" aria-label={`Boutique 3D ${room === "homme" ? "Homme" : "Femme"} LUXE.AI`} />
      <div className="vs3-vig" aria-hidden="true" />
      <p className="vs3-load" aria-hidden="true">
        Ouverture de la chambre {room === "homme" ? "Homme" : "Femme"}…
      </p>

      <div className="vs3-mast">
        <b>LUXE.AI</b>
        <span>{room === "homme" ? "Chambre Homme · 3D" : "Chambre Femme · 3D"}</span>
      </div>

      {/* Fleche / Arrow button to switch between Chambre Homme & Chambre Femme */}
      <button
        type="button"
        className="vs3-room-arrow"
        onClick={() => switchRoom(room === "homme" ? "femme" : "homme")}
        aria-label={room === "homme" ? "Aller à la chambre Femme" : "Revenir à la chambre Homme"}
      >
        {room === "femme" && (
          <svg className="arrow-left" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M19 12H5M12 19l-7-7 7-7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
        <span>{room === "homme" ? "Chambre Femme" : "Chambre Homme"}</span>
        {room === "homme" && (
          <svg className="arrow-right" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </button>

      <p className="vs3-cap" aria-hidden="true" />
      <p className="vs3-hint" aria-hidden="true">
        Faites glisser pour explorer les 4 murs · ou cliquez sur une section ci-dessous
      </p>

      {/* Bottom Menu Bar */}
      <nav className="vs3-menu" aria-label="Rayons de la boutique">
        <button type="button" className={mode === "store" ? "is-on" : ""} onClick={() => engineRef.current?.goMode("store")}>
          Store
        </button>
        {(["hoodies", "vestes", "pantalons", "accessoires"] as WallSection[]).map((cat) => (
          <button
            key={cat}
            type="button"
            className={mode === cat ? "is-on" : ""}
            onClick={() => engineRef.current?.goMode(cat)}
          >
            {SECTION_LABELS[cat]}
          </button>
        ))}
      </nav>

      {/* Toast */}
      {toast && (
        <div className="vs3-toast" role="status">
          <p>
            <span>{toast.text}</span>
            {toast.needsAuth && (
              <Link href="/auth/login?next=/virtual-store" style={{ fontWeight: 700, textDecoration: "underline" }}>
                Connexion →
              </Link>
            )}
          </p>
        </div>
      )}

      {/* Frosted Glass Product Panel */}
      <aside ref={panelRef} className="vs3-panel" aria-live="polite" inert={openIndex < 0}>
        <span className="vs3-grab" aria-hidden="true" />
        <div className="vs3-top">
          {activeCatList.length > 1 && (
            <div className="vs3-pager">
              <button type="button" aria-label="Précédent" onClick={() => engineRef.current?.stepPiece(-1)}>
                <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2" />
                </svg>
              </button>
              <span>
                {activePosInCat + 1} / {activeCatList.length}
              </span>
              <button type="button" aria-label="Suivant" onClick={() => engineRef.current?.stepPiece(1)}>
                <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2" />
                </svg>
              </button>
            </div>
          )}
          <button type="button" className="vs3-x" aria-label="Fermer" onClick={() => engineRef.current?.closePanel()}>
            <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" strokeWidth="2.2" />
            </svg>
          </button>
        </div>

        {activeItem && (
          <>
            <div className="vs3-pi">
              <p className="vs3-pcat">
                {room === "homme" ? "Homme" : "Femme"} · {SECTION_LABELS[activeItem.cat]}
              </p>
              <h2 className="vs3-pname">{activeItem.title}</h2>
              <p className="vs3-pprice">{money(activeItem.price)}</p>
              <p className="vs3-pcolor">{activeItem.kind}</p>
              <div className="vs3-links-row">
                <Link className="vs3-more" href={`/products/${activeItem.dbId}`}>
                  Voir les détails →
                </Link>
                <Link className="vs3-more" href="/virtual-try-on">
                  ✨ Essayer sur mannequin
                </Link>
              </div>
            </div>

            {activeItem.gallery.length > 0 && (
              <div className="vs3-gal" role="list" aria-label="Photos du produit">
                {activeItem.gallery.map((src, k) => (
                  <button
                    key={src}
                    type="button"
                    className={`vs3-th ${zoomIdx === k ? "is-on" : ""}`}
                    onClick={() => setZoomIdx(k)}
                    aria-label={`Agrandir ${activeItem.title}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt={activeItem.title} />
                  </button>
                ))}
              </div>
            )}

            {activeItem.colors.length > 0 && (
              <div className="vs3-opt">
                <p className="vs3-opt-top">
                  <span>
                    Couleur <b>{activeItem.colors[selectedColorIdx]?.name}</b>
                  </span>
                </p>
                <div className="vs3-sw-row" role="radiogroup" aria-label="Couleur">
                  {activeItem.colors.map((c, idx) => (
                    <button
                      key={c.name}
                      type="button"
                      className={`vs3-sw ${selectedColorIdx === idx ? "is-on" : ""}`}
                      style={{ backgroundColor: c.hex }}
                      title={c.name}
                      aria-label={c.name}
                      aria-checked={selectedColorIdx === idx}
                      role="radio"
                      onClick={() => {
                        setSelectedColorIdx(idx);
                        engineRef.current?.setColorTint(openIndex, c.tint);
                      }}
                    />
                  ))}
                </div>
              </div>
            )}

            {activeItem.sizes.length > 0 && (
              <div className="vs3-opt">
                <p className="vs3-opt-top">Choisir la taille</p>
                <div className="vs3-vals" role="radiogroup" aria-label="Taille">
                  {activeItem.sizes.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      className={selectedSize === sz ? "is-on" : ""}
                      aria-checked={selectedSize === sz}
                      role="radio"
                      onClick={() => setSelectedSize(sz)}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="vs3-qty">
              <span>Quantité</span>
              <div className="vs3-step">
                <button type="button" aria-label="Diminuer" onClick={() => setQty((q) => Math.max(1, q - 1))}>
                  −
                </button>
                <span>{qty}</span>
                <button
                  type="button"
                  aria-label="Augmenter"
                  onClick={() => setQty((q) => Math.min(Math.max(1, activeItem.stock), q + 1))}
                >
                  +
                </button>
              </div>
            </div>

            <button
              type="button"
              className={`vs3-add ${added ? "is-done" : ""} ${adding ? "is-busy" : ""}`}
              onClick={handleAddToCart}
            >
              {adding ? "Ajout en cours…" : added ? "Ajouté au panier ✓" : "Ajouter au panier"}
            </button>

            {added && (
              <Link className="vs3-view" href="/cart">
                Voir le panier →
              </Link>
            )}
          </>
        )}
      </aside>

      {/* Photo Lightbox Zoom */}
      {zoomIdx >= 0 && activeItem && activeItem.gallery[zoomIdx] && (
        <div
          className="vs3-zoom"
          onClick={(e) => {
            if (e.target === e.currentTarget) setZoomIdx(-1);
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={activeItem.gallery[zoomIdx]} alt={activeItem.title} />
          <button type="button" className="vs3-zb vs3-zx" aria-label="Fermer" onClick={() => setZoomIdx(-1)}>
            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" strokeWidth="2.2" />
            </svg>
          </button>
          {activeItem.gallery.length > 1 && (
            <>
              <button
                type="button"
                className="vs3-zb vs3-zp"
                aria-label="Image précédente"
                onClick={() => setZoomIdx((z) => (z - 1 + activeItem.gallery.length) % activeItem.gallery.length)}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2" />
                </svg>
              </button>
              <button
                type="button"
                className="vs3-zb vs3-zn"
                aria-label="Image suivante"
                onClick={() => setZoomIdx((z) => (z + 1) % activeItem.gallery.length)}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2" />
                </svg>
              </button>
            </>
          )}
          <p className="vs3-zc">
            {zoomIdx + 1} / {activeItem.gallery.length}
          </p>
        </div>
      )}

      {/* Non-WebGL2 Fallback Grid */}
      <div className="vs3-flat">
        {currentItems.map((item) => (
          <Link key={item.id} className="vs3-card" href={`/products/${item.dbId}`}>
            <span className="vs3-cpic">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.image} alt={item.title} width={300} height={375} loading="lazy" />
            </span>
            <span className="vs3-cname">{item.title}</span>
            <span className="vs3-cprice">{money(item.price)}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
