"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";

import { cn } from "@heroui/react";
import { ArrowRight } from "lucide-react";

import { useLoopActive } from "@/shared/motion/hooks";
import { AtButton } from "@/ui/atomic/atoms";

import { MlPromoBannerProps } from "./ml-promo-banner.types";

/**
 * Ilustraciones vegetales al 3-5 % de opacidad (decoración del Figma, nodo 3216:28251).
 * Las ilustraciones derivan muy despacio (18 s, ida y vuelta) solo mientras el banner se ve; la forma
 * verde gira un poco al pasar sobre el banner.
 */
function MainDecoration({ isDrifting }: { isDrifting: boolean }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden select-none sm:block">
      <div className={cn("absolute inset-0", isDrifting && "ofi-drift")}>
        {/* El PNG es 344×1115: el Figma lo recorta (object-cover) a una caja de 144×298. */}
        <div className="absolute left-[-17px] top-[50px] h-[298px] w-[144px] rotate-[179.3deg] -scale-y-100 overflow-hidden opacity-5">
          <Image src="/images/decor/vegetal-7.png" alt="" fill sizes="144px" className="object-cover" />
        </div>
        <Image
          src="/images/decor/flat-3.png"
          alt=""
          width={278}
          height={113}
          className="absolute left-[165px] top-[90px] -rotate-90 opacity-5"
        />
        <Image
          src="/images/decor/vegetal-4.png"
          alt=""
          width={223}
          height={182}
          className="absolute left-[431px] top-[-40px] rotate-[18.1deg] -scale-y-100 opacity-5"
        />
        <Image
          src="/images/decor/flat-2.png"
          alt=""
          width={142}
          height={90}
          className="absolute left-[494px] top-[248px] rotate-[68.22deg] opacity-5"
        />
      </div>
      {/* Forma verde detrás de la imagen, recortada al tercio derecho del banner. */}
      <div className="absolute inset-y-0 right-0 w-[326px] overflow-hidden">
        <Image
          src="/images/decor/banner-blob.svg"
          alt=""
          width={622}
          height={622}
          className={cn(
            "absolute left-[-72px] top-[-164px] max-w-none -rotate-[14.56deg]",
            "motion-safe:transition-[rotate,scale] motion-safe:duration-(--duration-focal) motion-safe:ease-out",
            "motion-safe:group-hover/banner:-rotate-[18.56deg] motion-safe:group-hover/banner:scale-104",
          )}
        />
      </div>
    </div>
  );
}

function SecondaryDecoration({ backgroundSrc }: { backgroundSrc?: string }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 select-none">
      {backgroundSrc ? (
        <Image src={backgroundSrc} alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
      ) : (
        <Image
          src="/images/decor/flat-3.png"
          alt=""
          width={191}
          height={78}
          className="absolute right-[-60px] top-[40px] rotate-[-151.25deg] opacity-5"
        />
      )}
    </div>
  );
}

/** Reacción de la imagen de un banner secundario al pasar o enfocar (entrega de diseño, `.cat`). */
const IMAGE_HOVER = {
  // Botellas: se inclinan desde la base (spring corta, microfeedback).
  tilt: cn(
    "origin-[30%_100%] motion-safe:transition-[translate,rotate] motion-safe:duration-(--duration-focal) motion-safe:ease-spring",
    "motion-safe:group-hover/banner:-translate-y-1 motion-safe:group-hover/banner:-rotate-4",
    "motion-safe:group-focus-within/banner:-translate-y-1 motion-safe:group-focus-within/banner:-rotate-4",
    "motion-safe:group-focus-visible/banner:-translate-y-1 motion-safe:group-focus-visible/banner:-rotate-4",
  ),
  // Caja: crece un poco y gira 1,5°.
  zoom: cn(
    "motion-safe:transition-[scale,rotate] motion-safe:duration-(--duration-focal) motion-safe:ease-out",
    "motion-safe:group-hover/banner:scale-106 motion-safe:group-hover/banner:rotate-[1.5deg]",
    "motion-safe:group-focus-within/banner:scale-106 motion-safe:group-focus-within/banner:rotate-[1.5deg]",
    "motion-safe:group-focus-visible/banner:scale-106 motion-safe:group-focus-visible/banner:rotate-[1.5deg]",
  ),
} as const;

