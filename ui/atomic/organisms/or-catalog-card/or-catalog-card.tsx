import Image from "next/image";
import Link from "next/link";

import { cn } from "@heroui/react";
import { Plus } from "lucide-react";

import { AtTooltip } from "@/ui/atomic/atoms";

import { OrCatalogCardProps } from "./or-catalog-card.types";

/**
 * Card de surtido del catálogo (Ordenar, Figma 3067:17606): imagen sobre `surface-sand` con badges
 * ("POPULAR" en `highlight`, "EN OFERTA", ambos en mayúsculas), nombre Inter Bold 16, descripción, rango de precio y botón "+"
 * que abre la ficha. El "+" es el único enlace (un solo tab por card) y se estira a toda la card con `after:`
 * para que cualquier clic la abra. Con `onAdd` (T-51), el "+" abre la compra rápida y el enlace estirado es el nombre. Hover: sube 6 px con sombra pasajera, como `OrProductCard`.
 */
export function OrCatalogCard({
  name,
  description,
  imageSrc,
  imageAlt,
  priceLabel,
  href,
  linkLabel,
  actionTooltip = "Añadir al carrito",
  onAdd,
  addLabel,
  isFeatured = false,
  isOnSale = false,
  headingLevel = 3,
  preloadImage = false,
  className,
}: OrCatalogCardProps) {
  const Heading = `h${headingLevel}` as const;

  return (
    <article
      className={cn(
        "group relative flex flex-col gap-3 rounded-card bg-content1 p-3 pb-4",
        "transition-[translate,box-shadow] duration-(--duration-base) ease-out",
        "hover:shadow-lift-card focus-within:shadow-lift-card",
        "motion-safe:hover:-translate-y-1.5 motion-safe:focus-within:-translate-y-1.5",
        className,
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-control bg-surface-sand">
        <Image
          src={imageSrc}
          alt={imageAlt}
          fill
          preload={preloadImage}
          sizes="(min-width: 1280px) 340px, (min-width: 640px) 45vw, 92vw"
          className={cn(
            // Sin padding ni sombra: las fotos de surtido traen su fondo (como en el Figma) y llenan la caja.
            "object-contain",
            "motion-safe:transition-[scale,translate] motion-safe:duration-(--duration-slow) motion-safe:ease-out",
            "motion-safe:group-hover:-translate-y-1 motion-safe:group-hover:scale-105",
            "motion-safe:group-focus-within:-translate-y-1 motion-safe:group-focus-within:scale-105",
          )}
        />
        {(isFeatured || isOnSale) && (
          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            {isFeatured && (
              <span className="inline-flex h-[26px] items-center rounded-full bg-highlight px-3 text-xs font-medium uppercase tracking-[0.08em] text-foreground">
                Popular
              </span>
            )}
            {isOnSale && (
              <span className="inline-flex h-[34px] items-center rounded-full bg-content1 px-4 text-[13px] font-semibold uppercase tracking-[0.08em] text-accent">
                En oferta
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex items-start gap-3 px-1">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <Heading className="line-clamp-2 text-balance text-base font-bold leading-5 text-foreground">
            {onAdd ? (
              // Con `onAdd`, el nombre es el enlace a la ficha y se estira a toda la card (foto incluida); el "+"
              // queda encima (`z-[1]`) y abre la compra rápida. Sin transform al pulsar (ver tech-rules/atomic).
              <Link
                href={href}
                aria-label={linkLabel}
                className={cn(
                  "rounded-sm outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
                  "after:absolute after:inset-0 after:rounded-card after:content-['']",
                )}
              >
                {name}
              </Link>
            ) : (
              name
            )}
          </Heading>
          {description && <p className="line-clamp-2 text-xs leading-[18px] text-foreground">{description}</p>}
          {priceLabel && <p className="mt-1 text-sm font-bold tabular-nums text-primary">{priceLabel}</p>}
        </div>
        {onAdd ? (
          <button
            type="button"
            onClick={onAdd}
            aria-label={addLabel ?? `Añadir ${name} al carrito`}
            aria-haspopup="dialog"
            className={cn(
              "relative z-[1] flex size-10 shrink-0 items-center justify-center rounded-[6px] bg-primary text-primary-foreground",
              "transition-[background-color,scale] duration-(--duration-instant) ease-out",
              "group-hover:bg-brand active:scale-95",
              "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
            )}
          >
            <AtTooltip content={actionTooltip} placement="top" offset={10}>
              <span className="flex size-full items-center justify-center">
                <Plus aria-hidden="true" className="size-5" strokeWidth={2.25} />
              </span>
            </AtTooltip>
          </button>
        ) : (
          <Link
          href={href}
          aria-label={linkLabel ?? `Ver ${name}`}
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-[6px] bg-primary text-primary-foreground",
            "transition-[background-color,scale] duration-(--duration-instant) ease-out",
            // Encoge solo al pulsar el icono: con `active:` el `scale` también saltaba al pulsar el `after:`, el enlace
            // pasaba a ser su bloque contenedor, el `after:` se encogía al botón y el clic fuera del "+" no navegaba.
            "group-hover:bg-brand has-[span:active]:scale-95",
            "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
            // Toda la card es zona de clic del enlace.
            "after:absolute after:inset-0 after:rounded-card after:content-['']",
          )}
        >
            {/*
            El tooltip cuelga del icono (no del enlace): el enlace se estira a toda la card con `after:` y, si fuera
            el disparador, saldría al pasar por cualquier parte de la card.
          */}
            <AtTooltip content={actionTooltip} placement="top" offset={10}>
              <span className="relative z-[1] flex size-full items-center justify-center">
                <Plus aria-hidden="true" className="size-5" strokeWidth={2.25} />
              </span>
            </AtTooltip>
          </Link>
        )}
      </div>
    </article>
  );
}
