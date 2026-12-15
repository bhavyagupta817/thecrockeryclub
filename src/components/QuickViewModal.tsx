"use client";

import { useEffect, useState } from "react";
import { Minus, Plus, Ruler, ShoppingBag, X } from "lucide-react";
import type { Product } from "../data/products";
import { formatINR } from "../lib/format";

type QuickViewModalProps = {
  product: Product;
  cartQuantity: number;
  onClose: () => void;
  onAdd: (product: Product, quantity: number) => void;
  onSetQuantity: (product: Product, quantity: number) => void;
};

export default function QuickViewModal({
  product,
  cartQuantity,
  onClose,
  onAdd,
  onSetQuantity,
}: QuickViewModalProps) {
  const maxQuantity = Math.max(0, product.stock);
  const [quantity, setQuantity] = useState(1);

  const outOfStock = maxQuantity === 0;
  const lowStock = !outOfStock && maxQuantity <= 3;
  const cappedQuantity = Math.min(quantity, Math.max(1, maxQuantity));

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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Quick view ${product.name}`}
    >
      <button
        type="button"
        aria-label="Close quick view"
        onClick={onClose}
        className="animate-fade-in absolute inset-0 cursor-default bg-stone-900/40 backdrop-blur-sm"
      />

      <div className="animate-pop-in relative grid max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-[2rem] bg-white shadow-2xl md:grid-cols-2 md:overflow-hidden">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 z-10 grid size-10 place-items-center rounded-full bg-white text-stone-600 shadow-md transition hover:text-terracotta-600"
        >
          <X className="size-5" aria-hidden="true" />
        </button>

        <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-[#FAF6F0] p-3 md:aspect-auto md:h-full md:min-h-105">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={product.image}
            alt={product.name}
            className={`h-full w-full object-contain ${outOfStock ? "opacity-60 grayscale" : ""}`}
          />
        </div>

        <div className="flex flex-col p-6 sm:p-8">
          <span className="inline-flex w-fit items-center rounded-full bg-terracotta-100 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wide text-terracotta-600">
            {product.category}
          </span>

          <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight text-espresso sm:text-3xl">
            {product.name}
          </h2>

          <p className="mt-2 text-xl font-black text-terracotta-600">
            {formatINR(product.price)}
          </p>

          {(outOfStock || lowStock) && (
            <p
              className={`mt-2 text-sm font-extrabold ${
                outOfStock ? "text-stone-500" : "text-amber-600"
              }`}
              aria-live="polite"
            >
              {outOfStock ? "Sold Out" : `Only ${product.stock} left!`}
            </p>
          )}

          <div className="mt-5 rounded-2xl bg-terracotta-50 p-3.5">
            <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-terracotta-500">
              <Ruler className="size-3.5" aria-hidden="true" />
              Dimensions
            </p>
            <p className="mt-1.5 text-sm font-bold text-stone-700">
              {product.dimensions || "—"}
            </p>
          </div>

          {cartQuantity > 0 ? (
            <div
              role="group"
              aria-label={`Quantity of ${product.name} in cart`}
              className="mt-6 flex w-full items-center justify-between rounded-full border border-terracotta-300 bg-terracotta-50 px-2 py-2"
            >
              <button
                type="button"
                onClick={() => onSetQuantity(product, cartQuantity - 1)}
                aria-label={`Decrease quantity of ${product.name}`}
                className="grid size-11 place-items-center rounded-full bg-white text-terracotta-600 shadow-sm transition hover:text-terracotta-700"
              >
                <Minus className="size-4" aria-hidden="true" />
              </button>
              <span className="text-base font-black text-espresso">
                {cartQuantity} in cart
              </span>
              <button
                type="button"
                onClick={() => onSetQuantity(product, cartQuantity + 1)}
                aria-label={`Increase quantity of ${product.name}`}
                disabled={cartQuantity >= maxQuantity}
                className="grid size-11 place-items-center rounded-full bg-white text-terracotta-600 shadow-sm transition hover:text-terracotta-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="size-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
          <div className="mt-6 flex items-center gap-3">
            <div className="flex items-center rounded-full border border-terracotta-200">
              <button
                type="button"
                onClick={() =>
                  setQuantity((value) => Math.max(1, value - 1))
                }
                aria-label="Decrease quantity"
                className="grid size-11 place-items-center rounded-full text-stone-600 transition hover:text-terracotta-600 disabled:opacity-40"
                disabled={outOfStock || cappedQuantity <= 1}
              >
                <Minus className="size-4" aria-hidden="true" />
              </button>
              <span className="w-8 text-center text-sm font-black text-stone-800">
                {cappedQuantity}
              </span>
              <button
                type="button"
                onClick={() =>
                  setQuantity((value) =>
                    Math.min(maxQuantity, value + 1),
                  )
                }
                aria-label="Increase quantity"
                className="grid size-11 place-items-center rounded-full text-stone-600 transition hover:text-terracotta-600 disabled:opacity-40"
                disabled={outOfStock || cappedQuantity >= maxQuantity}
              >
                <Plus className="size-4" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={() => {
                onAdd(product, cappedQuantity);
                onClose();
              }}
              className="flex flex-1 items-center justify-center gap-2 rounded-full bg-terracotta-500 px-5 py-3.5 text-sm font-extrabold text-white shadow-md shadow-terracotta-200 transition hover:bg-terracotta-600 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:shadow-none"
            >
              <ShoppingBag className="size-4" aria-hidden="true" />
              {outOfStock
                ? "Sold Out"
                : `Add to Cart · ${formatINR(product.price * cappedQuantity)}`}
            </button>
          </div>
          )}

          <p className="mt-4 text-center text-xs font-semibold text-stone-400">
            Prices in ₹ (INR)
          </p>
        </div>
      </div>
    </div>
  );
}