/**
 * Foto a sangre (`imageFit="bleed"`): girar o subir dejaría ver el borde por el lado a sangre. Se escala
 * desde el centro lo justo para cubrir el giro (6 % cubre 2° en una caja de 170 × 148).
 */
const IMAGE_HOVER_BLEED = {
  tilt: cn(
    "motion-safe:transition-[scale,rotate] motion-safe:duration-(--duration-focal) motion-safe:ease-out",
    "motion-safe:group-hover/banner:scale-106 motion-safe:group-hover/banner:-rotate-2",
    "motion-safe:group-focus-within/banner:scale-106 motion-safe:group-focus-within/banner:-rotate-2",
    "motion-safe:group-focus-visible/banner:scale-106 motion-safe:group-focus-visible/banner:-rotate-2",
  ),
  zoom: IMAGE_HOVER.zoom,
} as const;

/** CTA de los banners: píldora `primary` de 184 px (Figma, "Ordenar ahora"). Con `href` es un enlace. */
function PromoCta({
  label,
  href,
  onPress,
  className,
}: {
  label: string;
  href?: string;
  onPress?: () => void;
  className?: string;
}) {
  const ctaClassName = cn("w-[184px] max-w-full", className);
  return href ? (
    <AtButton as={Link} href={href} size="sm" className={ctaClassName}>
      {label}
    </AtButton>
  ) : (
    <AtButton size="sm" className={ctaClassName} onPress={onPress}>
      {label}
    </AtButton>
  );
}

export function MlPromoBanner({
  variant = "main",
  title,
  subtitle,
  imageSrc,
  imageAlt,
  imagePosition,
  headingLevel = 2,
  ctaLabel,
  onCtaPress,
  ctaHref,
  animateEntrance = false,
  imageHover,
  imageFit = "contain",
  backgroundSrc,
  href,
  linkLabel,
  className,
}: MlPromoBannerProps) {
  if (variant === "hero") {
    return (
      <HeroBanner
        title={title}
        subtitle={subtitle}
        imageSrc={imageSrc}
        imageAlt={imageAlt}
        headingLevel={headingLevel}
        ctaLabel={ctaLabel}
        onCtaPress={onCtaPress}
        ctaHref={ctaHref}
        className={className}
      />
    );
  }
  return (
    <PromoBanner
      variant={variant}
      title={title}
      subtitle={subtitle}
      imageSrc={imageSrc}
      imageAlt={imageAlt}
      imagePosition={imagePosition}
      headingLevel={headingLevel}
      ctaLabel={ctaLabel}
      onCtaPress={onCtaPress}
      ctaHref={ctaHref}
      animateEntrance={animateEntrance}
      imageHover={imageHover}
      imageFit={imageFit}
      backgroundSrc={backgroundSrc}
      href={href}
      linkLabel={linkLabel}
      className={className}
    />
  );
}

/**
 * Cabecera de sección (Ordenar): el fondo es la composición ya montada (decoración a la izquierda, croissant y
 * hojas a la derecha) y desde `lg` el banner toma su proporción (2590 × 532) con un tope de 200 px de alto
 * (reducción de escala 2026-12-08). Con el tope, el banner es más ancho que la foto: el PNG se pinta a su alto en
 * dos recortes, la decoración pegada a la izquierda y el croissant pegado a la derecha, y el centro es el mismo color
 * liso del PNG (`surface-sand-hero`). Así no se recorta ni se deforma nada a ningún ancho. Medidas en `cqw` (ancho del banner; referencia del usuario 2026-12-01): el texto empieza
 * al 11,2 %. Por debajo de `lg` la foto taparía el texto: solo queda el fondo `surface-sand` y el título puede
 * partirse en dos líneas.
 */
