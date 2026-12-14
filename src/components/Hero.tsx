"use client";

import { useEffect, useState } from "react";
import { ArrowDown } from "lucide-react";
import { categories, type Product } from "../data/products";

type HeroProps = {
  products: Product[];
};

type Slide = {
  key: string;
  src: string;
  alt: string;
};

const PLACEHOLDER_IMAGES: Slide[] = [
  {
    key: "placeholder-mug",
    src: "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=900&h=900&fit=crop&auto=format&q=80",
    alt: "Ceramic mug",
  },
  {
    key: "placeholder-plate-set",
    src: "https://images.unsplash.com/photo-1566547332254-4d45f6c7c0b3?w=900&h=900&fit=crop&auto=format&q=80",
    alt: "Ceramic plate and cup set",
  },
  {
    key: "placeholder-bowls",
    src: "https://images.unsplash.com/photo-1598148889342-313d6a2ff285?w=900&h=900&fit=crop&auto=format&q=80",
    alt: "Ceramic bowls",
  },
  {
    key: "placeholder-tea-mug",
    src: "https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=900&h=900&fit=crop&auto=format&q=80",
    alt: "Ceramic tea mug",
  },
];

export default function Hero({ products }: HeroProps) {
  const featuredProducts: Product[] = [];
  for (const category of categories) {
    const product = products.find(
      (item) => item.category === category && item.image,
    );
    if (product && !featuredProducts.includes(product)) {
      featuredProducts.push(product);
    }
  }
  for (const product of products) {
    if (featuredProducts.length >= 4) break;
    if (product.image && !featuredProducts.includes(product)) {
      featuredProducts.push(product);
    }
  }

  const slides: Slide[] = [
    ...featuredProducts.map((product) => ({
      key: product.id,
      src: product.image,
      alt: product.name,
    })),
    ...PLACEHOLDER_IMAGES.filter(
      (placeholder) =>
        !featuredProducts.some((product) => product.image === placeholder.src),
    ),
  ].slice(0, 4);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const activeIndex =
    slides.length > 0 ? Math.min(currentIndex, slides.length - 1) : 0;

  useEffect(() => {
    if (paused || slides.length < 2) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, 3000);
    return () => clearInterval(interval);
  }, [paused, slides.length]);

  return (
    <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 sm:pt-10 lg:px-8">
      <div className="relative grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
        <div
          aria-hidden="true"
          className="absolute -left-20 top-6 size-56 rounded-full bg-terracotta-100/70 blur-3xl"
        />

        <div className="relative">
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-terracotta-600">
            TheCrockeryClub · @thecrockeryclub07
          </p>

          <h1 className="mt-3 font-display text-4xl font-semibold leading-[1.08] tracking-tight text-espresso sm:text-5xl">
            Cute ceramics for your{" "}
            <span className="italic text-terracotta-500">cozy</span> table
            moments.
          </h1>

          <p className="mt-4 max-w-md text-base font-medium leading-relaxed text-espresso/70">
            Handpicked mugs, plates, bowls &amp; salt n pepper sets delivered
            safely across India.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href="#products"
              className="inline-flex items-center gap-2 rounded-full bg-terracotta-500 px-7 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-terracotta-500/25 transition hover:bg-terracotta-600"
            >
              Shop the Collection
              <ArrowDown className="size-4" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[340px] lg:max-w-[400px]">
          <div
            aria-hidden="true"
            className="absolute -inset-3 rotate-2 rounded-3xl bg-terracotta-100"
          />
          <figure
            className="relative aspect-square overflow-hidden rounded-3xl bg-[#FAF6F0] shadow-xl shadow-espresso/10"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
          >
            {slides.map((slide, slideIndex) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={slide.key}
                src={slide.src}
                alt={slide.alt}
                loading={slideIndex === 0 ? "eager" : "lazy"}
                className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-700 ${
                  slideIndex === activeIndex
                    ? "opacity-100"
                    : "pointer-events-none opacity-0"
                }`}
              />
            ))}

            <span className="absolute left-4 top-4 z-10 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3.5 py-2 text-xs font-extrabold text-espresso shadow-md backdrop-blur">
              100% Ceramic
            </span>

            {slides.length > 1 && (
              <div className="absolute bottom-3.5 left-1/2 z-10 flex -translate-x-1/2 gap-1.5">
                {slides.map((slide, dotIndex) => (
                  <button
                    key={slide.key}
                    type="button"
                    onClick={() => setCurrentIndex(dotIndex)}
                    aria-label={`Show featured image ${dotIndex + 1}: ${slide.alt}`}
                    aria-current={dotIndex === activeIndex}
                    className={`h-2.5 rounded-full shadow transition-all duration-300 ${
                      dotIndex === activeIndex
                        ? "w-6 bg-terracotta-500"
                        : "w-2.5 bg-white/80 hover:bg-white"
                    }`}
                  />
                ))}
              </div>
            )}
          </figure>
        </div>
      </div>
    </section>
  );
}
