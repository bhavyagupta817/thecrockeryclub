import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Return & Refund Policy — TheCrockeryClub",
  description:
    "Return, refund and exchange policy for The Crockery Club (@thecrockeryclub07) — damaged or incorrect items, change-of-mind returns, refunds, cancellations and ceramic variations.",
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-9">
      <h2 className="font-display text-xl font-semibold tracking-tight text-espresso sm:text-2xl">
        {title}
      </h2>
      <div className="mt-2.5 space-y-3 text-[15px] leading-relaxed text-espresso/75">
        {children}
      </div>
    </section>
  );
}

const paragraphClass = "text-[15px] leading-relaxed text-espresso/75";
const listClass =
  "list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed text-espresso/75 marker:text-terracotta-500";
const linkClass =
  "font-bold text-terracotta-600 underline-offset-2 hover:underline";

export default function RefundPolicyPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-extrabold text-terracotta-600 transition hover:text-terracotta-700"
      >
        ← Back to Store
      </Link>

      <article className="mt-6 rounded-[2rem] border border-espresso/5 bg-white p-6 shadow-sm shadow-espresso/5 sm:p-10">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-espresso sm:text-4xl">
          Return, Refund &amp; Exchange Policy
        </h1>
        <p className="mt-2 font-semibold text-terracotta-600">
          The Crockery Club —{" "}
          <a href="https://www.instagram.com/thecrockeryclub07" className={linkClass}>
            @thecrockeryclub07
          </a>
        </p>

        <p className={`mt-5 ${paragraphClass}`}>
          At The Crockery Club, we carefully pack our ceramic mugs, plates, and
          other crockery products so they can reach you safely. Because ceramic
          products are fragile, please read our return and refund policy before
          placing your order.
        </p>

        <Section title="1. Damaged or Broken Products">
          <p>
            If your product arrives broken, chipped, cracked, or damaged during
            transit, please contact us within 3 days of delivery.
          </p>
          <p>To help us resolve your concern, please share:</p>
          <ul className={listClass}>
            <li>Your order number.</li>
            <li>Clear photos of the damaged product.</li>
            <li>Photos of the outer packaging and shipping label, if available.</li>
            <li>A short description of the issue.</li>
          </ul>
          <p>
            Please retain the product and packaging until we have reviewed your
            request. An unboxing video is helpful but is not the only form of
            evidence we may consider.
          </p>
          <p>
            Once the issue is verified, we will offer an appropriate resolution,
            such as a replacement or refund, without charging you return shipping
            for a verified damaged item.
          </p>
        </Section>

        <Section title="2. Wrong, Defective or Incorrect Products">
          <p>
            If you receive an incorrect product, a product with a manufacturing
            defect, or an item that materially differs from its description,
            please contact us as soon as possible with your order details and
            supporting photos.
          </p>
          <p>
            After reviewing the issue, we will arrange an appropriate
            replacement, refund, or other remedy in accordance with applicable
            consumer-protection laws.
          </p>
        </Section>

        <Section title="3. Change-of-Mind Returns">
          <p>
            As our products are fragile and carefully packed, we do not offer
            routine returns or exchanges for change of mind, incorrect selection
            by the customer, or personal preference.
          </p>
          <p>
            This restriction does not apply to products that are damaged,
            defective, incorrect, materially misdescribed, or otherwise eligible
            for a remedy under applicable law.
          </p>
        </Section>

        <Section title="4. Refunds">
          <p>
            Once your refund request is approved, we will initiate the refund to
            your original payment method, wherever possible.
          </p>
          <p>
            The time taken for the amount to appear in your account may depend on
            your payment provider or bank. We will communicate the refund status
            and any relevant processing details to you.
          </p>
          <p>
            Refunds for verified damaged, defective, or incorrect products will
            be handled in accordance with applicable law.
          </p>
        </Section>

        <Section title="5. Exchanges and Replacements">
          <p>
            We offer replacements for verified damaged, defective, or incorrectly
            delivered products, subject to availability and applicable consumer
            rights.
          </p>
          <p>
            If the same product is unavailable, we will discuss an appropriate
            alternative or refund with you.
          </p>
        </Section>

        <Section title="6. Order Cancellations">
          <p>
            Orders may be cancelled before dispatch by contacting us as soon as
            possible. Once an order has been dispatched, cancellation may no
            longer be possible; however, your rights regarding defective,
            incorrect, or otherwise eligible products remain unaffected.
          </p>
          <p>
            If a cancellation is accepted after payment, any applicable refund
            will be processed in accordance with our refund procedure and
            applicable law.
          </p>
        </Section>

        <Section title="7. Ceramic Product Variations">
          <p>
            Ceramic products may have minor variations in colour, glaze, texture,
            or finish due to the manufacturing process. Such minor variations,
            where accurately represented in the product description and
            photographs, are not necessarily defects.
          </p>
          <p>
            Cracks, chips, structural damage, or significant differences from the
            advertised product should be reported to us for review.
          </p>
        </Section>

        <Section title="8. Return Shipping">
          <p>
            For verified damaged, defective, or incorrectly delivered products,
            The Crockery Club will arrange or cover reasonable return shipping
            where a return is necessary.
          </p>
          <p>
            For any other return that we agree to accept, the applicable shipping
            arrangements and costs will be communicated to the customer in
            advance, subject to applicable law.
          </p>
        </Section>

        <Section title="9. Contact Us">
          <p>
            For return, replacement, cancellation, or refund assistance, please
            contact:
          </p>
          <ul className={listClass}>
            <li>
              <strong className="font-bold text-espresso">Brand:</strong> The
              Crockery Club
            </li>
            <li>
              <strong className="font-bold text-espresso">Instagram:</strong>{" "}
              <a
                href="https://www.instagram.com/thecrockeryclub07"
                target="_blank"
                rel="noopener noreferrer"
                className={linkClass}
              >
                @thecrockeryclub07
              </a>
            </li>
            <li>
              <strong className="font-bold text-espresso">WhatsApp:</strong>{" "}
              <a
                href="https://wa.me/919211889732"
                target="_blank"
                rel="noopener noreferrer"
                className={linkClass}
              >
                +91 9211889732
              </a>
            </li>
          </ul>
        </Section>

        <div className="mt-9 space-y-3 border-t border-espresso/10 pt-6">
          <p className={paragraphClass}>
            Please include your order number in every request so that we can
            assist you efficiently.
          </p>
          <p className={paragraphClass}>
            We reserve the right to review each request fairly and resolve it in
            accordance with this policy and applicable consumer-protection laws.
          </p>
          <p className="font-display text-lg font-semibold text-espresso">
            Thank you for shopping with The Crockery Club!
          </p>
        </div>
      </article>
    </main>
  );
}
