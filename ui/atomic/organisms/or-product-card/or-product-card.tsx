"use client";

import Image from "next/image";
import Link from "next/link";

import { cn } from "@heroui/react";

import { AtButton } from "@/ui/atomic/atoms";
import { MlQuantityStepper } from "@/ui/atomic/molecules";

import { OrProductCardProps } from "./or-product-card.types";

/** Cómo se pinta cada tipo de imagen sobre el fondo `surface-sand` de la card. */
const IMAGE_CLASS = {
  cutout: "object-contain drop-shadow-product",
  plate: "object-contain",
  photo: "object-cover",
} as const;

export function OrProductCard({
  title,
  description,
  imageSrc,
  imageAlt,
  imageKind = "cutout",
  headingLevel = 3,
  quantity = 1,
  onQuantityChange,
  minQuantity,
  maxQuantity,
  quantityLabel,
  ctaLabel = "Ordenar ahora",
  onCtaPress,
  ctaHref,
  ctaOpensDialog = false,
  isCtaLoading,
  isHovered = false,
  className,
}: OrProductCardProps) {
  const Heading = `h${headingLevel}` as const;

  return (
    <article
      data-hover={isHovered || undefined}
      className={cn(
        "group flex w-[295px] max-w-full flex-col gap-3 rounded-card bg-content1 p-3 pb-4",
        // Hover: sube 6 px con una sombra pasajera (en reposo, sin sombra). Con movimiento reducido, solo la sombra.
        "transition-[translate,box-shadow] duration-(--duration-base) ease-out",
        "hover:shadow-lift-card data-[hover=true]:shadow-lift-card",
        "motion-safe:hover:-translate-y-1.5 motion-safe:data-[hover=true]:-translate-y-1.5",
        className,
      )}
    >
      <div className="relative flex h-40 items-center justify-center overflow-hidden rounded-control bg-surface-sand">
        <div
          className={cn(
            imageKind === "photo" ? "absolute inset-0" : "relative h-[137px] w-[200px] max-w-[88%]",
            "motion-safe:transition-transform motion-safe:duration-(--duration-slow) motion-safe:ease-out",
            "motion-safe:group-hover:-translate-y-1 motion-safe:group-hover:scale-105",
            "motion-safe:group-data-[hover=true]:-translate-y-1 motion-safe:group-data-[hover=true]:scale-105",
          )}
        >
          <Image
            src={imageSrc}
            alt={imageAlt}
            fill
            sizes={imageKind === "photo" ? "295px" : "200px"}
            className={IMAGE_CLASS[imageKind]}
          />
        </div>
      </div>

      {/*
       * Título y descripción: máximo 2 líneas con "…" y siempre la altura de 2, para que en una fila de cards
       * los textos empiecen a la misma altura y los botones (empujados abajo) queden alineados. El texto
       * completo va en el `title` (tooltip nativo).
       */}
      <div className="flex flex-1 flex-col gap-3 px-[14px]">
        <Heading
          title={title}
          className="line-clamp-2 min-h-11 text-center text-[17px] font-bold leading-[22px] text-foreground"
        >
          {title}
        </Heading>
        {description && (
          <p title={description} className="line-clamp-2 min-h-10 text-center text-xs leading-5 text-foreground">
            {description}
          </p>
        )}
        <div className="mt-auto flex flex-col gap-[7px]">
          {onQuantityChange && (
            <MlQuantityStepper
              value={quantity}
              onChange={onQuantityChange}
              min={minQuantity}
              max={maxQuantity}
              label={quantityLabel ?? `cantidad de ${title}`}
            />
          )}
          {ctaHref ? (
            <AtButton as={Link} href={ctaHref} fullWidth>
              {ctaLabel}
            </AtButton>
          ) : (
            <AtButton
              fullWidth
              onPress={onCtaPress}
              isLoading={isCtaLoading}
              aria-haspopup={ctaOpensDialog ? "dialog" : undefined}
            >
              {ctaLabel}
            </AtButton>
          )}
        </div>
      </div>
    </article>
  );
}
