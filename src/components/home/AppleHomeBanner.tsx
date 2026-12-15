import React from "react";
import Link from "next/link";
import { createWhatsAppLink } from "@/utils/whatsapp";

interface AppleHomeBannerProps {
  image: string;
  basePath?: string;
  hasSmallImage?: boolean;
  title: string;
  subtitle: string;
  primaryLabel?: string;
  primaryHref: string;
  secondaryLabel?: string;
  secondaryHref?: string;
  secondaryExternal?: boolean;
  dark?: boolean;
  hero?: boolean;
  isFirstHero?: boolean;
  logo?: string;
  logoHeightClass?: string;
  splitCopy?: boolean;
  bottomCopy?: boolean;
  bgColor?: string;
  objectPosition?: string;
}

export function AppleHomeBanner({
  image,
  basePath = "/apple-official/home-2026",
  hasSmallImage = true,
  title,
  subtitle,
  primaryLabel = "Saiba mais",
  primaryHref,
  secondaryLabel,
  secondaryHref,
  secondaryExternal = true,
  dark = false,
  hero = false,
  isFirstHero = false,
  logo,
  logoHeightClass = "h-8 sm:h-[38px]",
  splitCopy = false,
  bottomCopy = false,
  bgColor,
  objectPosition = "object-center",
}: AppleHomeBannerProps) {
  const defaultWhatsapp = createWhatsAppLink(
    `Olá! Vim pelo site da Mundo Apple Delivery e quero consultar valores e disponibilidade de ${title}. Pode me atender?`
  );
  const resolvedSecondaryHref = secondaryHref ?? defaultWhatsapp;
  const HeadingTag = isFirstHero ? "h1" : hero ? "h2" : "h3";

  const surfaceClass = bgColor
    ? ""
    : dark
      ? "bg-black text-[#f5f5f7]"
      : "bg-[#f5f5f7] text-[#1d1d1f]";

  const heightClass = hero
    ? isFirstHero
      ? "h-[580px] sm:h-[660px] lg:h-[710px]"
      : "h-[520px] sm:h-[620px] lg:h-[692px]"
    : "h-[500px] sm:h-[580px]";

  const topPaddingClass = isFirstHero
    ? "pt-[82px] sm:pt-[96px]"
    : hero
      ? "pt-10 sm:pt-12"
      : "pt-10 sm:pt-[52px]";

  const ctaRow = (
    <div className="mt-4 flex flex-wrap items-center justify-center gap-3.5">
      <Link
        href={primaryHref}
        className="inline-flex items-center justify-center rounded-full bg-[#0071e3] px-[21px] py-[10px] text-[15px] font-normal leading-[1.176] tracking-[-0.022em] text-white transition-colors duration-150 hover:bg-[#0077ed] sm:text-[17px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0071e3]"
      >
        {primaryLabel}
      </Link>

      {secondaryLabel &&
        (secondaryExternal ? (
          <a
            href={resolvedSecondaryHref}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center justify-center rounded-full border px-[21px] py-[10px] text-[15px] font-normal leading-[1.176] tracking-[-0.022em] transition-colors duration-150 sm:text-[17px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0071e3] ${
              dark
                ? "border-[#2997ff] text-[#2997ff] hover:border-[#0071e3] hover:bg-[#0071e3] hover:text-white"
                : "border-[#0071e3] text-[#0066cc] hover:bg-[#0071e3] hover:text-white"
            }`}
          >
            {secondaryLabel}
          </a>
        ) : (
          <Link
            href={resolvedSecondaryHref}
            className={`inline-flex items-center justify-center rounded-full border px-[21px] py-[10px] text-[15px] font-normal leading-[1.176] tracking-[-0.022em] transition-colors duration-150 sm:text-[17px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0071e3] ${
              dark
                ? "border-[#2997ff] text-[#2997ff] hover:border-[#0071e3] hover:bg-[#0071e3] hover:text-white"
                : "border-[#0071e3] text-[#0066cc] hover:bg-[#0071e3] hover:text-white"
            }`}
          >
            {secondaryLabel}
          </Link>
        ))}
    </div>
  );

  const headingNode = logo ? (
    <HeadingTag className="flex items-center justify-center">
      <img
        src={`${basePath}/${logo}`}
        alt={title}
        className={`${logoHeightClass} w-auto object-contain`}
      />
    </HeadingTag>
  ) : (
    <HeadingTag
      className={`font-semibold tracking-[-0.025em] ${
        hero
          ? "text-[34px] leading-[1.08] sm:text-[48px] lg:text-[56px] lg:leading-[1.07]"
          : "text-[32px] leading-[1.1] sm:text-[40px] sm:leading-[1.1]"
      }`}
    >
      {title}
    </HeadingTag>
  );

  const subtitleNode = (
    <p
      className={`mt-1.5 max-w-[440px] whitespace-pre-line font-normal ${
        hero
          ? "text-[19px] leading-[1.24] sm:text-[24px] lg:text-[28px] lg:leading-[1.18]"
          : "text-[17px] leading-[1.26] sm:text-[21px] sm:leading-[1.24]"
      }`}
    >
      {subtitle}
    </p>
  );

  return (
    <article
      style={bgColor ? { backgroundColor: bgColor } : undefined}
      className={`relative isolate w-full overflow-hidden text-center ${heightClass} ${surfaceClass}`}
    >
      {/* Clean Flat Studio Photography (Zero 3D) */}
      <picture className="pointer-events-none absolute inset-0 -z-10 block h-full w-full">
        {hasSmallImage && (
          <source
            media="(max-width: 734px)"
            srcSet={`${basePath}/${image}-small.jpg`}
          />
        )}
        <img
          src={`${basePath}/${image}-large.jpg`}
          alt={title}
          loading={isFirstHero ? "eager" : "lazy"}
          fetchPriority={isFirstHero ? "high" : undefined}
          className={`h-full w-full object-cover ${objectPosition}`}
        />
      </picture>

      {splitCopy ? (
        <div className={`relative z-10 mx-auto flex h-full max-w-[680px] flex-col items-center justify-between px-5 pb-9 sm:pb-11 ${topPaddingClass}`}>
          <div>{headingNode}</div>
          <div className="flex flex-col items-center">
            {subtitleNode}
            {ctaRow}
          </div>
        </div>
      ) : bottomCopy ? (
        <div className="relative z-10 mx-auto flex h-full max-w-[680px] flex-col items-center justify-end px-5 pb-10 sm:pb-14">
          {headingNode}
          {subtitleNode}
          {ctaRow}
        </div>
      ) : (
        <div className={`relative z-10 mx-auto flex max-w-[680px] flex-col items-center px-5 ${topPaddingClass}`}>
          {headingNode}
          {subtitleNode}
          {ctaRow}
        </div>
      )}
    </article>
  );
}
