export const categoryImages: Record<string, string> = {
  "Sweats et hoodies": "/images/hoodie-blue.webp",
  "Vestes et manteaux": "/images/veste-blazer.jpg",
  "Pantalons et jeans": "/images/jean-bleu-delave.png",
  Accessoires: "/images/watch-category.jpg",
  Parfums: "/images/perfume.jpg",
  "Électronique": "/images/keyboard.jpg",
  Soins: "/images/beauty-serum.jpg",
  Maison: "/images/home-category.jpg",
  Chaussures: "/images/sports-sneakers.jpg",
  Electronics: "/images/watch-category.jpg",
  Fashion: "/images/fashion-category.jpg",
  Home: "/images/home-category.jpg",
  Books: "/images/book-atelier.jpg",
  Sports: "/images/sports-jacket.jpg",
  Beauty: "/images/perfume.jpg",
};

export function categoryImage(name: string): string {
  return categoryImages[name] ?? "/images/coat.jpg";
}

const excludedProductCategories = new Set(["electronique", "electronics", "parfum", "parfums"]);

export function isVisibleProductCategory(name: string): boolean {
  return !excludedProductCategories.has(name.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""));
}
