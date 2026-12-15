"use client";

import { Coffee, Package, Search, ShoppingBag } from "lucide-react";
import Link from "next/link";

const INSTAGRAM_URL = "https://www.instagram.com/thecrockeryclub07";

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

type NavbarProps = {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  cartCount: number;
  onCartOpen: () => void;
};

function SearchField({
  id,
  searchQuery,
  onSearchChange,
}: {
  id: string;
  searchQuery: string;
  onSearchChange: (value: string) => void;
}) {
  return (
    <div className="relative w-full">
      <Search
        className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-stone-400"
        aria-hidden="true"
      />
      <input
        id={id}
        type="search"
        value={searchQuery}
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder="Search mugs, bowls, sets…"
        aria-label="Search products"
        className="w-full rounded-full border border-terracotta-100 bg-white py-2.5 pl-11 pr-4 text-sm font-semibold text-stone-800 shadow-sm outline-none transition placeholder:font-medium placeholder:text-stone-400 focus:border-terracotta-300 focus:ring-4 focus:ring-terracotta-100"
      />
    </div>
  );
}

export default function Navbar({
  searchQuery,
  onSearchChange,
  cartCount,
  onCartOpen,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-terracotta-100 bg-[#FAF6F0]/85 backdrop-blur-md">
      <div className="bg-butter px-4 py-2 text-center text-[11px] font-bold tracking-wide text-espresso sm:text-xs">
        ✨ Handcrafted with love • Hand Wash Only &amp; Not Microwave /
        Dishwasher Safe ✨
      </div>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center gap-3 sm:gap-4">
          {/* Logo */}
          <a
            href="#"
            className="flex shrink-0 items-center gap-2.5"
            aria-label="TheCrockeryClub home"
          >
            <span className="grid size-10 place-items-center rounded-full bg-terracotta-200 text-terracotta-600">
              <Coffee className="size-5" aria-hidden="true" />
            </span>
            <span className="leading-tight">
              <span className="block font-display text-lg font-semibold tracking-tight text-espresso sm:text-xl">
                The<span className="text-terracotta-500">Crockery</span>Club
              </span>
              <span className="hidden text-[11px] font-bold text-terracotta-400 sm:block">
                @thecrockeryclub07
              </span>
            </span>
          </a>

          {/* Search (desktop) */}
          <div className="mx-auto hidden w-full max-w-md flex-1 md:block">
            <SearchField
              id="product-search-desktop"
              searchQuery={searchQuery}
              onSearchChange={onSearchChange}
            />
          </div>

          {/* Right actions */}
          <div className="ml-auto flex items-center gap-2 md:ml-0">
            <Link
              href="/track"
              aria-label="Track your order"
              className="hidden items-center gap-1.5 rounded-full border border-terracotta-200 bg-white px-3.5 py-2 text-sm font-bold text-terracotta-600 shadow-sm transition hover:bg-terracotta-50 sm:inline-flex"
            >
              <Package className="size-4" aria-hidden="true" />
              Track Order
            </Link>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="TheCrockeryClub on Instagram (@thecrockeryclub07)"
              className="inline-flex items-center gap-1.5 rounded-full border border-terracotta-200 bg-white px-3 py-2 text-sm font-bold text-terracotta-600 shadow-sm transition hover:bg-terracotta-50 sm:px-3.5"
            >
              <InstagramIcon className="size-4" />
              <span className="hidden lg:inline">@thecrockeryclub07</span>
            </a>

            <button
              type="button"
              onClick={onCartOpen}
              aria-label={`Open cart, ${cartCount} item${cartCount === 1 ? "" : "s"}`}
              className="relative grid size-11 place-items-center rounded-full bg-terracotta-500 text-white shadow-md shadow-terracotta-200 transition hover:bg-terracotta-600"
            >
              <ShoppingBag className="size-5" aria-hidden="true" />
              {cartCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-white px-1 text-[11px] font-black text-terracotta-600 ring-2 ring-terracotta-500"
                >
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Search (mobile) */}
        <div className="flex items-center gap-2 pb-3 md:hidden">
          <div className="flex-1">
            <SearchField
              id="product-search-mobile"
              searchQuery={searchQuery}
              onSearchChange={onSearchChange}
            />
          </div>
          <Link
            href="/track"
            aria-label="Track your order"
            className="grid size-11 shrink-0 place-items-center rounded-full border border-terracotta-200 bg-white text-terracotta-600 shadow-sm transition hover:bg-terracotta-50 sm:hidden"
          >
            <Package className="size-5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </header>
  );
}
