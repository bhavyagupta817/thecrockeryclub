"use client";

import { useState } from "react";
import { Check, ShoppingBag } from "lucide-react";
import type { Product } from "../data/products";
import { formatINR } from "../lib/format";

type ProductCardProps = {
  product: Product;
  onAdd: (product: Product) => void;
  onQuickView: (product: Product) => void;
};

export default function ProductCard({
  product,
  onAdd,
  onQuickView,
}: ProductCardProps) {
  const [added, setAdded] = useState(false);

  const outOfStock = product.stock <= 0;
  const lowStock = !outOfStock && product.stock <= 3;

  const handleAdd = () => {
    if (outOfStock) return;
    onAdd(product);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1400);
  };

  return (
    <article
      onClick={() => onQuickView(product)}
      className="group flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-espresso/5 bg-white shadow-sm shadow-espresso/5 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-espresso/10"
    >
      <button
        type="button"
        onClick={() => onQuickView(product)}
        aria-label={`Quick view ${product.name}`}
        className="relative block aspect-square w-full shrink-0 overflow-hidden rounded-2xl bg-[#FAF6F0] p-3"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.image}
          alt={product.name}
          className={`h-full w-full object-contain transition duration-500 group-hover:scale-105 ${
            outOfStock ? "opacity-60 grayscale" : ""
          }`}
        />
        {outOfStock ? (
          <span className="absolute right-3 top-3 rounded-full bg-espresso/85 px-2.5 py-1 text-[10px] font-extrabold text-white backdrop-blur sm:text-[11px]">
            Sold Out
          </span>
        ) : lowStock ? (
          <span className="absolute right-3 top-3 rounded-full bg-butter px-2.5 py-1 text-[10px] font-extrabold text-espresso sm:text-[11px]">
            Only {product.stock} left!
          </span>
        ) : null}
      </button>

      <div className="flex flex-1 flex-col justify-between gap-2 p-2.5 sm:p-4">
        <h3 className="truncate text-sm font-bold text-espresso sm:text-base">
          {product.name}
        </h3>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-extrabold text-espresso sm:text-lg">
            {formatINR(product.price)}
          </span>

          <button
            type="button"
            disabled={outOfStock}
            onClick={(event) => {
              event.stopPropagation();
              handleAdd();
            }}
            aria-label={
              outOfStock
                ? `${product.name} is sold out`
                : `Add ${product.name} to cart`
            }
            className={`inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2.5 text-xs font-extrabold text-white shadow-sm transition sm:px-3.5 sm:text-sm ${
              outOfStock
                ? "cursor-not-allowed bg-espresso/20 shadow-none"
                : added
                  ? "bg-emerald-500 shadow-emerald-200"
                  : "bg-terracotta-500 shadow-terracotta-500/20 hover:bg-terracotta-600"
            }`}
          >
            {outOfStock ? (
              "Sold Out"
            ) : added ? (
              <>
                <Check className="size-4" aria-hidden="true" />
                Added
              </>
            ) : (
              <>
                <ShoppingBag className="size-4" aria-hidden="true" />
                Add to Cart
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
