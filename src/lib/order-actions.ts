"use server";

import { randomInt } from "node:crypto";
import { isSupabaseConfigured, normalizeProduct, PRODUCT_COLUMNS, supabase } from "./supabase";
import { orderTotal, type OrderItem } from "./order";

export type PlaceOrderInput = {
  customerName: string;
  phone: string;
  pinCode: string;
  shippingAddress: string;
  orderCode: string;
  recipientName?: string;
  recipientPhone?: string;
  giftNote?: string;
  items: { id: string; quantity: number }[];
};

export type PlaceOrderResult = {
  success: boolean;
  error?: string;
  total?: number;
  orderCode?: string;
};

function generateOrderCode(): string {
  return `TCC-${randomInt(1000, 10000)}`;
}

function normalizeOrderCode(value: string): string {
  const code = value.trim().toUpperCase();
  return /^TCC-\d{4}$/.test(code) ? code : generateOrderCode();
}

export async function placeOrder(
  input: PlaceOrderInput,
): Promise<PlaceOrderResult> {
  if (!isSupabaseConfigured) {
    return {
      success: false,
      error: "Online ordering is not configured yet. Please try again later.",
    };
  }

  const customerName = input.customerName.trim();
  const phone = input.phone.trim();
  const phoneDigits = phone.replace(/\D/g, "");

  if (!customerName) {
    return { success: false, error: "Please enter your name." };
  }
  if (phoneDigits.length < 7) {
    return { success: false, error: "Please enter a valid phone number." };
  }
  const pinCode = (input.pinCode ?? "").trim();
  if (!/^[1-9]\d{5}$/.test(pinCode)) {
    return {
      success: false,
      error: "Please enter a valid 6-digit delivery pin code.",
    };
  }
  const shippingAddress = (input.shippingAddress ?? "").trim();
  if (shippingAddress.length < 10) {
    return {
      success: false,
      error: "Please enter the full delivery address.",
    };
  }
  const recipientName = (input.recipientName ?? "").trim();
  const recipientPhone = (input.recipientPhone ?? "").trim();
  const giftNote = (input.giftNote ?? "").trim();
  if (recipientName && recipientPhone.replace(/\D/g, "").length < 7) {
    return {
      success: false,
      error: "Please enter the recipient's phone number.",
    };
  }
  const finalShippingAddress = recipientName
    ? `Deliver to: ${recipientName} · Phone: ${recipientPhone} · ${shippingAddress}${
        giftNote ? ` · Gift note: ${giftNote}` : ""
      }`
    : shippingAddress;
  let orderCode = normalizeOrderCode(input.orderCode ?? "");
  if (!input.items || input.items.length === 0) {
    return { success: false, error: "Your cart is empty." };
  }

  const requested = input.items.map((item) => ({
    id: String(item.id),
    quantity: Math.trunc(Number(item.quantity)),
  }));
  if (requested.some((item) => !item.id || !Number.isFinite(item.quantity) || item.quantity < 1)) {
    return { success: false, error: "Invalid quantity in your cart." };
  }

  const { data: rows, error: fetchError } = await supabase
    .from("products")
    .select(PRODUCT_COLUMNS)
    .in(
      "id",
      requested.map((item) => item.id),
    );
  if (fetchError) return { success: false, error: fetchError.message };

  const byId = new Map((rows ?? []).map((row) => {
    const product = normalizeProduct(row);
    return [product.id, product];
  }));

  const orderItems: OrderItem[] = [];
  for (const item of requested) {
    const product = byId.get(item.id);
    if (!product) {
      return { success: false, error: "One of the items in your cart is no longer available." };
    }
    if (product.stock <= 0) {
      return { success: false, error: `${product.name} just sold out.` };
    }
    if (item.quantity > product.stock) {
      return {
        success: false,
        error: `Only ${product.stock} left of ${product.name}. Please reduce the quantity.`,
      };
    }
    orderItems.push({
      id: product.id,
      name: product.name,
      price: product.price,
      quantity: item.quantity,
    });
  }

  const total = orderTotal(orderItems);

  // Save the order as pending only. Stock is deducted later, when the
  // owner clicks "Confirm & Deduct Stock" in /admin.
  let insertError: { message: string } | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const result = await supabase.from("orders").insert({
      order_code: orderCode,
      customer_name: customerName,
      customer_phone: phone,
      pin_code: pinCode,
      shipping_address: finalShippingAddress,
      items: orderItems,
      total_amount: total,
      status: "pending",
    });
    insertError = result.error;
    if (!insertError) break;
    if (!/order_code|duplicate|unique/i.test(insertError.message)) break;
    orderCode = generateOrderCode();
  }

  if (insertError) {
    return { success: false, error: insertError.message };
  }

  return { success: true, total, orderCode };
}
