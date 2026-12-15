"use client";

import React from "react";
import { AppleHomeBanner } from "./AppleHomeBanner";
import { storeConfig } from "@/data/storeConfig";
import { createWhatsAppLink } from "@/utils/whatsapp";

export function AppleOfficialHeroSection() {
  const buyLabel = storeConfig.showPrices ? "Comprar" : "Consultar valor";

  return (
    <section
      aria-label="Destaques Mundo Apple"
      className="flex w-full flex-col gap-3 bg-white pt-0"
    >
      {/* Hero 1: iPhone Lineup (Light #f5f5f7 — Identical to apple.com Hero 1) */}
      <AppleHomeBanner
        image="iphone-family"
        title="iPhone"
        subtitle="Conheça a linha de iPhones mais poderosa de todas."
        primaryLabel="Saiba mais"
        primaryHref="/iphone"
        secondaryLabel="Comprar iPhone"
        secondaryHref="#catalogo"
        secondaryExternal={false}
        hero
        isFirstHero
        objectPosition="object-bottom sm:object-center"
      />

      {/* Hero 2: Editorial Mosaic Banner (Dark Forest Green — Identical to apple.com Hero 2) */}
      <AppleHomeBanner
        image="holiday-green"
        hasSmallImage={false}
        title="Presentes para amar."
        subtitle="Encontre a escolha perfeita na Mundo Apple."
        primaryLabel="Ver ofertas"
        primaryHref="#catalogo"
        dark
        hero
        bottomCopy
        bgColor="#24463b"
        objectPosition="object-center"
      />

      {/* Hero 3: AirPods Pro 3 (Light #f5f5f7 — Identical to apple.com Hero 3) */}
      <AppleHomeBanner
        image="airpods-pro-3"
        title="AirPods Pro 3"
        subtitle="O melhor Cancelamento Ativo de Ruído intra-auricular do mundo."
        primaryLabel="Saiba mais"
        primaryHref="/airpods"
        secondaryLabel={buyLabel}
        secondaryHref={createWhatsAppLink(
          "Olá! Vim pelo site da Mundo Apple Delivery e quero consultar valores e disponibilidade dos AirPods Pro 3."
        )}
        hero
        objectPosition="object-center"
      />
    </section>
  );
}
