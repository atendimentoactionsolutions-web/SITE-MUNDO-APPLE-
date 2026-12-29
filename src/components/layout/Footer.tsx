import React from "react";
import Link from "next/link";
import { storeConfig } from "@/data/storeConfig";
import { getWhatsAppGeneralUrl } from "@/utils/whatsapp";

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#f5f5f7] text-[#6e6e73] text-[12px] leading-[1.33337] tracking-[-0.01em]">
      <div className="mx-auto max-w-[980px] px-5 pb-6 pt-5">
        {/* 1. Footnotes Region (Exact Apple.com style) */}
        <section
          aria-label="Notas de rodapé"
          className="space-y-2.5 border-b border-[#d2d2d7] pb-5 text-[12px] leading-[1.45] text-[#6e6e73]"
        >
          <p>
            {storeConfig.showPrices
              ? "1. Os valores exibidos no catálogo são atualizados diariamente e podem variar conforme disponibilidade de estoque, cor e capacidade. Valores à vista no PIX com desconto já aplicado; parcelamento disponível em até 18x no cartão de crédito."
              : "1. Valores e condições de pagamento (à vista no PIX com desconto ou parcelamento em até 18x no cartão de crédito) disponíveis sob consulta conforme disponibilidade de estoque, cor e capacidade."}
          </p>
          <p>
            2. A avaliação online de aparelhos usados para venda ou troca (Upgrade) é uma estimativa
            baseada nas informações declaradas. O valor final é confirmado após conferência técnica
            presencial em nossa loja física ou via portador credenciado em São Paulo.
          </p>
          <p>
            Todos os aparelhos novos vendidos pela {storeConfig.name} são originais, lacrados de
            fábrica e contam com 1 ano de garantia oficial Apple.
          </p>
        </section>

        {/* 2. Multi-Column Apple Directory (5 Columns, Real Store Links) */}
        <nav
          aria-label="Diretório Mundo Apple Delivery"
          className="grid grid-cols-2 gap-x-6 gap-y-7 py-6 sm:grid-cols-3 lg:grid-cols-5"
        >
          {/* Col 1: Comprar e Conhecer */}
          <div>
            <h3 className="mb-2.5 text-[12px] font-semibold text-[#1d1d1f]">
              Comprar e Conhecer
            </h3>
            <ul className="space-y-2 text-[#424245]">
              <li>
                <Link href="/#catalogo" className="hover:underline">
                  Catálogo Completo
                </Link>
              </li>
              <li>
                <Link href="/iphone" className="hover:underline">
                  iPhone
                </Link>
              </li>
              <li>
                <Link href="/mac" className="hover:underline">
                  MacBook &amp; Mac
                </Link>
              </li>
              <li>
                <Link href="/ipad" className="hover:underline">
                  iPad
                </Link>
              </li>
              <li>
                <Link href="/apple-watch" className="hover:underline">
                  Apple Watch
                </Link>
              </li>
              <li>
                <Link href="/airpods" className="hover:underline">
                  AirPods
                </Link>
              </li>
              <li>
                <Link href="/acessorios" className="hover:underline">
                  Acessórios
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 2: Venda e Troca */}
          <div>
            <h3 className="mb-2.5 text-[12px] font-semibold text-[#1d1d1f]">
              Venda e Troca
            </h3>
            <ul className="space-y-2 text-[#424245]">
              <li>
                <Link href="/troca" className="hover:underline">
                  Simular Upgrade (Troca)
                </Link>
              </li>
              <li>
                <Link href="/vender" className="hover:underline">
                  Vender meu Apple (PIX)
                </Link>
              </li>
              <li>
                <Link href="/garantia" className="hover:underline">
                  Garantia e Procedência
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="hover:underline">
                  Perguntas Frequentes
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Mundo Apple Loja */}
          <div>
            <h3 className="mb-2.5 text-[12px] font-semibold text-[#1d1d1f]">
              Mundo Apple
            </h3>
            <ul className="space-y-2 text-[#424245]">
              <li>
                <Link href="/sobre" className="hover:underline">
                  Sobre a Loja
                </Link>
              </li>
              <li>
                <Link href="/servicos" className="hover:underline">
                  Assistência Técnica
                </Link>
              </li>
              <li>
                <Link href="/contato" className="hover:underline">
                  Localização Santa Ifigênia
                </Link>
              </li>
              <li>
                <a
                  href={storeConfig.address.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline"
                >
                  Como chegar no Maps
                </a>
              </li>
            </ul>
          </div>

          {/* Col 4: Atendimento */}
          <div>
            <h3 className="mb-2.5 text-[12px] font-semibold text-[#1d1d1f]">
              Atendimento
            </h3>
            <ul className="space-y-2 text-[#424245]">
              <li>
                <a
                  href={getWhatsAppGeneralUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline"
                >
                  WhatsApp {storeConfig.contact.whatsappFormatted}
                </a>
              </li>
              <li>
                <a
                  href={storeConfig.contact.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline"
                >
                  Instagram {storeConfig.contact.instagramHandle}
                </a>
              </li>
              <li>
                <span className="text-[#6e6e73]">{storeConfig.openingHours.weekdays}</span>
              </li>
              <li>
                <span className="text-[#6e6e73]">{storeConfig.openingHours.saturday}</span>
              </li>
            </ul>
          </div>

          {/* Col 5: Avaliações e Acesso */}
          <div>
            <h3 className="mb-2.5 text-[12px] font-semibold text-[#1d1d1f]">
              Confiança
            </h3>
            <ul className="space-y-2 text-[#424245]">
              <li>
                <span className="text-[#1d1d1f] font-medium">
                  ★ {storeConfig.socialProof.googleRating} no Google
                </span>
              </li>
              <li>
                <span className="text-[#6e6e73]">
                  {storeConfig.socialProof.googleReviewsLabel}
                </span>
              </li>
              <li>
                <Link href="/admin/login" className="hover:underline">
                  Painel Administrativo
                </Link>
              </li>
            </ul>
          </div>
        </nav>

        {/* 3. Bottom Contact & Legal Bar (Exact Apple.com footer bar) */}
        <section className="pt-2">
          <p className="border-b border-[#d2d2d7] pb-3.5 text-[#6e6e73]">
            Outras formas de comprar:{" "}
            <a
              href={storeConfig.address.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#0066cc] underline"
            >
              Visite nossa loja na Rua Santa Ifigênia, 361 – Loja 24
            </a>{" "}
            ou chame no{" "}
            <a
              href={getWhatsAppGeneralUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#0066cc] underline"
            >
              WhatsApp {storeConfig.contact.whatsappFormatted}
            </a>
            .
          </p>

          <div className="flex flex-col justify-between gap-2 pt-3.5 text-[#6e6e73] sm:flex-row sm:items-center">
            <p>
              Copyright © {new Date().getFullYear()} {storeConfig.name}. Todos os direitos
              reservados.
            </p>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[#424245]">
              <Link href="/garantia" className="hover:underline">
                Garantia
              </Link>
              <span className="text-[#d2d2d7]">|</span>
              <Link href="/sobre" className="hover:underline">
                Sobre
              </Link>
              <span className="text-[#d2d2d7]">|</span>
              <Link href="/contato" className="hover:underline">
                Contato
              </Link>
              <span className="text-[#d2d2d7]">|</span>
              <Link href="/admin/login" className="hover:underline">
                Painel ADM
              </Link>
            </div>
            <span className="text-[#424245]">Brasil (Português)</span>
          </div>
        </section>
      </div>
    </footer>
  );
};
