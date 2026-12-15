"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { createWhatsAppLink } from "@/utils/whatsapp";

interface HighlightSlide {
  id: string;
  badge: string;
  tag: string;
  title: string;
  caption: string;
  ctaLabel: string;
  href: string;
  external?: boolean;
  image: string;
  accentBg: string;
}

const FEATURED_SLIDES: HighlightSlide[] = [
  {
    id: "upgrade",
    badge: "Upgrade",
    tag: "Troca",
    title: "Seu usado vale muito na troca.",
    caption: "Avalie seu iPhone em segundos e use como entrada em um lacrado.",
    ctaLabel: "Simular troca",
    href: "/troca",
    image: "/apple-official/home/iphone-pro-large.jpg",
    accentBg: "#0b0b0d",
  },
  {
    id: "vender",
    badge: "PIX na Hora",
    tag: "Compra",
    title: "Venda seu Apple sem burocracia.",
    caption: "Cotação transparente online e pagamento imediato via PIX na conferência.",
    ctaLabel: "Avaliar aparelho",
    href: "/vender",
    image: "/apple-official/home/proled-large.jpg",
    accentBg: "#0a0a0c",
  },
  {
    id: "entrega",
    badge: "Delivery SP",
    tag: "Entrega Expressa",
    title: "Receba hoje mesmo em São Paulo.",
    caption: "Portador credenciado com retirada simultânea do seu usado na troca.",
    ctaLabel: "Falar no WhatsApp",
    href: createWhatsAppLink(
      "Olá! Quero saber sobre a entrega expressa em São Paulo da Mundo Apple Delivery."
    ),
    external: true,
    image: "/apple-official/home/watch-large.jpg",
    accentBg: "#111114",
  },
  {
    id: "assistencia",
    badge: "Assistência",
    tag: "Suporte Técnico",
    title: "Assistência especializada Apple.",
    caption: "Diagnóstico transparente e manutenção de alta precisão na Santa Ifigênia.",
    ctaLabel: "Ver serviços",
    href: "/servicos",
    image: "/apple-official/home/macbook-large.jpg",
    accentBg: "#0e0e11",
  },
  {
    id: "garantia",
    badge: "Garantia",
    tag: "Procedência",
    title: "1 ano de garantia oficial Apple.",
    caption: "Produtos 100% originais, lacrados de fábrica e com procedência verificada.",
    ctaLabel: "Conhecer garantia",
    href: "/garantia",
    image: "/apple-official/home/duo-large.jpg",
    accentBg: "#1a1a1f",
  },
];

const CATEGORY_CARDS = [
  {
    id: "iphone",
    label: "iPhone",
    subtitle: "Linha completa lacrada",
    href: "/iphone",
    image: "/apple-official/home-2026/iphone-family-small.jpg",
    darkText: true,
  },
  {
    id: "mac",
    label: "MacBook & Mac",
    subtitle: "Chips M4, M5 e M6",
    href: "/mac",
    image: "/apple-official/home-2026/macbook-neo-small.jpg",
    darkText: true,
  },
  {
    id: "ipad",
    label: "iPad",
    subtitle: "Pro, Air, mini e A16",
    href: "/ipad",
    image: "/apple-official/home-2026/ipad-small.jpg",
    darkText: true,
  },
  {
    id: "watch",
    label: "Apple Watch",
    subtitle: "Series 12, Ultra e SE",
    href: "/apple-watch",
    image: "/apple-official/home-2026/watch-s12-small.jpg",
    darkText: false,
  },
  {
    id: "airpods",
    label: "AirPods",
    subtitle: "Pro 3, AirPods 4 e Max",
    href: "/airpods",
    image: "/apple-official/home-2026/airpods-pro-3-small.jpg",
    darkText: true,
  },
  {
    id: "acessorios",
    label: "Acessórios",
    subtitle: "Originais Apple",
    href: "/acessorios",
    image: "/apple-official/home/imac-small.jpg",
    darkText: true,
  },
];

