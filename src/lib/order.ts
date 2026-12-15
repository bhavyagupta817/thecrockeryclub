export type OrderItem = {
  id: string;
  name: string;
  price: number;
  quantity: number;
};

export type Order = {
  id: string;
  order_code: string | null;
  customer_name: string;
  customer_phone: string;
  pin_code: string | null;
  shipping_address: string | null;
  tracking_url: string | null;
  items: OrderItem[];
  total_amount: number;
  status: string | null;
  created_at: string;
};

export function orderTotal(items: OrderItem[]): number {
  return items.reduce(
    (sum, item) => sum + Number(item.price) * Number(item.quantity),
    0,
  );
}

export function normalizeOrderItems(raw: unknown): OrderItem[] {
  let value: unknown = raw;
  if (typeof raw === "string") {
    try {
      value = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(value)) return [];
  return value.map((entry) => {
    const item = entry as Record<string, unknown>;
    return {
      id: String(item.id ?? ""),
      name: String(item.name ?? "Item"),
      price: Number(item.price ?? 0),
      quantity: Math.max(0, Math.trunc(Number(item.quantity ?? 0))),
    };
  });
}
