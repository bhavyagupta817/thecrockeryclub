"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  Coffee,
  ImagePlus,
  Lock,
  LogOut,
  Minus,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { categories, type Product } from "../../src/data/products";
import { formatINR } from "../../src/lib/format";
import { orderTotal, type Order } from "../../src/lib/order";
import { supabase } from "../../src/lib/supabase";
import {
  addProduct,
  adjustProductStock,
  cancelOrder,
  checkAdminSession,
  confirmOrder,
  deleteProduct,
  markOrderShipped,
  fetchAdminData,
  loginAdmin,
  logoutAdmin,
  seedSampleProducts,
  setOrderTrackingUrl,
  updateProductPrice,
} from "../../src/lib/admin-actions";

type Banner = { kind: "success" | "error"; message: string } | null;

const inputClass =
  "w-full rounded-2xl border border-terracotta-100 bg-[#FAF6F0] px-4 py-3 text-sm font-semibold text-stone-800 outline-none transition placeholder:text-stone-400 focus:border-terracotta-300 focus:ring-4 focus:ring-terracotta-100";

export default function AdminPage() {
  const [checkingSession, setCheckingSession] = useState(true);
  const [loggedIn, setLoggedIn] = useState(false);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [banner, setBanner] = useState<Banner>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  // Add-product form
  const [formName, setFormName] = useState("");
  const [formCategory, setFormCategory] = useState<string>(categories[0]);
  const [formPrice, setFormPrice] = useState("");
  const [formStock, setFormStock] = useState("10");
  const [formDimensions, setFormDimensions] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [formResetKey, setFormResetKey] = useState(0);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const loadData = useCallback(async () => {
    setLoadingData(true);
    const result = await fetchAdminData();
    setLoadingData(false);
    if (!result.authorized) {
      setLoggedIn(false);
      return;
    }
    setProducts(result.products);
    setOrders(result.orders);
    if (result.error) {
      setBanner({ kind: "error", message: result.error });
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const isLoggedIn = await checkAdminSession();
      if (cancelled) return;
      if (isLoggedIn) {
        setLoggedIn(true);
        await loadData();
      }
      if (!cancelled) setCheckingSession(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [loadData]);

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    const result = await loginAdmin(password);
    setLoggingIn(false);
    if (!result.success) {
      setLoginError(result.error ?? "Incorrect password.");
      return;
    }
    setPassword("");
    setLoggedIn(true);
    setBanner(null);
    await loadData();
  };

  const handleLogout = async () => {
    await logoutAdmin();
    setLoggedIn(false);
    setProducts([]);
    setOrders([]);
    setBanner(null);
  };

  const handleSeed = async () => {
    setBanner(null);
    setSeeding(true);
    const result = await seedSampleProducts();
    setSeeding(false);
    if (!result.success) {
      setBanner({
        kind: "error",
        message: result.error ?? "Could not seed sample items.",
      });
      return;
    }
    setBanner({
      kind: "success",
      message: "Sample items added. Your shop is live!",
    });
    await loadData();
  };

  const handlePhotoChange = (file: File | null) => {
    setPhotoFile(file);
    setPreviewUrl(file ? URL.createObjectURL(file) : null);
  };

  const resetAddForm = () => {
    setFormName("");
    setFormCategory(categories[0]);
    setFormPrice("");
    setFormStock("10");
    setFormDimensions("");
    setPhotoFile(null);
    setPreviewUrl(null);
    setFormResetKey((value) => value + 1);
  };

  const handleAddSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBanner(null);

    if (!photoFile) {
      setBanner({ kind: "error", message: "Please choose a product photo first." });
      return;
    }
    const price = Number(formPrice);
    const stock = Math.trunc(Number(formStock));
    if (!formName.trim()) {
      setBanner({ kind: "error", message: "Please enter a product name." });
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      setBanner({ kind: "error", message: "Please enter a valid price in ₹." });
      return;
    }
    if (!Number.isFinite(stock) || stock < 0) {
      setBanner({ kind: "error", message: "Please enter a valid stock count." });
      return;
    }

    setUploading(true);
    try {
      const safeName = photoFile.name
        .replace(/[^a-zA-Z0-9.-]+/g, "-")
        .toLowerCase();
      const path = `products/${Date.now()}-${safeName}`;
      const { error: uploadError } = await supabase.storage
        .from("product-images")
        .upload(path, photoFile, { cacheControl: "3600", upsert: false });
      if (uploadError) {
        setBanner({
          kind: "error",
          message: `Photo upload failed: ${uploadError.message} Make sure the public "product-images" bucket exists (see supabase/schema.sql).`,
        });
        return;
      }

      const { data } = supabase.storage
        .from("product-images")
        .getPublicUrl(path);

      const result = await addProduct({
        name: formName.trim(),
        category: formCategory,
        price,
        stock,
        dimensions: formDimensions.trim(),
        image: data.publicUrl,
      });
      if (!result.success || !result.product) {
        setBanner({
          kind: "error",
          message: result.error ?? "Could not add the product.",
        });
        return;
      }

      setProducts((previous) => [...previous, result.product!]);
      setBanner({
        kind: "success",
        message: `${result.product.name} added to the shop.`,
      });
      resetAddForm();
    } finally {
      setUploading(false);
    }
  };

  const handleAdjustStock = async (product: Product, delta: number) => {
    setBanner(null);
    setBusyId(product.id);
    const result = await adjustProductStock(product.id, delta);
    setBusyId(null);
    if (!result.success || !result.product) {
      setBanner({
        kind: "error",
        message: result.error ?? "Could not update stock.",
      });
      return;
    }
    const updated = result.product;
    setProducts((previous) =>
      previous.map((item) => (item.id === updated.id ? updated : item)),
    );
  };

  const handlePriceSave = async (
    event: FormEvent<HTMLFormElement>,
    product: Product,
  ) => {
    event.preventDefault();
    const price = Number(new FormData(event.currentTarget).get("price"));
    setBanner(null);
    setBusyId(product.id);
    const result = await updateProductPrice(product.id, price);
    setBusyId(null);
    if (!result.success || !result.product) {
      setBanner({
        kind: "error",
        message: result.error ?? "Could not update the price.",
      });
      return;
    }
    const updated = result.product;
    setProducts((previous) =>
      previous.map((item) => (item.id === updated.id ? updated : item)),
    );
    setBanner({
      kind: "success",
      message: `${updated.name} price updated to ${formatINR(updated.price)}.`,
    });
  };

  const handleDelete = async (product: Product) => {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) {
      return;
    }
    setBanner(null);
    setBusyId(product.id);
    const result = await deleteProduct(product.id);
    setBusyId(null);
    if (!result.success) {
      setBanner({
        kind: "error",
        message: result.error ?? "Could not delete the product.",
      });
      return;
    }
    setProducts((previous) =>
      previous.filter((item) => item.id !== product.id),
    );
  };

  const handleConfirmOrder = async (order: Order) => {
    setBanner(null);
    setBusyOrderId(order.id);
    const result = await confirmOrder(order.id);
    setBusyOrderId(null);
    if (!result.success) {
      setBanner({
        kind: "error",
        message: result.error ?? "Could not confirm this order.",
      });
      return;
    }
    setBanner({
      kind: "success",
      message: `Order confirmed — stock deducted for ${order.customer_name || "customer"}.`,
    });
    await loadData();
  };

  const handleCancelOrder = async (order: Order) => {
    if (
      !window.confirm(
        `Cancel the order from ${order.customer_name || "this customer"}? Stock will not be changed.`,
      )
    ) {
      return;
    }
    setBanner(null);
    setBusyOrderId(order.id);
    const result = await cancelOrder(order.id);
    setBusyOrderId(null);
    if (!result.success) {
      setBanner({
        kind: "error",
        message: result.error ?? "Could not cancel this order.",
      });
      return;
    }
    setBanner({ kind: "success", message: "Order cancelled." });
    await loadData();
  };

  const handleMarkShipped = async (order: Order) => {
    setBanner(null);
    setBusyOrderId(order.id);
    const result = await markOrderShipped(order.id);
    setBusyOrderId(null);
    if (!result.success) {
      setBanner({
        kind: "error",
        message: result.error ?? "Could not mark this order as shipped.",
      });
      return;
    }
    setBanner({
      kind: "success",
      message: `Order ${order.order_code ?? ""} marked as shipped.`.trim(),
    });
    await loadData();
  };

  const handleSaveTracking = async (
    event: FormEvent<HTMLFormElement>,
    order: Order,
  ) => {
    event.preventDefault();
    const trackingUrl = String(
      new FormData(event.currentTarget).get("trackingUrl") ?? "",
    );
    setBanner(null);
    setBusyOrderId(order.id);
    const result = await setOrderTrackingUrl(order.id, trackingUrl);
    setBusyOrderId(null);
    if (!result.success) {
      setBanner({
        kind: "error",
        message: result.error ?? "Could not save the tracking link.",
      });
      return;
    }
    setBanner({ kind: "success", message: "Tracking link saved." });
    await loadData();
  };

  if (checkingSession) {
    return (
      <main className="mx-auto max-w-xl px-4 py-20 text-center">
        <p className="font-bold text-stone-500">Checking your session…</p>
      </main>
    );
  }

  if (!loggedIn) {
    return (
      <main className="mx-auto max-w-md px-4 py-16 sm:py-24">
        <div className="rounded-[2rem] border border-terracotta-100 bg-white p-8 text-center shadow-sm">
          <span className="mx-auto grid size-16 place-items-center rounded-full bg-terracotta-100 text-terracotta-600">
            <Lock className="size-7" aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-2xl font-black text-stone-800">
            Owner Dashboard
          </h1>
          <p className="mt-1 text-sm font-semibold text-stone-500">
            TheCrockeryClub · @thecrockeryclub07
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-3 text-left">
            <div>
              <label
                htmlFor="admin-password"
                className="text-xs font-extrabold uppercase tracking-wide text-stone-500"
              >
                Admin password
              </label>
              <input
                id="admin-password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
                placeholder="Enter the owner password"
                className={`${inputClass} mt-1`}
              />
            </div>

            {loginError && (
              <p
                role="alert"
                className="rounded-2xl bg-red-50 px-4 py-3 text-xs font-bold text-red-600"
              >
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full rounded-full bg-terracotta-500 px-6 py-3.5 text-sm font-extrabold text-white shadow-md shadow-terracotta-200 transition hover:bg-terracotta-600 disabled:opacity-70"
            >
              {loggingIn ? "Checking…" : "Log In"}
            </button>
          </form>

          <Link
            href="/"
            className="mt-5 inline-block text-sm font-extrabold text-terracotta-600 hover:underline"
          >
            ← Back to shop
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="grid size-11 place-items-center rounded-full bg-terracotta-200 text-terracotta-600">
            <Coffee className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-black tracking-tight text-stone-800 sm:text-2xl">
              The<span className="text-terracotta-500">Crockery</span>Club · Admin
            </h1>
            <p className="text-xs font-bold text-stone-400">
              @thecrockeryclub07 · prices in ₹
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="rounded-full border border-terracotta-200 bg-white px-4 py-2.5 text-sm font-extrabold text-terracotta-600 transition hover:bg-terracotta-50"
          >
            View Shop
          </Link>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex items-center gap-1.5 rounded-full bg-stone-800 px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-stone-900"
          >
            <LogOut className="size-4" aria-hidden="true" />
            Log Out
          </button>
        </div>
      </div>

      {banner && (
        <div
          role={banner.kind === "error" ? "alert" : "status"}
          className={`mt-5 flex items-start justify-between gap-3 rounded-[1.5rem] border px-5 py-4 text-sm font-bold ${
            banner.kind === "error"
              ? "border-red-100 bg-red-50 text-red-700"
              : "border-emerald-100 bg-emerald-50 text-emerald-700"
          }`}
        >
          <span className="flex items-start gap-2">
            {banner.kind === "error" ? (
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            ) : (
              <Check className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            )}
            {banner.message}
          </span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            aria-label="Dismiss message"
            className="shrink-0 opacity-70 transition hover:opacity-100"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {loadingData ? (
        <p className="mt-10 text-center font-bold text-stone-500">
          Loading your shop…
        </p>
      ) : (
        <>
          {products.length === 0 && (
            <section className="mt-6 rounded-[2rem] border border-dashed border-terracotta-200 bg-white px-6 py-10 text-center">
              <span className="mx-auto grid size-16 place-items-center rounded-full bg-terracotta-100 text-terracotta-500">
                <Sparkles className="size-7" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-xl font-black text-stone-800">
                Your shop is empty
              </h2>
              <p className="mx-auto mt-1 max-w-md text-sm font-medium text-stone-500">
                Add our 12 initial pastel pieces in one click, or add your own
                products below.
              </p>
              <button
                type="button"
                onClick={() => void handleSeed()}
                disabled={seeding}
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-terracotta-500 px-6 py-3.5 text-sm font-extrabold text-white shadow-md shadow-terracotta-200 transition hover:bg-terracotta-600 disabled:opacity-70"
              >
                <Sparkles className="size-4" aria-hidden="true" />
                {seeding ? "Adding samples…" : "Seed Sample Items"}
              </button>
            </section>
          )}

          <section className="mt-6 rounded-[2rem] border border-terracotta-100 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-lg font-black text-stone-800">
              Add a new product
            </h2>
            <p className="mt-1 text-sm font-medium text-stone-500">
              Upload a photo from your device — it is saved to the{" "}
              <code className="rounded bg-terracotta-50 px-1.5 py-0.5 font-mono text-xs text-terracotta-600">
                product-images
              </code>{" "}
              bucket and shown on the shop instantly.
            </p>

            <form
              onSubmit={handleAddSubmit}
              className="mt-6 grid gap-4 sm:grid-cols-2"
            >
              <div>
                <label
                  htmlFor="new-name"
                  className="text-xs font-extrabold uppercase tracking-wide text-stone-500"
                >
                  Name
                </label>
                <input
                  id="new-name"
                  type="text"
                  value={formName}
                  onChange={(event) => setFormName(event.target.value)}
                  placeholder="e.g. Peach Pebble Mug"
                  required
                  className={`${inputClass} mt-1`}
                />
              </div>

              <div>
                <label
                  htmlFor="new-category"
                  className="text-xs font-extrabold uppercase tracking-wide text-stone-500"
                >
                  Category
                </label>
                <select
                  id="new-category"
                  value={formCategory}
                  onChange={(event) => setFormCategory(event.target.value)}
                  className={`${inputClass} mt-1`}
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="new-price"
                  className="text-xs font-extrabold uppercase tracking-wide text-stone-500"
                >
                  Price (₹)
                </label>
                <input
                  id="new-price"
                  type="number"
                  min="1"
                  step="1"
                  value={formPrice}
                  onChange={(event) => setFormPrice(event.target.value)}
                  placeholder="e.g. 599"
                  required
                  className={`${inputClass} mt-1`}
                />
              </div>

              <div>
                <label
                  htmlFor="new-stock"
                  className="text-xs font-extrabold uppercase tracking-wide text-stone-500"
                >
                  Stock
                </label>
                <input
                  id="new-stock"
                  type="number"
                  min="0"
                  step="1"
                  value={formStock}
                  onChange={(event) => setFormStock(event.target.value)}
                  required
                  className={`${inputClass} mt-1`}
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="new-dimensions"
                  className="text-xs font-extrabold uppercase tracking-wide text-stone-500"
                >
                  Dimensions
                </label>
                <input
                  id="new-dimensions"
                  type="text"
                  value={formDimensions}
                  onChange={(event) => setFormDimensions(event.target.value)}
                  placeholder="e.g. 8.5cm × 10cm, 300ml"
                  className={`${inputClass} mt-1`}
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="new-photo"
                  className="text-xs font-extrabold uppercase tracking-wide text-stone-500"
                >
                  Product photo
                </label>
                <div className="mt-1 flex flex-wrap items-center gap-4">
                  <label
                    htmlFor="new-photo"
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-terracotta-200 bg-terracotta-50 px-5 py-3 text-sm font-extrabold text-terracotta-600 transition hover:bg-terracotta-100"
                  >
                    <ImagePlus className="size-4" aria-hidden="true" />
                    {photoFile ? "Change photo" : "Choose a photo"}
                  </label>
                  <input
                    key={formResetKey}
                    id="new-photo"
                    type="file"
                    accept="image/*"
                    onChange={(event) =>
                      handlePhotoChange(event.target.files?.[0] ?? null)
                    }
                    className="sr-only"
                  />
                  {photoFile && (
                    <span className="max-w-56 truncate text-xs font-bold text-stone-500">
                      {photoFile.name}
                    </span>
                  )}
                </div>
                {previewUrl && (
                  // Plain <img> so the local blob preview works before upload.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewUrl}
                    alt="Live preview of the selected product photo"
                    className="mt-3 size-28 rounded-3xl border border-terracotta-100 object-cover"
                  />
                )}
              </div>

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={uploading}
                  className="inline-flex items-center gap-2 rounded-full bg-terracotta-500 px-6 py-3.5 text-sm font-extrabold text-white shadow-md shadow-terracotta-200 transition hover:bg-terracotta-600 disabled:opacity-70"
                >
                  <Plus className="size-4" aria-hidden="true" />
                  {uploading ? "Uploading photo…" : "Add Product"}
                </button>
              </div>
            </form>
          </section>

          <section className="mt-6 rounded-[2rem] border border-terracotta-100 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-black text-stone-800">
                Products{" "}
                <span className="text-stone-400">({products.length})</span>
              </h2>
              <button
                type="button"
                onClick={() => void loadData()}
                disabled={loadingData}
                className="inline-flex items-center gap-1.5 rounded-full border border-terracotta-200 bg-terracotta-50 px-3.5 py-2 text-xs font-extrabold text-terracotta-600 transition hover:bg-terracotta-100 disabled:opacity-60"
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                Refresh
              </button>
            </div>

            {products.length === 0 ? (
              <p className="mt-4 text-sm font-medium text-stone-500">
                No products yet. Seed the sample items or add your first
                product above.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-terracotta-50">
                {products.map((product) => {
                  const isBusy = busyId === product.id;
                  return (
                    <li
                      key={product.id}
                      className="flex flex-wrap items-center gap-4 py-4"
                    >
                      <div className="relative size-16 shrink-0 overflow-hidden rounded-2xl bg-[#FAF6F0] p-1">
                        {product.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={product.image}
                            alt={product.name}
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <span className="grid size-full place-items-center text-terracotta-300">
                            <Coffee className="size-5" aria-hidden="true" />
                          </span>
                        )}
                      </div>

                      <div className="min-w-40 flex-1">
                        <h3 className="text-sm font-extrabold text-stone-800">
                          {product.name}
                        </h3>
                        <p className="text-xs font-semibold text-stone-400">
                          {product.category}
                        </p>
                      </div>

                      <form
                        onSubmit={(event) =>
                          void handlePriceSave(event, product)
                        }
                        className="flex items-center gap-1.5"
                      >
                        <label
                          htmlFor={`price-${product.id}`}
                          className="sr-only"
                        >
                          Price for {product.name} in rupees
                        </label>
                        <span className="text-sm font-black text-stone-500">
                          ₹
                        </span>
                        <input
                          key={`${product.id}-${product.price}`}
                          id={`price-${product.id}`}
                          name="price"
                          type="number"
                          min="1"
                          step="1"
                          defaultValue={product.price}
                          disabled={isBusy}
                          className="w-24 rounded-full border border-terracotta-100 bg-[#FAF6F0] px-3 py-2 text-sm font-bold text-stone-800 outline-none focus:border-terracotta-300"
                        />
                        <button
                          type="submit"
                          disabled={isBusy}
                          className="rounded-full bg-terracotta-100 px-3.5 py-2 text-xs font-extrabold text-terracotta-600 transition hover:bg-terracotta-200 disabled:opacity-60"
                        >
                          Save
                        </button>
                      </form>

                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-extrabold uppercase tracking-wide text-stone-400">
                          Stock
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleAdjustStock(product, -1)}
                          disabled={isBusy || product.stock <= 0}
                          aria-label={`Decrease stock of ${product.name}`}
                          className="grid size-9 place-items-center rounded-full border border-terracotta-200 text-stone-600 transition hover:text-terracotta-600 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Minus className="size-4" aria-hidden="true" />
                        </button>
                        <span className="w-8 text-center text-sm font-black text-stone-800">
                          {product.stock}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleAdjustStock(product, 1)}
                          disabled={isBusy}
                          aria-label={`Increase stock of ${product.name}`}
                          className="grid size-9 place-items-center rounded-full border border-terracotta-200 text-stone-600 transition hover:text-terracotta-600 disabled:opacity-60"
                        >
                          <Plus className="size-4" aria-hidden="true" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleDelete(product)}
                        disabled={isBusy}
                        aria-label={`Delete ${product.name}`}
                        className="grid size-10 place-items-center rounded-full text-stone-400 transition hover:bg-red-50 hover:text-red-500 disabled:opacity-60"
                      >
                        <Trash2 className="size-4.5" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="mt-6 rounded-[2rem] border border-terracotta-100 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-lg font-black text-stone-800">
              Recent Orders{" "}
              <span className="text-stone-400">({orders.length})</span>
            </h2>

            {orders.length === 0 ? (
              <p className="mt-4 text-sm font-medium text-stone-500">
                No orders yet. New WhatsApp orders will appear here.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {orders.map((order) => (
                  <li
                    key={order.id}
                    className="rounded-[1.5rem] border border-terracotta-50 bg-[#FAF6F0] p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="flex flex-wrap items-center gap-2 text-sm font-extrabold text-stone-800">
                          {order.customer_name || "Customer"}
                          {order.order_code && (
                            <span className="rounded-full bg-espresso px-2.5 py-0.5 font-mono text-[10px] font-black tracking-widest text-white">
                              {order.order_code}
                            </span>
                          )}
                        </h3>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs font-semibold text-stone-400">
                          <span>
                            {order.customer_phone}
                            {order.created_at
                              ? ` · ${new Date(order.created_at).toLocaleString("en-IN")}`
                              : ""}
                          </span>
                          {order.pin_code && (
                            <span className="rounded-full bg-terracotta-100 px-2 py-0.5 text-[10px] font-extrabold text-terracotta-700">
                              PIN {order.pin_code}
                            </span>
                          )}
                        </div>
                        {order.shipping_address && (
                          <p className="mt-1 max-w-md text-xs font-medium leading-relaxed text-stone-500">
                            <span className="font-bold text-stone-700">
                              Address:
                            </span>{" "}
                            {order.shipping_address}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
                            (order.status ?? "pending") === "confirmed"
                              ? "bg-emerald-100 text-emerald-700"
                              : (order.status ?? "pending") === "shipped"
                                ? "bg-sky-100 text-sky-700"
                                : (order.status ?? "pending") === "cancelled"
                                ? "bg-stone-200 text-stone-500"
                                : "bg-amber-100 text-amber-700"
                          }`}
                        >
                          {order.status ?? "pending"}
                        </span>
                        <span className="text-base font-black text-stone-900">
                          {formatINR(
                            order.total_amount > 0
                              ? order.total_amount
                              : orderTotal(order.items),
                          )}
                        </span>
                      </div>
                    </div>
                    <ul className="mt-3 space-y-1">
                      {order.items.map((item, index) => (
                        <li
                          key={`${item.id}-${index}`}
                          className="flex items-center justify-between text-sm font-semibold text-stone-600"
                        >
                          <span>
                            {item.name} × {item.quantity}
                          </span>
                          <span>
                            {formatINR(item.price * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-4 space-y-2.5">
                      {(order.status ?? "pending") === "pending" && (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => void handleConfirmOrder(order)}
                            disabled={busyOrderId === order.id}
                            className="rounded-full bg-terracotta-500 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm shadow-terracotta-200 transition hover:bg-terracotta-600 disabled:opacity-60"
                          >
                            {busyOrderId === order.id
                              ? "Working…"
                              : "Confirm & Deduct Stock"}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleCancelOrder(order)}
                            disabled={busyOrderId === order.id}
                            className="rounded-full border border-red-200 bg-white px-4 py-2.5 text-xs font-extrabold text-red-500 transition hover:bg-red-50 disabled:opacity-60"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                      {(order.status ?? "pending") === "confirmed" && (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => void handleMarkShipped(order)}
                            disabled={busyOrderId === order.id}
                            className="rounded-full bg-sky-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm shadow-sky-200 transition hover:bg-sky-700 disabled:opacity-60"
                          >
                            {busyOrderId === order.id
                              ? "Working…"
                              : "Mark Shipped"}
                          </button>
                        </div>
                      )}
                      <form
                        onSubmit={(event) =>
                          void handleSaveTracking(event, order)
                        }
                        className="flex flex-wrap items-center gap-2"
                      >
                        <label
                          htmlFor={`tracking-${order.id}`}
                          className="text-xs font-extrabold text-stone-500"
                        >
                          Courier tracking link
                        </label>
                        <input
                          key={`${order.id}-${order.tracking_url ?? ""}`}
                          id={`tracking-${order.id}`}
                          name="trackingUrl"
                          type="url"
                          inputMode="url"
                          defaultValue={order.tracking_url ?? ""}
                          placeholder="https://courier.example/track/123"
                          disabled={busyOrderId === order.id}
                          className="min-w-52 flex-1 rounded-full border border-terracotta-100 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 outline-none focus:border-terracotta-300 disabled:opacity-60"
                        />
                        <button
                          type="submit"
                          disabled={busyOrderId === order.id}
                          className="rounded-full border border-terracotta-200 bg-white px-3.5 py-2 text-xs font-extrabold text-terracotta-600 transition hover:bg-terracotta-50 disabled:opacity-60"
                        >
                          Save tracking
                        </button>
                      </form>
                      {order.tracking_url && (
                        <a
                          href={order.tracking_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block break-all text-xs font-bold text-terracotta-600 underline-offset-2 hover:underline"
                        >
                          Tracking: {order.tracking_url}
                        </a>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </main>
  );
}