function HeroBanner({
  title,
  subtitle,
  imageSrc,
  imageAlt,
  headingLevel = 2,
  ctaLabel,
  onCtaPress,
  ctaHref,
  className,
}: Pick<
  MlPromoBannerProps,
  "title" | "subtitle" | "imageSrc" | "imageAlt" | "headingLevel" | "ctaLabel" | "onCtaPress" | "ctaHref" | "className"
>) {
  const Heading = `h${headingLevel}` as const;

  return (
    <section
      className={cn(
        "@container group/banner relative isolate flex w-full items-center overflow-hidden rounded-card bg-surface-sand",
        "lg:aspect-[2590/532] lg:max-h-[200px] lg:bg-surface-sand-hero",
        className,
      )}
    >
      <div className="absolute inset-0 -z-10 hidden lg:block">
        {/* Decoración de la izquierda: los primeros 400 de 2590 px del PNG. */}
        <div className="absolute inset-y-0 left-0 aspect-[400/532] overflow-hidden">
          <Image
            src={imageSrc}
            alt=""
            aria-hidden="true"
            width={2590}
            height={532}
            sizes="(min-width: 1024px) 980px, 1px"
            className="absolute left-0 top-0 h-full w-auto max-w-none"
          />
        </div>
        {/* Croissant y hojas: los últimos 1030 px del PNG (desde x 1560, aún fondo liso). */}
        <div className="absolute inset-y-0 right-0 aspect-[1030/532] overflow-hidden">
          <Image
            src={imageSrc}
            alt={imageAlt}
            width={2590}
            height={532}
            preload
            sizes="(min-width: 1024px) 980px, 1px"
            className={cn(
              "absolute right-0 top-0 h-full w-auto max-w-none",
              // La foto crece un poco al pasar (700 ms), como la del banner del dashboard.
              "origin-right motion-safe:transition-[scale] motion-safe:duration-(--duration-focal) motion-safe:ease-out",
              "motion-safe:group-hover/banner:scale-[1.02]",
            )}
          />
        </div>
      </div>
      <div className="flex max-w-[560px] flex-col items-start px-6 py-8 sm:px-10 lg:max-w-[62%] lg:py-4 lg:pl-[11.2%] lg:pr-0">
        <Heading
          className={cn(
            "text-balance font-display font-black text-brand tracking-[-0.04em]",
            "text-[30px] leading-[34px] md:text-[36px] md:leading-[40px]",
            "lg:whitespace-nowrap lg:text-[clamp(32px,4.15cqw,44px)] lg:leading-[1.05]",
          )}
        >
          {title}
        </Heading>
        {subtitle && (
          <p className="mt-2 text-pretty text-sm font-semibold leading-[21px] text-foreground md:text-base lg:mt-[0.9cqw]">
            {subtitle}
          </p>
        )}
        {ctaLabel && (
          <PromoCta label={ctaLabel} href={ctaHref} onPress={onCtaPress} className="mt-5 lg:mt-[1.9cqw]" />
        )}
      </div>
    </section>
  );
}

