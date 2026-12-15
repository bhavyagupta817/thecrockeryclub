"use client";

import { useEffect, useMemo, useState } from "react";

const CART_STORAGE_KEY = "tcc_cart_items";

function loadStoredCartItems(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CartItem[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item) =>
          item?.product?.id && Number(item.quantity) > 0,
      )
      .map((item) => ({
        product: normalizeProduct(item.product),
        quantity: Math.trunc(Number(item.quantity)),
      }));
  } catch {
    return [];
  }
}
import {
  AlertCircle,
  Coffee,
  Gift,
  Leaf,
  MessageCircle,
  PackageCheck,
  RefreshCw,
  Search,
} from "lucide-react";
import Link from "next/link";
import Navbar from "./Navbar";
import Hero from "./Hero";
import FilterTabs, { ALL_FILTER } from "./FilterTabs";
import ProductCard from "./ProductCard";
import QuickViewModal from "./QuickViewModal";
import CartDrawer from "./CartDrawer";
import { categories, type Product } from "../data/products";
import type { CartItem } from "../lib/cart";
import {
  isSupabaseConfigured,
  normalizeProduct,
  PRODUCT_COLUMNS,
  supabase,
} from "../lib/supabase";

const NOT_CONFIGURED_ERROR =
  "Live inventory is not configured yet. Please check NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.";

async function loadFromSupabase(): Promise<{
  products: Product[];
  error: string | null;
}> {
  if (!isSupabaseConfigured) {
    return { products: [], error: NOT_CONFIGURED_ERROR };
  }
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_COLUMNS)
    .order("created_at", { ascending: true });
  if (error) return { products: [], error: error.message };
  return {
    products: (data ?? []).map((row) => normalizeProduct(row)),
    error: null,
  };
}

