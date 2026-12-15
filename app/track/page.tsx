"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Package, Search, Truck } from "lucide-react";
import { formatINR } from "../../src/lib/format";
import {
  normalizeOrderItems,
  orderTotal,
  type Order,
} from "../../src/lib/order";
import { supabase } from "../../src/lib/supabase";

const STATUS_LABELS: Record<string, string> = {
  pending: "Pending Payment/Confirmation",
  confirmed: "Confirmed & Packing",
  shipped: "Shipped",
  cancelled: "Cancelled",
};

const STATUS_CLASSES: Record<string, string> = {
  pending: "bg-amber-100 text-amber-700",
  confirmed: "bg-emerald-100 text-emerald-700",
  shipped: "bg-sky-100 text-sky-700",
  cancelled: "bg-stone-200 text-stone-500",
};

const ORDER_SELECT =
  "id,order_code,customer_name,customer_phone,pin_code,shipping_address,tracking_url,items,total_amount,status,created_at";

function toOrder(row: Record<string, unknown>): Order {
  const items = normalizeOrderItems(row.items);
  return {
    id: String(row.id ?? ""),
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
}

export default function TrackOrderPage() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = query.trim();
    setError(null);
    setResults(null);

    if (!value) {
      setError("Please enter your Order Code or phone number.");
      return;
    }

    const isOrderCode = /^TCC-\d{4}$/i.test(value);
    const digits = value.replace(/\D/g, "");
    if (!isOrderCode && digits.length < 7) {
      setError("Please enter a valid Order Code (e.g. TCC-1234) or phone number.");
      return;
    }

    setLoading(true);
    try {
      let rows: Order[] = [];
      if (isOrderCode) {
        const { data, error: queryError } = await supabase
          .from("orders")
          .select(ORDER_SELECT)
          .eq("order_code", value.toUpperCase())
          .order("created_at", { ascending: false });
        if (queryError) throw new Error(queryError.message);
        rows = (data ?? []).map((row) =>
          toOrder(row as Record<string, unknown>),
        );
      } else {
        let result = await supabase
          .from("orders")
          .select(ORDER_SELECT)
          .eq("customer_phone", value)
          .order("created_at", { ascending: false });
        if (result.error) throw new Error(result.error.message);
        if ((!result.data || result.data.length === 0) && digits !== value) {
          result = await supabase
            .from("orders")
            .select(ORDER_SELECT)
            .eq("customer_phone", digits)
            .order("created_at", { ascending: false });
          if (result.error) throw new Error(result.error.message);
        }
        rows = (result.data ?? []).map((row) =>
          toOrder(row as Record<string, unknown>),
        );
      }
      setResults(rows);
    } catch {
      setError("Couldn't look up your order right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-extrabold text-terracotta-600 transition hover:text-terracotta-700"
      >
        ← Back to Store
      </Link>

      <section className="mt-6 rounded-[2rem] border border-espresso/5 bg-white p-6 shadow-sm shadow-espresso/5 sm:p-10">
        <span className="grid size-14 place-items-center rounded-full bg-terracotta-100 text-terracotta-600">
          <Package className="size-7" aria-hidden="true" />
        </span>
        <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-espresso sm:text-4xl">
          Track Your Order
        </h1>
        <p className="mt-2 max-w-lg text-[15px] leading-relaxed text-espresso/70">
          Enter the Order Code from your confirmation (it looks like{" "}
          <span className="font-mono font-bold text-espresso">TCC-1234</span>),
          or the phone number you used when ordering.
        </p>

        <form onSubmit={handleSearch} className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-stone-400"
              aria-hidden="true"
            />
            <input
              id="track-query"
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Order Code (TCC-1234) or phone number"
              aria-label="Order Code or phone number"
              className="w-full rounded-full border border-terracotta-100 bg-[#FAF6F0] py-3 pl-11 pr-4 text-sm font-semibold text-espresso outline-none transition placeholder:text-stone-400 focus:border-terracotta-300 focus:ring-4 focus:ring-terracotta-100"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-terracotta-500 px-6 py-3 text-sm font-extrabold text-white shadow-md shadow-terracotta-200 transition hover:bg-terracotta-600 disabled:opacity-70"
          >
            <Search className="size-4" aria-hidden="true" />
            {loading ? "Searching…" : "Track Order"}
          </button>
        </form>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-xs font-bold text-red-600"
          >
            {error}
          </p>
        )}

        {results !== null && results.length === 0 && !error && (
          <div className="mt-6 rounded-3xl border border-dashed border-terracotta-200 bg-[#FAF6F0] px-5 py-8 text-center">
            <h2 className="font-display text-lg font-semibold text-espresso">
              No orders found
            </h2>
            <p className="mx-auto mt-1 max-w-sm text-sm font-medium text-espresso/60">
              Please double-check your Order Code from the confirmation screen,
              or try the phone number used at checkout.
            </p>
          </div>
        )}

        {results !== null && results.length > 0 && (
          <ul className="mt-6 space-y-4">
            {results.map((order) => {
              const statusKey = order.status ?? "pending";
              return (
                <li
                  key={order.id}
                  className="rounded-[1.5rem] border border-terracotta-50 bg-[#FAF6F0] p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      {order.order_code ? (
                        <p className="font-mono text-base font-black tracking-widest text-terracotta-600">
                          {order.order_code}
                        </p>
                      ) : (
                        <p className="text-sm font-black text-espresso">
                          Your order
                        </p>
                      )}
                      <p className="mt-0.5 text-xs font-semibold text-espresso/50">
                        {order.customer_name || "Customer"} ·{" "}
                        {order.customer_phone}
                        {order.pin_code ? ` · PIN ${order.pin_code}` : ""}
                        {order.created_at
                          ? ` · ${new Date(order.created_at).toLocaleString("en-IN")}`
                          : ""}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1.5 text-[11px] font-extrabold ${
                        STATUS_CLASSES[statusKey] ??
                        "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {STATUS_LABELS[statusKey] ?? statusKey}
                    </span>
                  </div>

                  {order.shipping_address && (
                    <p className="mt-3 text-xs font-medium leading-relaxed text-espresso/60">
                      <span className="font-bold text-espresso">
                        Delivery address:
                      </span>{" "}
                      {order.shipping_address}
                    </p>
                  )}

                  <ul className="mt-3 space-y-1.5 border-t border-espresso/5 pt-3">
                    {order.items.map((item, itemIndex) => (
                      <li
                        key={`${item.id}-${itemIndex}`}
                        className="flex items-center justify-between text-sm font-semibold text-espresso/80"
                      >
                        <span>
                          {item.name} × {item.quantity}
                        </span>
                        <span>{formatINR(item.price * item.quantity)}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-espresso/5 pt-3">
                    <span className="text-sm font-bold text-espresso/60">
                      Total{" "}
                      <span className="text-[11px] font-semibold text-espresso/45">
                        (shipping confirmed on WhatsApp)
                      </span>
                    </span>
                    <span className="text-lg font-black text-espresso">
                      {formatINR(order.total_amount)}
                    </span>
                  </div>

                  {order.tracking_url && (
                    <a
                      href={order.tracking_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex items-center gap-2 rounded-full bg-espresso px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-espresso/90"
                    >
                      <Truck className="size-4" aria-hidden="true" />
                      Track your courier
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
