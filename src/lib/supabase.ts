import { createClient } from "@supabase/supabase-js";
import type { Product } from "../data/products";

// NEXT_PUBLIC_SUPABASE_URL may be pasted with a trailing /rest/v1/;
// supabase-js expects the project base URL, so normalize it.
const supabaseUrl = (
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
)
  .replace(/\/rest\/v1\/?$/, "")
  .replace(/\/+$/, "");

const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = createClient(
  supabaseUrl || "https://placeholder.supabase.co",
  supabaseAnonKey || "placeholder-anon-key",
);

export const PRODUCT_COLUMNS =
  "id,name,category,price,stock,dimensions,image" as const;

type ProductRow = {
  id: string;
  name: string;
  category: string;
  price: number | string;
  stock: number | string;
  dimensions: string | null;
  image: string | null;
};

export function normalizeProduct(row: ProductRow): Product {
  return {
    id: String(row.id),
    name: String(row.name ?? ""),
    category: String(row.category ?? ""),
    price: Number(row.price ?? 0),
    stock: Math.max(0, Math.trunc(Number(row.stock ?? 0))),
    dimensions: String(row.dimensions ?? ""),
    image: String(row.image ?? ""),
  };
}
