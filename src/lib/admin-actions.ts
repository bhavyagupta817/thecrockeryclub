"use server";

import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { categories, sampleProducts, type Product } from "../data/products";
import {
  isSupabaseConfigured,
  normalizeProduct,
  PRODUCT_COLUMNS,
  supabase,
} from "./supabase";
import { normalizeOrderItems, orderTotal, type Order } from "./order";

const ADMIN_COOKIE = "tcc_admin";

export type AdminResult = {
  success: boolean;
  error?: string;
  product?: Product;
};

export type AdminDataResult = {
  authorized: boolean;
  error?: string;
  products: Product[];
  orders: Order[];
};

function hashPassword(password: string): string {
  return createHash("sha256").update(password).digest("hex");
}

function expectedToken(): string | null {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return null;
  return hashPassword(password);
}

function tokensMatch(candidate: string, expected: string): boolean {
  const a = Buffer.from(candidate);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

async function isAdmin(): Promise<boolean> {
  const expected = expectedToken();
  if (!expected) return false;
  const cookieStore = await cookies();
  const value = cookieStore.get(ADMIN_COOKIE)?.value;
  if (!value) return false;
  return tokensMatch(value, expected);
}

function notConfigured(): AdminResult {
  return {
    success: false,
    error: "Supabase is not configured. Check NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
  };
}

function unauthorized(): AdminResult {
  return { success: false, error: "Your admin session has expired. Please log in again." };
}

export async function loginAdmin(
  password: string,
): Promise<{ success: boolean; error?: string }> {
  const expected = expectedToken();
  if (!expected) {
    return {
      success: false,
      error: "Admin password is not configured on the server.",
    };
  }
  if (!tokensMatch(hashPassword(password ?? ""), expected)) {
    return { success: false, error: "Incorrect password." };
  }
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_COOKIE, expected, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
    secure: process.env.NODE_ENV === "production",
  });
  return { success: true };
}

export async function logoutAdmin(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE);
}

export async function checkAdminSession(): Promise<boolean> {
  return isAdmin();
}

