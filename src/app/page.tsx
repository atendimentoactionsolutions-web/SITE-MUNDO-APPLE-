import React from "react";
import { getProducts } from "@/lib/data";
import { AppleOfficialHeroSection } from "@/components/home/AppleOfficialHeroSection";
import { AppleOfficialPromoGrid } from "@/components/home/AppleOfficialPromoGrid";
import { AppleShowcaseCarousel } from "@/components/home/AppleShowcaseCarousel";
import { TalesProductCatalog } from "@/components/products/TalesProductCatalog";
import { FAQSection } from "@/components/home/FAQSection";
import { StoreLocationSection } from "@/components/home/StoreLocationSection";

export default async function HomePage() {
  const activeProducts = await getProducts({ condition: "new" });

  return (
    <div className="bg-white">
      {/* 1. Full-Width Hero Stack (3 Heroes Idênticos à apple.com, sem 3D) */}
      <AppleOfficialHeroSection />

      {/* 2. Grade de Destaques em 2 Colunas (3 linhas x 2 colunas idênticas à apple.com) */}
      <AppleOfficialPromoGrid />

      {/* 3. Faixa Branca com Carrossel Editorial + Faixa de Categorias (Estilo Endless Entertainment) */}
      <AppleShowcaseCarousel />

      {/* 4. Catálogo Oficial Interativo (Banco de Dados e Preços em Tempo Real) */}
      <TalesProductCatalog products={activeProducts} />

      {/* 5. Loja Física Santa Ifigênia e Perguntas Frequentes */}
      <StoreLocationSection />
      <div id="faq" className="scroll-mt-16">
        <FAQSection />
      </div>
    </div>
  );
}