export function AppleShowcaseCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  const nextSlide = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % FEATURED_SLIDES.length);
  }, []);

  const prevSlide = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + FEATURED_SLIDES.length) % FEATURED_SLIDES.length);
  }, []);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(nextSlide, 5500);
    return () => clearInterval(timer);
  }, [isPlaying, nextSlide]);

  const prevIndex = (activeIndex - 1 + FEATURED_SLIDES.length) % FEATURED_SLIDES.length;
  const nextIndex = (activeIndex + 1) % FEATURED_SLIDES.length;
  const activeSlide = FEATURED_SLIDES[activeIndex];

  return (
    <section
      aria-label="Experiência Mundo Apple"
      className="w-full overflow-hidden bg-white pb-12 pt-14 sm:pb-16 sm:pt-20"
    >
      {/* Centered Apple-style Bold Section Headline */}
      <div className="mx-auto max-w-[980px] px-5 text-center">
        <h2 className="text-[32px] font-semibold leading-[1.08] tracking-[-0.025em] text-[#1d1d1f] sm:text-[48px] lg:text-[56px]">
          Experiência Mundo Apple.
        </h2>
      </div>

      {/* Carousel 1: Wide Centerpiece Gallery with Peeking Sides (Apple TV+ Band Layout) */}
      <div className="relative mt-8 w-full sm:mt-10">
        <div className="mx-auto flex items-stretch justify-center gap-3 px-3 sm:px-0">
          {/* Left Peeking Slide (Desktop) */}
          <button
            type="button"
            onClick={prevSlide}
            aria-label={`Ver ${FEATURED_SLIDES[prevIndex].title}`}
            className="relative hidden h-[420px] w-[14%] shrink-0 overflow-hidden bg-[#111] opacity-50 transition-opacity duration-300 hover:opacity-75 lg:block lg:h-[520px]"
          >
            <img
              src={FEATURED_SLIDES[prevIndex].image}
              alt={FEATURED_SLIDES[prevIndex].title}
              className="h-full w-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-black/30" />
          </button>

          {/* Active Centerpiece Slide */}
          <article
            style={{ backgroundColor: activeSlide.accentBg }}
            className="relative h-[400px] w-full max-w-[980px] shrink-0 overflow-hidden sm:h-[480px] lg:h-[520px]"
          >
            <img
              src={activeSlide.image}
              alt={activeSlide.title}
              className="h-full w-full object-cover object-center transition-opacity duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/20" />

            {/* Top-Right Subtle Brand Badge */}
            <div className="absolute right-6 top-6 flex items-center gap-1.5 text-sm font-semibold tracking-tight text-white/95 sm:right-8 sm:top-7 sm:text-base">
              <span>Mundo Apple</span>
              <span className="opacity-70">•</span>
              <span className="font-normal text-white/85">{activeSlide.badge}</span>
            </div>

            {/* Bottom-Left White Pill CTA + Inline Caption (Exact Apple TV+ pattern) */}
            <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-6 text-left sm:flex-row sm:items-end sm:gap-5 sm:p-10">
              {activeSlide.external ? (
                <a
                  href={activeSlide.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-fit shrink-0 items-center justify-center rounded-full bg-white px-6 py-2.5 text-[15px] font-medium text-[#1d1d1f] transition-colors hover:bg-[#f5f5f7]"
                >
                  {activeSlide.ctaLabel}
                </a>
              ) : (
                <Link
                  href={activeSlide.href}
                  className="inline-flex w-fit shrink-0 items-center justify-center rounded-full bg-white px-6 py-2.5 text-[15px] font-medium text-[#1d1d1f] transition-colors hover:bg-[#f5f5f7]"
                >
                  {activeSlide.ctaLabel}
                </Link>
              )}

              <p className="text-[15px] leading-snug text-white sm:text-[18px]">
                <strong className="font-semibold">{activeSlide.tag}</strong>
                <span className="mx-2 opacity-75">•</span>
                <span className="text-white/90">{activeSlide.caption}</span>
              </p>
            </div>

            {/* Prev / Next Overlay Arrows */}
            <button
              type="button"
              onClick={prevSlide}
              aria-label="Slide anterior"
              className="absolute left-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition-colors hover:bg-black/65"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={nextSlide}
              aria-label="Próximo slide"
              className="absolute right-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition-colors hover:bg-black/65"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </article>

          {/* Right Peeking Slide (Desktop) */}
          <button
            type="button"
            onClick={nextSlide}
            aria-label={`Ver ${FEATURED_SLIDES[nextIndex].title}`}
            className="relative hidden h-[420px] w-[14%] shrink-0 overflow-hidden bg-[#111] opacity-50 transition-opacity duration-300 hover:opacity-75 lg:block lg:h-[520px]"
          >
            <img
              src={FEATURED_SLIDES[nextIndex].image}
              alt={FEATURED_SLIDES[nextIndex].title}
              className="h-full w-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-black/30" />
          </button>
        </div>
      </div>

      {/* Carousel 2: Horizontal Category Strip (Exact Apple Services Strip Layout) */}
      <div className="mt-3 w-full">
        <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-3">
          {CATEGORY_CARDS.map((card) => (
            <Link
              key={card.id}
              href={card.href}
              className="group relative h-[220px] w-[300px] shrink-0 snap-start overflow-hidden bg-[#f5f5f7] sm:h-[236px] sm:w-[416px]"
            >
              <img
                src={card.image}
                alt={card.label}
                loading="lazy"
                className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div
                className={`absolute inset-0 ${
                  card.darkText
                    ? "bg-gradient-to-t from-black/65 via-black/15 to-transparent"
                    : "bg-gradient-to-t from-black/75 via-black/20 to-transparent"
                }`}
              />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-5 text-white">
                <div>
                  <p className="text-[17px] font-semibold leading-tight tracking-tight">
                    {card.label}
                  </p>
                  <p className="mt-0.5 text-[13px] text-white/85">{card.subtitle}</p>
                </div>
                <span className="rounded-full bg-white px-4 py-1.5 text-[13px] font-medium text-[#1d1d1f] transition-colors group-hover:bg-[#f5f5f7]">
                  Explorar
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Dot Pagination + Play/Pause Toggle (Exact Apple Controls Bar) */}
      <div className="relative mx-auto mt-5 flex max-w-[1400px] items-center justify-center px-5">
        <div className="flex items-center gap-2" role="tablist" aria-label="Navegação do carrossel">
          {FEATURED_SLIDES.map((slide, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Ir para ${slide.badge}`}
                onClick={() => setActiveIndex(idx)}
                className={`h-2 rounded-full transition-all duration-200 ${
                  isActive ? "w-6 bg-[#1d1d1f]" : "w-2 bg-[#d2d2d7] hover:bg-[#86868b]"
                }`}
              />
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setIsPlaying((prev) => !prev)}
          aria-label={isPlaying ? "Pausar carrossel" : "Reproduzir carrossel"}
          className="absolute right-5 flex h-8 w-8 items-center justify-center rounded-full bg-[#e8e8ed] text-[#1d1d1f] transition-colors hover:bg-[#d2d2d7]"
        >
          {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="ml-0.5 h-3.5 w-3.5" />}
        </button>
      </div>
    </section>
  );
}