export async function fetchAdminData(): Promise<AdminDataResult> {
  if (!(await isAdmin())) {
    return { authorized: false, products: [], orders: [] };
  }
  if (!isSupabaseConfigured) {
    return {
      authorized: true,
      error: "Supabase is not configured. Check the NEXT_PUBLIC_SUPABASE_* environment variables.",
      products: [],
      orders: [],
    };
  }

  const [productsResult, ordersResult] = await Promise.all([
    supabase
      .from("products")
      .select(PRODUCT_COLUMNS)
      .order("created_at", { ascending: true }),
    supabase
      .from("orders")
      .select("id,order_code,customer_name,customer_phone,pin_code,shipping_address,tracking_url,items,total_amount,status,created_at")
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  if (productsResult.error) {
    return {
      authorized: true,
      error: productsResult.error.message,
      products: [],
      orders: [],
    };
  }

  const orders: Order[] = (ordersResult.data ?? []).map((row) => {
    const items = normalizeOrderItems(row.items);
    return {
      id: String(row.id),
      order_code: row.order_code ? String(row.order_code) : null,
      customer_name: String(row.customer_name ?? ""),
      customer_phone: String(row.customer_phone ?? ""),
      pin_code: row.pin_code ? String(row.pin_code) : null,
      shipping_address: row.shipping_address
        ? String(row.shipping_address)
        : null,
      tracking_url: row.tracking_url ? String(row.tracking_url) : null,
      items,
      total_amount: Number(row.total_amount ?? 0) || orderTotal(items),
      status: row.status ? String(row.status) : null,
      created_at: String(row.created_at ?? ""),
    };
  });

  return {
    authorized: true,
    error: ordersResult.error ? ordersResult.error.message : undefined,
    products: (productsResult.data ?? []).map((row) => normalizeProduct(row)),
    orders,
  };
}

export async function seedSampleProducts(): Promise<AdminResult> {
  if (!(await isAdmin())) return unauthorized();
  if (!isSupabaseConfigured) return notConfigured();

  const { data: existing, error: existingError } = await supabase
    .from("products")
    .select("id")
    .limit(1);
  if (existingError) return { success: false, error: existingError.message };
  if (existing && existing.length > 0) {
    return {
      success: false,
      error: "Products already exist, so seeding was skipped.",
    };
  }

  const { error } = await supabase.from("products").insert(sampleProducts);
  if (error) return { success: false, error: error.message };
  return { success: true };
}

export type AddProductInput = {
  name: string;
  category: string;
  price: number;
  stock: number;
  dimensions: string;
  image: string;
};

export async function addProduct(input: AddProductInput): Promise<AdminResult> {
  if (!(await isAdmin())) return unauthorized();
  if (!isSupabaseConfigured) return notConfigured();

  const name = input.name.trim();
  const dimensions = input.dimensions.trim();
  const image = input.image.trim();
  const price = Number(input.price);
  const stock = Math.trunc(Number(input.stock));

  if (!name) return { success: false, error: "Please enter a product name." };
  if (!(categories as readonly string[]).includes(input.category)) {
    return { success: false, error: "Please choose one of the 4 shop categories." };
  }
  if (!Number.isFinite(price) || price <= 0) {
    return { success: false, error: "Please enter a valid price in ₹." };
  }
  if (!Number.isFinite(stock) || stock < 0) {
    return { success: false, error: "Please enter a valid stock count (0 or more)." };
  }
  if (!image) {
    return { success: false, error: "Please upload a product photo first." };
  }

  const { data, error } = await supabase
    .from("products")
    .insert({ name, category: input.category, price, stock, dimensions, image })
    .select(PRODUCT_COLUMNS)
    .single();
  if (error) return { success: false, error: error.message };
  return { success: true, product: normalizeProduct(data) };
}

export async function updateProductPrice(
  productId: string,
  price: number,
): Promise<AdminResult> {
  if (!(await isAdmin())) return unauthorized();
  if (!isSupabaseConfigured) return notConfigured();
  const value = Number(price);
  if (!Number.isFinite(value) || value <= 0) {
    return { success: false, error: "Please enter a valid price in ₹." };
  }
  const { data, error } = await supabase
    .from("products")
    .update({ price: value })
    .eq("id", productId)
    .select(PRODUCT_COLUMNS)
    .single();
  if (error) return { success: false, error: error.message };
  return { success: true, product: normalizeProduct(data) };
}

export async function adjustProductStock(
  productId: string,
  delta: number,
): Promise<AdminResult> {
  if (!(await isAdmin())) return unauthorized();
  if (!isSupabaseConfigured) return notConfigured();
  const step = Math.trunc(Number(delta));
  if (!Number.isFinite(step) || step === 0) {
    return { success: false, error: "Invalid stock change." };
  }

  const { data: current, error: fetchError } = await supabase
    .from("products")
    .select(PRODUCT_COLUMNS)
    .eq("id", productId)
    .single();
  if (fetchError) return { success: false, error: fetchError.message };

  const nextStock = Math.max(
    0,
    Math.trunc(Number(current.stock ?? 0)) + step,
  );
  const { data, error } = await supabase
    .from("products")
    .update({ stock: nextStock })
    .eq("id", productId)
    .select(PRODUCT_COLUMNS)
    .single();
  if (error) return { success: false, error: error.message };
  return { success: true, product: normalizeProduct(data) };
}

export async function deleteProduct(productId: string): Promise<AdminResult> {
  if (!(await isAdmin())) return unauthorized();
  if (!isSupabaseConfigured) return notConfigured();
  const { error } = await supabase
    .from("products")
    .delete()
    .eq("id", productId);
  if (error) return { success: false, error: error.message };
  return { success: true };
}

export async function confirmOrder(orderId: string): Promise<AdminResult> {
  if (!(await isAdmin())) return unauthorized();
  if (!isSupabaseConfigured) return notConfigured();

  const { data: orderRow, error: fetchError } = await supabase
    .from("orders")
    .select("id,items,status")
    .eq("id", orderId)
    .single();
  if (fetchError) return { success: false, error: fetchError.message };
  if (orderRow.status !== "pending") {
    return {
      success: false,
      error: `This order is already ${String(orderRow.status ?? "pending")}.`,
    };
  }

  const items = normalizeOrderItems(orderRow.items);
  if (items.length === 0) {
    return { success: false, error: "This order has no items to deduct." };
  }

  const { data: rows, error: productsError } = await supabase
    .from("products")
    .select(PRODUCT_COLUMNS)
    .in(
      "id",
      items.map((item) => item.id),
    );
  if (productsError) return { success: false, error: productsError.message };

  const byId = new Map(
    (rows ?? []).map((row) => {
      const product = normalizeProduct(row);
      return [product.id, product];
    }),
  );

  const deducted: { id: string; previousStock: number }[] = [];
  for (const item of items) {
    const product = byId.get(item.id);
    if (!product) continue;
    const nextStock = Math.max(0, product.stock - item.quantity);
    const { error: updateError } = await supabase
      .from("products")
      .update({ stock: nextStock })
      .eq("id", product.id);
    if (updateError) {
      for (const done of deducted) {
        await supabase
          .from("products")
          .update({ stock: done.previousStock })
          .eq("id", done.id);
      }
      return { success: false, error: updateError.message };
    }
    deducted.push({ id: product.id, previousStock: product.stock });
  }

  const { error: statusError } = await supabase
    .from("orders")
    .update({ status: "confirmed" })
    .eq("id", orderId)
    .eq("status", "pending");
  if (statusError) {
    for (const done of deducted) {
      await supabase
        .from("products")
        .update({ stock: done.previousStock })
        .eq("id", done.id);
    }
    return { success: false, error: statusError.message };
  }

  return { success: true };
}

export async function cancelOrder(orderId: string): Promise<AdminResult> {
  if (!(await isAdmin())) return unauthorized();
  if (!isSupabaseConfigured) return notConfigured();

  const { error } = await supabase
    .from("orders")
    .update({ status: "cancelled" })
    .eq("id", orderId)
    .eq("status", "pending");
  if (error) return { success: false, error: error.message };
  return { success: true };
}

export async function markOrderShipped(orderId: string): Promise<AdminResult> {
  if (!(await isAdmin())) return unauthorized();
  if (!isSupabaseConfigured) return notConfigured();

  const { data: orderRow, error: fetchError } = await supabase
    .from("orders")
    .select("id,status")
    .eq("id", orderId)
    .single();
  if (fetchError) return { success: false, error: fetchError.message };
  if (orderRow.status !== "confirmed") {
    return {
      success: false,
      error: `Only confirmed orders can be marked shipped (currently ${String(orderRow.status ?? "pending")}).`,
    };
  }

  const { error } = await supabase
    .from("orders")
    .update({ status: "shipped" })
    .eq("id", orderId)
    .eq("status", "confirmed");
  if (error) return { success: false, error: error.message };
  return { success: true };
}

export async function setOrderTrackingUrl(
  orderId: string,
  trackingUrl: string,
): Promise<AdminResult> {
  if (!(await isAdmin())) return unauthorized();
  if (!isSupabaseConfigured) return notConfigured();

  const value = trackingUrl.trim();
  if (value) {
    let parsed: URL;
    try {
      parsed = new URL(value);
    } catch {
      return { success: false, error: "Please enter a valid tracking link." };
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { success: false, error: "Tracking link must start with http:// or https://" };
    }
  }

  const { error } = await supabase
    .from("orders")
    .update({ tracking_url: value || null })
    .eq("id", orderId);
  if (error) return { success: false, error: error.message };
  return { success: true };
}
