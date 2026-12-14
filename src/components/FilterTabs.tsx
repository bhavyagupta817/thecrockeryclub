"use client";

import { categories, type Product } from "../data/products";

export const ALL_FILTER = "All";

type FilterTabsProps = {
  active: string;
  onChange: (category: string) => void;
  products: Product[];
};

export default function FilterTabs({
  active,
  onChange,
  products,
}: FilterTabsProps) {
  const tabs = [ALL_FILTER, ...categories];

  return (
    <nav
      aria-label="Filter products by category"
      className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 pt-5 sm:mx-0 sm:px-0"
    >
      {tabs.map((tab) => {
        const count =
          tab === ALL_FILTER
            ? products.length
            : products.filter((product) => product.category === tab).length;
        const isActive = active === tab;

        return (
          <button
            key={tab}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(tab)}
            className={`shrink-0 rounded-full border px-4 py-2.5 text-sm font-extrabold transition ${
              isActive
                ? "border-terracotta-500 bg-terracotta-500 text-white shadow-md shadow-terracotta-200"
                : "border-terracotta-100 bg-white text-stone-600 hover:border-terracotta-300 hover:text-terracotta-600"
            }`}
          >
            {tab}
            <span className={isActive ? "opacity-80" : "text-terracotta-400"}>
              {" "}
              ({count})
            </span>
          </button>
        );
      })}
    </nav>
  );
}