export default function Storefront() {
  const [liveProducts, setLiveProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [loadError, setLoadError] = useState<string | null>(() =>
    isSupabaseConfigured ? null : NOT_CONFIGURED_ERROR,
  );
  const [activeCategory, setActiveCategory] = useState<string>(ALL_FILTER);
  const [searchQuery, setSearchQuery] = useState("");
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartHydrated, setCartHydrated] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(
    null,
  );

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const result = await loadFromSupabase();
      if (cancelled) return;
      setLiveProducts(result.products);
      setLoadError(result.error);
      setLoading(false);
      const stored = loadStoredCartItems();
      if (stored.length > 0) {
        if (result.error === null) {
          setCartItems(
            stored.flatMap((item) => {
              const fresh = result.products.find(
                (product) => product.id === item.product.id,
              );
              if (!fresh) return [];
              const quantity = Math.min(item.quantity, fresh.stock);
              return quantity > 0 ? [{ product: fresh, quantity }] : [];
            }),
          );
        } else {
          setCartItems(stored);
        }
      }
      setCartHydrated(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!cartHydrated) return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // storage unavailable — cart still works in-memory
    }
  }, [cartItems, cartHydrated]);

  const refreshProducts = async () => {
    setLoading(true);
    setLoadError(null);
    const result = await loadFromSupabase();
    setLiveProducts(result.products);
    setLoadError(result.error);
    setLoading(false);
  };

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return liveProducts.filter((product) => {
      const matchesCategory =
        activeCategory === ALL_FILTER || product.category === activeCategory;
      const matchesSearch =
        query.length === 0 ||
        product.name.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query) ||
        product.dimensions.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, searchQuery, liveProducts]);

  const setCartQuantity = (product: Product, quantity: number) => {
    const fresh =
      liveProducts.find((item) => item.id === product.id) ?? product;
    const clamped = Math.min(Math.max(0, quantity), fresh.stock);
    setCartItems((previous) => {
      if (clamped <= 0) {
        return previous.filter((item) => item.product.id !== fresh.id);
      }
      const existing = previous.find((item) => item.product.id === fresh.id);
      if (existing) {
        return previous.map((item) =>
          item.product.id === fresh.id
            ? { ...item, product: fresh, quantity: clamped }
            : item,
        );
      }
      return [...previous, { product: fresh, quantity: clamped }];
    });
  };

  const addToCart = (product: Product, quantity = 1) => {
    const current =
      cartItems.find((item) => item.product.id === product.id)?.quantity ?? 0;
    setCartQuantity(product, current + quantity);
  };

  const updateQuantity = (productId: string, quantity: number) => {
    const maxStock =
      liveProducts.find((product) => product.id === productId)?.stock ??
      quantity;
    const clamped = Math.min(quantity, maxStock);
    setCartItems((previous) =>
      clamped <= 0
        ? previous.filter((item) => item.product.id !== productId)
        : previous.map((item) =>
            item.product.id === productId ? { ...item, quantity: clamped } : item,
          ),
    );
  };

  const removeFromCart = (productId: string) => {
    setCartItems((previous) =>
      previous.filter((item) => item.product.id !== productId),
    );
  };

  const clearCart = () => {
    setCartItems([]);
  };

  const clearFilters = () => {
    setActiveCategory(ALL_FILTER);
    setSearchQuery("");
  };

  const goToCategory = (category: string) => {
    setActiveCategory(category);
    document
      .getElementById("products")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  const perks = [
    {
      icon: Leaf,
      title: "100% Ceramic",
      text: "Every piece is 100% ceramic, made to be loved daily.",
    },
    {
      icon: PackageCheck,
      title: "Break-Proof Packing",
      text: "Pan-India safe shipping • Shipping charges calculated by pin code & weight.",
    },
    {
      icon: Gift,
      title: "Free Cute Gift Note",
      text: "Add a sweet handwritten note on us — just mention it on WhatsApp.",
    },
  ];

  const isFiltered =
    activeCategory !== ALL_FILTER || searchQuery.trim().length > 0;

  return (
    <>
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        cartCount={cartCount}
        onCartOpen={() => setCartOpen(true)}
      />

      <div className="overflow-x-hidden bg-[#FAF6F0] font-sans text-espresso">
      <main>
        <Hero products={liveProducts} />

        <section
          id="products"
          className="mx-auto max-w-7xl scroll-mt-32 px-4 py-12 sm:px-6 sm:py-16 lg:px-8"
        >
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-3xl font-semibold tracking-tight text-espresso sm:text-4xl">
                Shop Cute Crockery
              </h2>
              <p className="mt-1 font-semibold text-stone-500">
                {loading
                  ? "Loading our pastel pieces…"
                  : `${liveProducts.length} pastel pieces · all 100% ceramic · prices in ₹`}
              </p>
            </div>
            <p aria-live="polite" className="text-sm font-bold text-stone-400">
              Showing {filteredProducts.length} of {liveProducts.length} pieces
            </p>
          </div>

          <FilterTabs
            active={activeCategory}
            onChange={setActiveCategory}
            products={liveProducts}
          />

          {loadError ? (
            <div className="mt-7 rounded-[2rem] border border-red-100 bg-red-50 px-6 py-10 text-center">
              <span className="mx-auto grid size-16 place-items-center rounded-full bg-white text-red-400">
                <AlertCircle className="size-7" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-lg font-black text-stone-800">
                Couldn&apos;t load live inventory
              </h3>
              <p className="mx-auto mt-1 max-w-md text-sm font-medium text-stone-500">
                {loadError}
              </p>
              <button
                type="button"
                onClick={() => void refreshProducts()}
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-terracotta-500 px-6 py-3 text-sm font-extrabold text-white shadow-md shadow-terracotta-200 transition hover:bg-terracotta-600"
              >
                <RefreshCw className="size-4" aria-hidden="true" />
                Try Again
              </button>
            </div>
          ) : loading ? (
            <div
              aria-label="Loading products"
              className="mt-7 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4"
            >
              {Array.from({ length: 8 }).map((_, index) => (
                <div
                  key={index}
                  className="overflow-hidden rounded-2xl border border-espresso/5 bg-white"
                >
                  <div className="aspect-square animate-pulse bg-[#FAF6F0]" />
                  <div className="space-y-2.5 p-4">
                    <div className="h-4 w-3/4 animate-pulse rounded-full bg-terracotta-100" />
                    <div className="h-8 w-full animate-pulse rounded-full bg-terracotta-50" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredProducts.length > 0 ? (
            <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  cartQuantity={
                    cartItems.find((item) => item.product.id === product.id)
                      ?.quantity ?? 0
                  }
                  onAdd={(item) => addToCart(item, 1)}
                  onSetQuantity={setCartQuantity}
                  onQuickView={setQuickViewProduct}
                />
              ))}
            </div>
          ) : liveProducts.length === 0 ? (
            <div className="mt-7 rounded-[2rem] border border-dashed border-terracotta-200 bg-white px-6 py-16 text-center">
              <span className="mx-auto grid size-16 place-items-center rounded-full bg-terracotta-100 text-terracotta-500">
                <Coffee className="size-7" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-lg font-black text-stone-800">
                No cute pieces in the shop yet
              </h3>
              <p className="mx-auto mt-1 max-w-sm text-sm font-medium text-stone-500">
                The owner can add our first pieces from the dashboard.
              </p>
              <a
                href="/admin"
                className="mt-5 inline-flex rounded-full bg-terracotta-500 px-6 py-3 text-sm font-extrabold text-white shadow-md shadow-terracotta-200 transition hover:bg-terracotta-600"
              >
                Open Owner Dashboard
              </a>
            </div>
          ) : (
            <div className="mt-7 rounded-[2rem] border border-dashed border-terracotta-200 bg-white px-6 py-16 text-center">
              <span className="mx-auto grid size-16 place-items-center rounded-full bg-terracotta-100 text-terracotta-500">
                <Search className="size-7" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-lg font-black text-stone-800">
                No cute finds match your search
              </h3>
              <p className="mx-auto mt-1 max-w-sm text-sm font-medium text-stone-500">
                Try a different word, or browse all of our pastel pieces.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-5 rounded-full bg-terracotta-500 px-6 py-3 text-sm font-extrabold text-white shadow-md shadow-terracotta-200 transition hover:bg-terracotta-600"
              >
                Clear Search &amp; Filters
              </button>
            </div>
          )}

          {isFiltered && filteredProducts.length > 0 && (
            <p className="mt-4 text-right text-xs font-bold text-stone-400">
              <button
                type="button"
                onClick={clearFilters}
                className="text-terracotta-500 underline-offset-2 hover:underline"
              >
                Clear search &amp; filters
              </button>
            </p>
          )}

        </section>

        <section
          aria-label="Shop perks"
          className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8"
        >
          <div className="grid gap-6 rounded-3xl border border-espresso/5 bg-white p-6 shadow-sm shadow-espresso/5 sm:grid-cols-3 sm:gap-8 sm:p-8">
            {perks.map((perk) => (
              <div key={perk.title} className="flex items-start gap-3.5">
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-terracotta-100 text-terracotta-600">
                  <perk.icon className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-display text-lg font-semibold text-espresso">
                    {perk.title}
                  </h3>
                  <p className="mt-0.5 text-sm font-medium leading-relaxed text-espresso/60">
                    {perk.text}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="bg-espresso text-[#FAF6F0]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
            <div>
              <a href="#" className="flex items-center gap-2.5">
                <span className="grid size-10 place-items-center rounded-full bg-terracotta-500 text-white">
                  <Coffee className="size-5" aria-hidden="true" />
                </span>
                <span className="font-display text-xl font-semibold tracking-tight text-[#FAF6F0]">
                  The<span className="text-terracotta-300">Crockery</span>Club
                </span>
              </a>
              <p className="mt-3 max-w-xs text-sm font-medium leading-relaxed text-[#FAF6F0]/70">
                Cute, minimal pastel ceramic for cozy tables. 100% ceramic —
                Hand Wash Only &amp; Not Microwave Safe / Not Dishwasher Safe.
              </p>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <a
                  href="https://www.instagram.com/thecrockeryclub07"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-sm font-bold text-[#FAF6F0] transition hover:bg-white/20"
                >
                  @thecrockeryclub07
                </a>
                <a
                  href={`https://wa.me/919211889732?text=${encodeURIComponent("Hi TheCrockeryClub! I have a question.")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-terracotta-500 px-3.5 py-2 text-sm font-bold text-white transition hover:bg-terracotta-600"
                >
                  <MessageCircle className="size-4" aria-hidden="true" />
                  WhatsApp support · +91 9211889732
                </a>
              </div>
            </div>

            <nav aria-label="Shop categories">
              <h3 className="text-sm font-black uppercase tracking-wide text-[#FAF6F0]">
                Shop
              </h3>
              <ul className="mt-3 space-y-2">
                {categories.map((category) => (
                  <li key={category}>
                    <button
                      type="button"
                      onClick={() => goToCategory(category)}
                      className="text-sm font-semibold text-[#FAF6F0]/65 transition hover:text-terracotta-300"
                    >
                      {category}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>

            <div>
              <h3 className="text-sm font-black uppercase tracking-wide text-[#FAF6F0]">
                Good to know
              </h3>
              <ul className="mt-3 space-y-2 text-sm font-semibold text-[#FAF6F0]/65">
                <li>100% Ceramic</li>
                <li>Hand Wash Only</li>
                <li>Not Microwave Safe</li>
                <li>Prices in ₹ (INR)</li>
                <li>
                  Pan-India safe shipping • Shipping charges calculated by
                  pin code &amp; weight.
                </li>
                <li>
                  <Link
                    href="/track"
                    className="transition hover:text-terracotta-300"
                  >
                    Track Order
                  </Link>
                </li>
                <li>
                  <Link
                    href="/refund-policy"
                    className="transition hover:text-terracotta-300"
                  >
                    Return &amp; Refund Policy
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <p className="mt-10 border-t border-white/10 pt-5 text-xs font-semibold text-[#FAF6F0]/50">
            © 2026 TheCrockeryClub (@thecrockeryclub07)
          </p>
        </div>
      </footer>

      {quickViewProduct && (
        <QuickViewModal
          key={quickViewProduct.id}
          product={
            liveProducts.find((p) => p.id === quickViewProduct.id) ??
            quickViewProduct
          }
          cartQuantity={
            cartItems.find((item) => item.product.id === quickViewProduct.id)
              ?.quantity ?? 0
          }
          onClose={() => setQuickViewProduct(null)}
          onAdd={addToCart}
          onSetQuantity={setCartQuantity}
        />
      )}

      {cartOpen && (
        <CartDrawer
          items={cartItems}
          onClose={() => setCartOpen(false)}
          onUpdateQty={updateQuantity}
          onRemove={removeFromCart}
          onClearCart={clearCart}
        />
      )}
      </div>
    </>
  );
}
