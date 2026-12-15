"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  Gift,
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
const CUSTOMER_DETAILS_KEY = "tcc_customer_details";

type StoredDetails = {
  name: string;
  phone: string;
  pinCode: string;
  address: string;
};

type DrawerStep = "cart" | "checkout" | "confirmed";

function loadStoredDetails(): StoredDetails | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CUSTOMER_DETAILS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredDetails>;
    return {
      name: String(parsed.name ?? ""),
      phone: String(parsed.phone ?? ""),
      pinCode: String(parsed.pinCode ?? ""),
      address: String(parsed.address ?? ""),
    };
  } catch {
    return null;
  }
}

function generateOrderCode(): string {
  return `TCC-${Math.floor(1000 + Math.random() * 9000)}`;
}

type CartDrawerProps = {
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (productId: string, quantity: number) => void;
  onRemove: (productId: string) => void;
  onClearCart: () => void;
};

export default function CartDrawer({
  items,
  onClose,
  onUpdateQty,
  onRemove,
  onClearCart,
}: CartDrawerProps) {
  const [step, setStep] = useState<DrawerStep>("cart");
  const [customerName, setCustomerName] = useState(
    () => loadStoredDetails()?.name ?? "",
  );
  const [phone, setPhone] = useState(() => loadStoredDetails()?.phone ?? "");
  const [pinCode, setPinCode] = useState(
    () => loadStoredDetails()?.pinCode ?? "",
  );
  const [address, setAddress] = useState(
    () => loadStoredDetails()?.address ?? "",
  );
  const [giftMode, setGiftMode] = useState(false);
  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [recipientPinCode, setRecipientPinCode] = useState("");
  const [recipientAddress, setRecipientAddress] = useState("");
  const [giftNote, setGiftNote] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrderCode, setConfirmedOrderCode] = useState<string | null>(
    null,
  );
  const [confirmedWhatsappUrl, setConfirmedWhatsappUrl] = useState<
    string | null
  >(null);

  const total = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0,
  );
  const count = items.reduce((sum, item) => sum + item.quantity, 0);

  const handleCloseRequest = () => {
    if (step === "checkout") {
      setStep("cart");
      setFieldError(null);
      return;
    }
    onClose();
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") handleCloseRequest();
    };
    window.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, onClose]);

  const handleProceedToCheckout = () => {
    setFieldError(null);
    setStep("checkout");
  };

  const handleDone = () => {
    setConfirmedOrderCode(null);
    setConfirmedWhatsappUrl(null);
    setStep("cart");
    setFieldError(null);
    onClose();
  };

  const handlePlaceOrder = async () => {
    const name = customerName.trim();
    const trimmedPhone = phone.trim();
    const trimmedPin = (giftMode ? recipientPinCode : pinCode).trim();
    const trimmedAddress = (giftMode ? recipientAddress : address).trim();
    const trimmedRecipientName = recipientName.trim();
    const trimmedRecipientPhone = recipientPhone.trim();
    const trimmedGiftNote = giftNote.trim();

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
    if (trimmedAddress.length < 10) {
      setFieldError("Please enter the full delivery address.");
      return;
    }
    if (giftMode) {
      if (!trimmedRecipientName) {
        setFieldError("Please enter the recipient's name.");
        return;
      }
      if (trimmedRecipientPhone.replace(/\D/g, "").length < 7) {
        setFieldError("Please enter the recipient's phone number.");
        return;
      }
    }
    if (items.length === 0) return;

    const orderCode = generateOrderCode();

    setFieldError(null);
    setSubmitting(true);
    try {
      const result = await placeOrder({
        customerName: name,
        phone: trimmedPhone,
        pinCode: trimmedPin,
        shippingAddress: trimmedAddress,
        orderCode,
        ...(giftMode
          ? {
              recipientName: trimmedRecipientName,
              recipientPhone: trimmedRecipientPhone,
              giftNote: trimmedGiftNote,
            }
          : {}),
        items: items.map((item) => ({
          id: item.product.id,
          quantity: item.quantity,
        })),
      });

      if (!result.success) {
        setFieldError(
          result.error ?? "Could not place your order. Please try again.",
        );
        return;
      }

      const finalOrderCode = result.orderCode ?? orderCode;

      try {
        const storedDetails = loadStoredDetails();
        window.localStorage.setItem(
          CUSTOMER_DETAILS_KEY,
          JSON.stringify(
            giftMode
              ? // Gift order: update buyer name/phone only — the saved
                // personal address/pin stay untouched in localStorage.
                {
                  name,
                  phone: trimmedPhone,
                  pinCode: storedDetails?.pinCode ?? "",
                  address: storedDetails?.address ?? "",
                }
              : {
                  name,
                  phone: trimmedPhone,
                  pinCode: trimmedPin,
                  address: trimmedAddress,
                },
          ),
        );
      } catch {
        // storage unavailable — order is still saved server-side
      }

      const whatsappText = giftMode
        ? [
            "Hi TheCrockeryClub! I'd like to order:",
            `Order Code: ${finalOrderCode}`,
            "",
            "Ordered By (Buyer):",
            `Name: ${name}`,
            `Phone: ${trimmedPhone}`,
            "",
            "Deliver To (Recipient):",
            `Name: ${trimmedRecipientName}`,
            `Phone: ${trimmedRecipientPhone}`,
            `Pin Code: ${trimmedPin}`,
            `Address: ${trimmedAddress}`,
            ...(trimmedGiftNote ? [`Gift Note: ${trimmedGiftNote}`] : []),
            "",
            ...items.map(
              (item) =>
                `• ${item.product.name} × ${item.quantity} — ${formatINR(item.product.price * item.quantity)}`,
            ),
            "",
            `Total Amount: ${formatINR(result.total ?? total)}`,
            "+ Shipping charges to be confirmed",
          ].join("\n")
        : [
            "Hi TheCrockeryClub! I'd like to order:",
            `Order Code: ${finalOrderCode}`,
            `Name: ${name}`,
            `Phone: ${trimmedPhone}`,
            `Pin Code: ${trimmedPin}`,
            `Address: ${trimmedAddress}`,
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

      // Order is safely saved — clear the cart right away (the
      // Storefront persist effect writes [] to localStorage) and show
      // the receipt. WhatsApp is now an optional shortcut from there,
      // never an automatic redirect.
      setConfirmedWhatsappUrl(whatsappUrl);
      setConfirmedOrderCode(finalOrderCode);
      onClearCart();
      setStep("confirmed");
    } catch {
      setFieldError("Could not place your order. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "mt-1 w-full rounded-2xl border border-terracotta-100 bg-[#FAF6F0] px-4 py-3 text-sm font-semibold text-stone-800 outline-none transition placeholder:text-stone-400 focus:border-terracotta-300 focus:ring-4 focus:ring-terracotta-100";
  const labelClass =
    "text-xs font-extrabold uppercase tracking-wide text-stone-500";

  const headerTitle =
    step === "checkout"
      ? "Checkout Details"
      : step === "confirmed"
        ? "Order Confirmation"
        : "Your Cart";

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
        onClick={handleCloseRequest}
        className="animate-fade-in absolute inset-0 cursor-default bg-stone-900/40 backdrop-blur-sm"
      />

      <aside className="animate-slide-in-right absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-terracotta-100 px-5 py-4">
          <h2 className="flex items-center gap-2 text-lg font-black text-stone-800">
            <ShoppingBag className="size-5 text-terracotta-500" aria-hidden="true" />
            {headerTitle}
            {count > 0 && step === "cart" && (
              <span className="rounded-full bg-terracotta-100 px-2.5 py-0.5 text-xs font-extrabold text-terracotta-600">
                {count}
              </span>
            )}
          </h2>
          <button
            type="button"
            onClick={handleCloseRequest}
            aria-label={
              step === "checkout" ? "Back to cart" : "Close cart"
            }
            className="grid size-10 place-items-center rounded-full text-stone-500 transition hover:bg-terracotta-50 hover:text-terracotta-600"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        {step === "confirmed" ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
            <span className="grid size-20 place-items-center rounded-full bg-emerald-100 text-emerald-600">
              <Check className="size-9" aria-hidden="true" />
            </span>
            <h3 className="text-lg font-black text-stone-800">
              Order Received! 🎉
            </h3>
            <p className="rounded-full bg-terracotta-50 px-5 py-2.5 font-mono text-lg font-black tracking-widest text-terracotta-600">
              {confirmedOrderCode}
            </p>
            <p className="max-w-72 text-sm font-medium text-stone-500">
              {
                "Your order is saved! Send it on WhatsApp for instant UPI payment & confirmation, or we'll message you shortly."
              }
            </p>
            {confirmedWhatsappUrl && (
              <a
                href={confirmedWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-2 rounded-full bg-[#25D366] px-6 py-3.5 text-sm font-extrabold text-white shadow-md shadow-emerald-200 transition hover:bg-[#1eb856]"
              >
                <MessageCircle className="size-5" aria-hidden="true" />
                Send Order on WhatsApp
              </a>
            )}
            <Link
              href="/track"
              className="inline-flex rounded-full border border-terracotta-200 bg-white px-6 py-3 text-sm font-extrabold text-terracotta-600 transition hover:bg-terracotta-50"
            >
              Track Your Order →
            </Link>
            <button
              type="button"
              onClick={handleDone}
              className="rounded-full px-6 py-2 text-sm font-extrabold text-terracotta-600 transition hover:bg-terracotta-50"
            >
              Done
            </button>
          </div>
        ) : items.length === 0 ? (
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
        ) : step === "checkout" ? (
          <>
            <div className="flex-1 overflow-y-auto px-5 py-5">
              <button
                type="button"
                onClick={() => {
                  setStep("cart");
                  setFieldError(null);
                }}
                className="inline-flex items-center gap-1.5 text-sm font-extrabold text-terracotta-600 transition hover:text-terracotta-700"
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
                Back to Cart
              </button>

              <div className="mt-5 space-y-3.5">
                <div>
                  <label htmlFor="cart-customer-name" className={labelClass}>
                    Customer Name
                  </label>
                  <input
                    id="cart-customer-name"
                    type="text"
                    value={customerName}
                    onChange={(event) => setCustomerName(event.target.value)}
                    placeholder="e.g. Aarav"
                    autoComplete="name"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="cart-customer-phone" className={labelClass}>
                    Phone Number
                  </label>
                  <input
                    id="cart-customer-phone"
                    type="tel"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="e.g. 98765 43210"
                    autoComplete="tel"
                    className={inputClass}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setGiftMode((value) => !value);
                    setFieldError(null);
                  }}
                  aria-pressed={giftMode}
                  className={`flex w-full items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-left transition ${
                    giftMode
                      ? "border-terracotta-500 bg-terracotta-500 text-white shadow-md shadow-terracotta-200"
                      : "border-terracotta-200 bg-terracotta-50 text-terracotta-700 hover:bg-terracotta-100"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Gift className="size-4 shrink-0" aria-hidden="true" />
                    <span>
                      <span className="block text-sm font-extrabold">
                        Deliver to a different address / Sending as a gift?
                      </span>
                      {giftMode && (
                        <span className="block text-[11px] font-semibold opacity-80">
                          Your saved address stays untouched — tap to use it
                          instead
                        </span>
                      )}
                    </span>
                  </span>
                  {giftMode ? (
                    <ChevronDown className="size-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
                  )}
                </button>

                {giftMode ? (
                  <>
                    <div>
                      <label htmlFor="recipient-name" className={labelClass}>
                        Recipient Name
                      </label>
                      <input
                        id="recipient-name"
                        type="text"
                        value={recipientName}
                        onChange={(event) =>
                          setRecipientName(event.target.value)
                        }
                        placeholder="e.g. Priya"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="recipient-phone" className={labelClass}>
                        Recipient Phone
                      </label>
                      <input
                        id="recipient-phone"
                        type="tel"
                        value={recipientPhone}
                        onChange={(event) =>
                          setRecipientPhone(event.target.value)
                        }
                        placeholder="e.g. 98765 43210"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="recipient-pin" className={labelClass}>
                        Delivery Pin Code
                      </label>
                      <input
                        id="recipient-pin"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={recipientPinCode}
                        onChange={(event) =>
                          setRecipientPinCode(
                            event.target.value.replace(/\D/g, "").slice(0, 6),
                          )
                        }
                        placeholder="e.g. 560001"
                        autoComplete="postal-code"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="recipient-address"
                        className={labelClass}
                      >
                        Delivery Street Address
                      </label>
                      <textarea
                        id="recipient-address"
                        value={recipientAddress}
                        onChange={(event) =>
                          setRecipientAddress(event.target.value)
                        }
                        placeholder="House no, street, area, nearby landmark, city, state"
                        rows={3}
                        className={`${inputClass} resize-none`}
                      />
                    </div>
                    <div>
                      <label htmlFor="gift-note" className={labelClass}>
                        Cute Gift Note{" "}
                        <span className="normal-case text-stone-400">
                          (optional)
                        </span>
                      </label>
                      <input
                        id="gift-note"
                        type="text"
                        value={giftNote}
                        onChange={(event) => setGiftNote(event.target.value)}
                        placeholder="e.g. Happy birthday! With love, Aarav"
                        maxLength={200}
                        className={inputClass}
                      />
                    </div>
                  </>
                ) : (
                  <>
                <div>
                  <label htmlFor="cart-delivery-pin" className={labelClass}>
                    6-Digit Pin Code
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
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="cart-delivery-address" className={labelClass}>
                    Full Delivery Address
                  </label>
                  <textarea
                    id="cart-delivery-address"
                    value={address}
                    onChange={(event) => setAddress(event.target.value)}
                    placeholder="House no, street, area, nearby landmark, city, state"
                    autoComplete="street-address"
                    rows={3}
                    required
                    className={`${inputClass} resize-none`}
                  />
                </div>
                  </>
                )}
              </div>

              {fieldError && (
                <p
                  role="alert"
                  className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-xs font-bold text-red-600"
                >
                  {fieldError}
                </p>
              )}

              <div className="mt-5 flex items-center justify-between text-sm font-bold text-espresso/70">
                <span>Items Subtotal</span>
                <span className="text-base font-black text-espresso">
                  {formatINR(total)}
                </span>
              </div>
              <p className="mt-1.5 text-xs font-semibold italic text-espresso/60">
                Shipping Charges: Calculated on WhatsApp based on pin code
                &amp; weight
              </p>
            </div>

            <div className="border-t border-terracotta-100 px-5 py-5">
              <button
                type="button"
                onClick={handlePlaceOrder}
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 py-3.5 text-sm font-extrabold text-white shadow-md shadow-emerald-200 transition hover:bg-[#1eb856] disabled:cursor-wait disabled:opacity-70"
              >
                <MessageCircle className="size-5" aria-hidden="true" />
                {submitting ? "Placing your order…" : "Place Order"}
              </button>

              <p className="mt-3 text-center text-xs font-semibold text-stone-400">
                Your order is saved instantly — then send it on WhatsApp for
                quick UPI confirmation.
              </p>

              <p className="mt-2 text-center text-xs font-bold">
                <Link
                  href="/refund-policy"
                  className="text-terracotta-600 underline-offset-2 hover:underline"
                >
                  Return &amp; Refund Policy
                </Link>
              </p>
            </div>
          </>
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
              <div className="flex items-center justify-between text-sm font-bold text-espresso/70">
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
                onClick={handleProceedToCheckout}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-terracotta-500 px-6 py-3.5 text-sm font-extrabold text-white shadow-md shadow-terracotta-200 transition hover:bg-terracotta-600"
              >
                Proceed to Checkout
              </button>

              <button
                type="button"
                onClick={onClose}
                className="mt-2 w-full rounded-full py-2 text-sm font-extrabold text-terracotta-600 transition hover:bg-terracotta-50"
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
