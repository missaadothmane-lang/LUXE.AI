export const categoryImages: Record<string, string> = {
  Electronics: "/images/electronics.jpg",
  Fashion: "/images/fashion-category.jpg",
  Home: "/images/home-category.jpg",
  Books: "/images/books.jpg",
  Sports: "/images/sports.jpg",
  Beauty: "/images/beauty.jpg",
};

export function categoryImage(name: string): string {
  return categoryImages[name] ?? "/images/coat.jpg";
}
