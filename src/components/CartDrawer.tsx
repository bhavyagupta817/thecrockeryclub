"use client";

import { useEffect, useState } from "react";
import {
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import type { CartItem } from "../lib/cart";
import { formatINR } from "../lib/format";
import { placeOrder } from "../lib/order-actions";

const WHATSAPP_NUMBER = "919211889732";

type CartDrawerProps = {
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (productId: string, quantity: number) => void;
  onRemove: (productId: string) => void;
  onOrderPlaced: () => void | Promise<void>;
};

export default function CartDrawer({
  items,
  onClose,
  onUpdateQty,
  onRemove,
  onOrderPlaced,
}: CartDrawerProps) {
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [pinCode, setPinCode] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const total = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0,
  );
  const count = items.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const handlePlaceOrder = async () => {
    const name = customerName.trim();
    const trimmedPhone = phone.trim();
    const trimmedPin = pinCode.trim();

    if (!name) {
      setFieldError("Please enter your name.");
      return;
    }
    if (trimmedPhone.replace(/\D/g, "").length < 7) {
      setFieldError("Please enter a valid phone number.");
      return;
    }
    if (!/^[1-9]\d{5}$/.test(trimmedPin)) {
      setFieldError("Please enter a valid 6-digit delivery pin code.");
      return;
    }
    if (items.length === 0) return;

    // Open the tab synchronously so popup blockers allow it, then point
    // it at WhatsApp once the order is saved as pending.
    const popup = window.open("", "_blank");

    setFieldError(null);
    setSubmitting(true);
    try {
      const result = await placeOrder({
        customerName: name,
        phone: trimmedPhone,
        pinCode: trimmedPin,
        items: items.map((item) => ({
          id: item.product.id,
          quantity: item.quantity,
        })),
      });

      if (!result.success) {
        popup?.close();
        setFieldError(
          result.error ?? "Could not place your order. Please try again.",
        );
        return;
      }

      const whatsappText = [
        "Hi TheCrockeryClub! I'd like to order:",
        `Name: ${name}`,
        `Phone: ${trimmedPhone}`,
        `Pin Code: ${trimmedPin}`,
        "",
        ...items.map(
          (item) =>
            `• ${item.product.name} × ${item.quantity} — ${formatINR(item.product.price * item.quantity)}`,
        ),
        "",
        `Total Amount: ${formatINR(result.total ?? total)}`,
        "+ Shipping charges to be confirmed",
      ].join("\n");
      const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(whatsappText)}`;

      if (popup) {
        popup.location.assign(whatsappUrl);
      } else {
        window.location.assign(whatsappUrl);
      }

      await onOrderPlaced();
    } catch {
      popup?.close();
      setFieldError("Could not place your order. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
    >
      <button
        type="button"
        aria-label="Close cart"
        onClick={onClose}
        className="animate-fade-in absolute inset-0 cursor-default bg-stone-900/40 backdrop-blur-sm"
      />

      <aside className="animate-slide-in-right absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-terracotta-100 px-5 py-4">
          <h2 className="flex items-center gap-2 text-lg font-black text-stone-800">
            <ShoppingBag className="size-5 text-terracotta-500" aria-hidden="true" />
            Your Cart
            {count > 0 && (
              <span className="rounded-full bg-terracotta-100 px-2.5 py-0.5 text-xs font-extrabold text-terracotta-600">
                {count}
              </span>
            )}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="grid size-10 place-items-center rounded-full text-stone-500 transition hover:bg-terracotta-50 hover:text-terracotta-600"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
            <span className="grid size-20 place-items-center rounded-full bg-terracotta-100 text-terracotta-500">
              <ShoppingBag className="size-9" aria-hidden="true" />
            </span>
            <h3 className="text-lg font-black text-stone-800">
              Your cart is feeling light
            </h3>
            <p className="max-w-60 text-sm font-medium text-stone-500">
              Add something cute to get started.
            </p>
            <a
              href="#products"
              onClick={onClose}
              className="mt-2 inline-flex rounded-full bg-terracotta-500 px-6 py-3 text-sm font-extrabold text-white shadow-md shadow-terracotta-200 transition hover:bg-terracotta-600"
            >
              Continue Shopping
            </a>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-terracotta-50 overflow-y-auto px-5">
              {items.map(({ product, quantity }) => {
                const atMax = quantity >= product.stock;
                return (
                  <li key={product.id} className="flex gap-3 py-4">
                    <div className="relative size-20 shrink-0 overflow-hidden rounded-2xl bg-[#FAF6F0] p-1.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={product.image}
                        alt={product.name}
                        className="h-full w-full object-contain"
                      />
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-extrabold text-stone-800">
                            {product.name}
                          </h3>
                          <p className="text-xs font-semibold text-stone-400">
                            {product.category} · {formatINR(product.price)}
                          </p>
                          {atMax && (
                            <p className="text-[11px] font-bold text-amber-600">
                              Max available added
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemove(product.id)}
                          aria-label={`Remove ${product.name} from cart`}
                          className="grid size-8 shrink-0 place-items-center rounded-full text-stone-400 transition hover:bg-red-50 hover:text-red-500"
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="mt-auto flex items-center justify-between pt-2">
                        <div className="flex items-center rounded-full border border-terracotta-200">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQty(product.id, quantity - 1)
                            }
                            aria-label={`Decrease quantity of ${product.name}`}
                            className="grid size-9 place-items-center rounded-full text-stone-600 transition hover:text-terracotta-600"
                          >
                            <Minus className="size-4" aria-hidden="true" />
                          </button>
                          <span className="w-7 text-center text-sm font-black text-stone-800">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQty(product.id, quantity + 1)
                            }
                            aria-label={`Increase quantity of ${product.name}`}
                            disabled={atMax}
                            className="grid size-9 place-items-center rounded-full text-stone-600 transition hover:text-terracotta-600 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Plus className="size-4" aria-hidden="true" />
                          </button>
                        </div>

                        <span className="text-sm font-black text-stone-900">
                          {formatINR(product.price * quantity)}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="border-t border-terracotta-100 px-5 py-5">
              <div className="space-y-2.5">
                <div>
                  <label
                    htmlFor="cart-customer-name"
                    className="text-xs font-extrabold uppercase tracking-wide text-stone-500"
                  >
                    Your name
                  </label>
                  <input
                    id="cart-customer-name"
                    type="text"
                    value={customerName}
                    onChange={(event) => setCustomerName(event.target.value)}
                    placeholder="e.g. Aarav"
                    autoComplete="name"
                    className="mt-1 w-full rounded-2xl border border-terracotta-100 bg-[#FAF6F0] px-4 py-3 text-sm font-semibold text-stone-800 outline-none transition placeholder:text-stone-400 focus:border-terracotta-300 focus:ring-4 focus:ring-terracotta-100"
                  />
                </div>
                <div>
                  <label
                    htmlFor="cart-customer-phone"
                    className="text-xs font-extrabold uppercase tracking-wide text-stone-500"
                  >
                    Phone number
                  </label>
                  <input
                    id="cart-customer-phone"
                    type="tel"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="e.g. 98765 43210"
                    autoComplete="tel"
                    className="mt-1 w-full rounded-2xl border border-terracotta-100 bg-[#FAF6F0] px-4 py-3 text-sm font-semibold text-stone-800 outline-none transition placeholder:text-stone-400 focus:border-terracotta-300 focus:ring-4 focus:ring-terracotta-100"
                  />
                </div>
                <div>
                  <label
                    htmlFor="cart-delivery-pin"
                    className="text-xs font-extrabold uppercase tracking-wide text-stone-500"
                  >
                    Delivery Pin Code
                  </label>
                  <input
                    id="cart-delivery-pin"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={pinCode}
                    onChange={(event) =>
                      setPinCode(
                        event.target.value.replace(/\D/g, "").slice(0, 6),
                      )
                    }
                    placeholder="e.g. 110001"
                    autoComplete="postal-code"
                    required
                    className="mt-1 w-full rounded-2xl border border-terracotta-100 bg-[#FAF6F0] px-4 py-3 text-sm font-semibold text-stone-800 outline-none transition placeholder:text-stone-400 focus:border-terracotta-300 focus:ring-4 focus:ring-terracotta-100"
                  />
                </div>
              </div>

              {fieldError && (
                <p
                  role="alert"
                  className="mt-3 rounded-2xl bg-red-50 px-4 py-3 text-xs font-bold text-red-600"
                >
                  {fieldError}
                </p>
              )}

              <div className="mt-4 flex items-center justify-between text-sm font-bold text-espresso/70">
                <span>Items Subtotal</span>
                <span className="text-base font-black text-espresso">
                  {formatINR(total)}
                </span>
              </div>
              <p className="mt-1.5 text-xs font-semibold italic text-espresso/60">
                Shipping Charges: Calculated on WhatsApp based on pin code
                &amp; weight
              </p>

              <button
                type="button"
                onClick={handlePlaceOrder}
                disabled={submitting}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 py-3.5 text-sm font-extrabold text-white shadow-md shadow-emerald-200 transition hover:bg-[#1eb856] disabled:cursor-wait disabled:opacity-70"
              >
                <MessageCircle className="size-5" aria-hidden="true" />
                {submitting ? "Placing your order…" : "Order via WhatsApp"}
              </button>

              <p className="mt-3 text-center text-xs font-semibold text-stone-400">
                Confirm availability &amp; pay easily via UPI on WhatsApp
                after placing your order.
              </p>

              <p className="mt-2 text-center text-xs font-bold">
                <Link
                  href="/refund-policy"
                  className="text-terracotta-600 underline-offset-2 hover:underline"
                >
                  Return &amp; Refund Policy
                </Link>
              </p>

              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="mt-2 w-full rounded-full py-2 text-sm font-extrabold text-terracotta-600 transition hover:bg-terracotta-50 disabled:opacity-60"
              >
                Continue Shopping
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
