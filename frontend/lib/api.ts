import { getCookie } from "./auth";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8001";
const REQUEST_TIMEOUT_MS = 30000;

type ApiMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type StoreGender = "homme" | "femme" | "mixte";
export type StoreSection = "hoodies" | "vestes" | "pantalons" | "accessoires";

export type Product = {
  id: number;
  name: string;
  description: string;
  category: string;
  price: number;
  image: string;
  rating: number;
  stock: number;
  featured: boolean;
  store_gender?: StoreGender | null;
  store_section?: StoreSection | null;
};

export type ProductInput = Omit<Product, "id">;

export type ReviewStatus = "PENDING" | "APPROVED" | "REJECTED";

export type Review = {
  id: number;
  product_id: number;
  user_id: number;
  rating: number;
  comment: string;
  status: ReviewStatus;
  created_at?: string;
  user?: Pick<User, "id" | "name" | "email"> | null;
  product?: Pick<Product, "id" | "name"> | null;
};

export type ContactMessage = {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  created_at: string;
};

export type User = {
  id: number;
  name: string;
  email: string;
  role: string;
  status?: string;
  address?: string | null;
  city?: string | null;
  created_at?: string;
};

export type UserInput = {
  name: string;
  email: string;
  password?: string;
  role: string;
};

export type CartItem = {
  id: number;
  product: Product;
  quantity: number;
};

export type Order = {
  id: number;
  user_id?: number;
  customer_name?: string;
  email?: string;
  address?: string;
  city?: string;
  total?: number;
  total_price?: number;
  shipping_fee?: number;
  status: string;
  created_at?: string;
  items?: OrderItem[];
  user?: User | null;
};

export type OrderItem = {
  id: number;
  product_id: number;
  quantity: number;
  price: number;
  product?: Product | null;
};

export type Category = {
  id: number;
  name: string;
  description?: string | null;
  image?: string | null;
  created_at: string;
  product_count?: number;
};

export type CategoryInput = {
  name: string;
  description?: string | null;
  image?: string | null;
};

export type NotificationType = "ORDER" | "STOCK" | "CONTACT" | "REVIEW" | "USER";

export type Notification = {
  id: number;
  title: string;
  message: string;
  type: NotificationType;
  read: boolean;
  created_at: string;
};

export type GlobalSearchProduct = {
  id: number;
  name: string;
  price: number;
  image: string;
  category: string;
  stock: number;
};

export type GlobalSearchUser = {
  id: number;
  name: string;
  email: string;
  role: string;
};

export type GlobalSearchOrder = {
  id: number;
  customer_name?: string | null;
  email?: string | null;
  total?: number | null;
  status: string;
};

export type GlobalSearchResult = {
  products: GlobalSearchProduct[];
  users: GlobalSearchUser[];
  orders: GlobalSearchOrder[];
};

export type StyleQuizAnswers = {
  aesthetic: string;
  interest?: string;
  primary_piece?: string;
  budget: string;
  occasion: string;
  priority?: string;
  gender?: string;
  outfit_categories?: string;
};

export type StyleProfile = {
  style_name: string;
  summary: string;
  keywords: string[];
  categories: string[];
  min_price: number;
  max_price: number;
  styles?: string[];
  gender?: string | null;
  answers?: Record<string, string>;
  ai_powered: boolean;
};

export type StyleQuizResponse = {
  profile: StyleProfile;
};

export type StyleQuizOption = {
  value: string;
  label: string;
  hint: string;
};

export type StyleQuizStep = {
  id: keyof StyleQuizAnswers;
  title: string;
  options: StyleQuizOption[];
};

export type StyleQuizConfigResponse = {
  steps: StyleQuizStep[];
};

export type ChatbotRequest = {
  message: string;
  profile?: StyleProfile | null;
};

export type ChatbotResponse = {
  reply: string;
  ai_powered: boolean;
  provider: string;
  products?: Product[];
};

export type ShippingSettings = {
  shipping_fee: number;
};

async function request<T>(method: ApiMethod, path: string, data?: unknown, options: RequestInit = {}): Promise<T> {
  return apiFetch<T>(path, {
    ...options,
    method,
    body: data === undefined ? options.body : JSON.stringify(data),
  });
}

export const api = {
  get: <T>(path: string, options?: RequestInit) => request<T>("GET", path, undefined, options),
  post: <T>(path: string, data?: unknown, options?: RequestInit) => request<T>("POST", path, data, options),
  put: <T>(path: string, data?: unknown, options?: RequestInit) => request<T>("PUT", path, data, options),
  patch: <T>(path: string, data?: unknown, options?: RequestInit) => request<T>("PATCH", path, data, options),
  delete: <T>(path: string, options?: RequestInit) => request<T>("DELETE", path, undefined, options),
};

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = typeof window !== "undefined" ? getCookie("token") : null;
  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
      credentials: options.credentials ?? "include",
      signal: options.signal ?? controller.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error("Request timed out. Check that the backend API is running.");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Request failed" }));
    throw new Error(formatApiError(error.detail));
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

function formatApiError(detail: unknown): string {
  if (typeof detail === "string") {
    return detail;
  }
  if (Array.isArray(detail)) {
    return detail
      .map((item) => {
        if (typeof item === "string") return item;
        if (item && typeof item === "object" && "msg" in item) return String(item.msg);
        return "Validation error";
      })
      .join(", ");
  }
  return "Request failed";
}

export function money(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}
