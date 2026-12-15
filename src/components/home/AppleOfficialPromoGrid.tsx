import React from "react";
import { AppleHomeBanner } from "./AppleHomeBanner";
import { storeConfig } from "@/data/storeConfig";
import { createWhatsAppLink } from "@/utils/whatsapp";

export function AppleOfficialPromoGrid() {
  const buyLabel = storeConfig.showPrices ? "Comprar" : "Consultar valor";

  return (
    <section
      aria-label="Conheça os produtos Apple"
      className="grid w-full grid-cols-1 gap-3 bg-white py-3 md:grid-cols-2 md:px-3"
    >
      {/* Row 1 Left: iPad (Light #f5f5f7) */}
      <AppleHomeBanner
        image="ipad"
        title="iPad"
        subtitle={"Agora com a velocidade do chip A16\ne o dobro de armazenamento inicial."}
        primaryLabel="Saiba mais"
        primaryHref="/ipad"
        secondaryLabel={buyLabel}
        secondaryHref={createWhatsAppLink(
          "Olá! Vim pelo site da Mundo Apple Delivery e quero consultar valores e disponibilidade do iPad."
        )}
      />

      {/* Row 1 Right: Apple Watch Series 12 (Dark #000000 — Split Layout) */}
      <AppleHomeBanner
        image="watch-s12"
        title="Apple Watch Series 12"
        logo="watch-s12-logo.png"
        logoHeightClass="h-[32px] sm:h-[38px]"
        subtitle={"O sensor de batimentos cardíacos\nmais preciso em um relógio."}
        primaryLabel="Saiba mais"
        primaryHref="/apple-watch"
        secondaryLabel={buyLabel}
        secondaryHref={createWhatsAppLink(
          "Olá! Vim pelo site da Mundo Apple Delivery e quero consultar valores e disponibilidade do Apple Watch Series 12."
        )}
        dark
        splitCopy
      />

      {/* Row 2 Left: MacBook Neo (Light #f5f5f7) */}
      <AppleHomeBanner
        image="macbook-neo"
        title="MacBook Neo"
        subtitle="Mac surpreendente. Preço irresistível."
        primaryLabel="Saiba mais"
        primaryHref="/mac"
        secondaryLabel={buyLabel}
        secondaryHref={createWhatsAppLink(
          "Olá! Vim pelo site da Mundo Apple Delivery e quero consultar valores e disponibilidade do MacBook Neo."
        )}
      />

      {/* Row 2 Right: MacBook Pro (Dark #000000 — Real Store Category) */}
      <AppleHomeBanner
        image="macbook"
        basePath="/apple-official/home"
        title="MacBook Pro"
        subtitle="Superpotência com chip M5 e M6. Lacrado com garantia."
        primaryLabel="Saiba mais"
        primaryHref="/mac"
        secondaryLabel={buyLabel}
        secondaryHref={createWhatsAppLink(
          "Olá! Vim pelo site da Mundo Apple Delivery e quero consultar valores e disponibilidade do MacBook Pro."
        )}
        dark
      />

      {/* Row 3 Left: Apple Upgrade -> Real /troca Simulator (Single Primary Pill) */}
      <AppleHomeBanner
        image="upgrade"
        title="Apple Upgrade"
        logo="upgrade-logo.png"
        logoHeightClass="h-[32px] sm:h-[38px]"
        subtitle="Use seu iPhone usado na troca e saia de novo hoje."
        primaryLabel="Simular troca"
        primaryHref="/troca"
      />

      {/* Row 3 Right: Parcelamento & PIX -> Real /garantia + WhatsApp */}
      <AppleHomeBanner
        image="card"
        title="Parcelamento"
        subtitle={"Pague à vista no PIX com desconto\nou em até 18x no cartão."}
        primaryLabel="Saiba mais"
        primaryHref="/garantia"
        secondaryLabel="Simular agora"
        secondaryHref={createWhatsAppLink(
          "Olá! Quero simular o parcelamento em até 18x ou valor no PIX de um aparelho Apple."
        )}
      />
    </section>
  );
}