function PromoBanner({
  variant = "main",
  title,
  subtitle,
  imageSrc,
  imageAlt,
  imagePosition,
  headingLevel = 2,
  ctaLabel,
  onCtaPress,
  ctaHref,
  animateEntrance = false,
  imageHover,
  imageFit = "contain",
  backgroundSrc,
  href,
  linkLabel,
  className,
}: MlPromoBannerProps) {
  const isMain = variant === "main";
  const imageAtStart = (imagePosition ?? (isMain ? "end" : "start")) === "start";
  const isBleed = !isMain && imageFit === "bleed";
  const imageHoverClass = imageHover && (isBleed ? IMAGE_HOVER_BLEED : IMAGE_HOVER)[imageHover];
  const Heading = `h${headingLevel}` as const;
  const sectionRef = useRef<HTMLElement>(null);
  // Solo el banner principal tiene decoración que deriva: el secundario no observa nada.
  const isDrifting = useLoopActive(sectionRef);

  // Entrada escalonada al cambiar de diapositiva: título 0 ms, subtítulo 80 ms, CTA 160 ms.
  const enter = (delayClass?: string) => (animateEntrance ? cn("ofi-slide-up", delayClass) : undefined);
  const ctaClassName = enter("[animation-delay:160ms]");

  const cta = ctaLabel ? (
    <PromoCta label={ctaLabel} href={ctaHref} onPress={onCtaPress} className={ctaClassName} />
  ) : null;

  // Secundario con `href`: la card entera es un enlace y muestra "Explorar" al pasar o enfocar.
  const isLink = !isMain && Boolean(href);
  const rootClassName = cn(
        "group/banner relative isolate flex w-full items-stretch overflow-hidden rounded-card bg-surface-sand",
        isMain ? "min-h-[240px]" : "min-h-[148px]",
        imageAtStart && "flex-row-reverse",
        // Secundario (categoría): sube 4 px con sombra pasajera. Con movimiento reducido, solo la sombra.
        !isMain &&
          cn(
            "transition-[translate,box-shadow] duration-(--duration-base) ease-out",
            "hover:shadow-lift-card focus-within:shadow-lift-card",
            "motion-safe:hover:-translate-y-1 motion-safe:focus-within:-translate-y-1",
          ),
        isLink &&
          cn(
            "focus-visible:shadow-lift-card motion-safe:focus-visible:-translate-y-1",
            "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
          ),
        className,
      );

  const content = (
    <>
      {isMain ? (
        <MainDecoration isDrifting={isDrifting} />
      ) : (
        <SecondaryDecoration backgroundSrc={backgroundSrc} />
      )}

      <div
        className={cn(
          "relative z-10 flex flex-1 flex-col justify-center",
          isMain ? "gap-3.5 px-6 py-8 md:px-10 md:py-9" : "gap-2 p-5 sm:px-7",
        )}
      >
        <Heading
          className={cn(
            "font-display font-black text-brand",
            isMain
              ? "max-w-[300px] text-[32px] leading-[36px] tracking-[-0.04em] md:text-[40px] md:leading-[44px]"
              : "text-[22px] leading-tight sm:text-[26px]",
            enter(),
          )}
        >
          {title}
        </Heading>
        {subtitle && (
          <p
            className={cn(
              "text-sm font-semibold text-foreground",
              isMain ? "leading-6" : "max-w-[180px] leading-[19px]",
              enter("[animation-delay:80ms]"),
            )}
          >
            {subtitle}
          </p>
        )}
        {isLink ? (
          // El nombre lo da el aria-label del enlace: el texto visible es decorativo.
          <span
            aria-hidden="true"
            className={cn(
              "inline-flex items-center gap-1.5 text-xs font-semibold text-primary opacity-0",
              "transition-[opacity,translate] duration-(--duration-base) ease-out motion-safe:translate-y-1.5",
              "group-hover/banner:translate-y-0 group-hover/banner:opacity-100",
              "group-focus-visible/banner:translate-y-0 group-focus-visible/banner:opacity-100",
            )}
          >
            {ctaLabel ?? "Explorar"}
            <ArrowRight
              className={cn(
                "size-3.5 motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out",
                "motion-safe:group-hover/banner:translate-x-[3px] motion-safe:group-focus-visible/banner:translate-x-[3px]",
              )}
            />
          </span>
        ) : (
          cta
        )}
      </div>

      <div
        className={cn(
          "relative z-10 shrink-0",
          // Sin diseño móvil en Figma: por debajo de sm el banner principal oculta la foto.
          isMain ? "hidden w-1/2 max-w-[500px] sm:block" : "w-[40%] max-w-[170px] sm:w-[45%]",
          // La foto se eleva y gira 1° al pasar sobre el banner principal.
          isMain &&
            cn(
              "motion-safe:transition-[translate,rotate] motion-safe:duration-(--duration-focal) motion-safe:ease-out",
              "motion-safe:group-hover/banner:-translate-y-1.5 motion-safe:group-hover/banner:-rotate-1",
            ),
          !isMain && imageHoverClass,
        )}
      >
        <Image
          src={imageSrc}
          alt={imageAlt}
          fill
          sizes={isMain ? "500px" : "170px"}
          className={cn(
            // Anclada a la derecha: las fotos de producto que llegan como banner traen aire transparente a la
            // izquierda (p. ej. la caja de coffee break, 2:1); con `object-left` se veía el aire y la caja quedaba
            // pequeña o cortada (feedback Gaby, D2).
            isMain && "object-cover object-right",
            !isMain && "object-contain",
            // A sangre: pegada a su lado y abajo (el banner recorta con su radio).
            isBleed && (imageAtStart ? "object-left-bottom" : "object-right-bottom"),
            animateEntrance && "ofi-photo-in",
          )}
        />
      </div>
    </>
  );

  if (isLink && href) {
    return (
      <Link href={href} aria-label={linkLabel ?? `Ver ${title.toLowerCase()}`} className={rootClassName}>
        {content}
      </Link>
    );
  }

  return (
    <section ref={isMain ? sectionRef : undefined} className={rootClassName}>
      {content}
    </section>
  );
}
