"use client";

import Link from "next/link";

import { cn } from "@heroui/react";

import { AtButton, AtSkeleton } from "@/ui/atomic/atoms";

import { MlGreetingCardProps } from "./ml-greeting-card.types";

/**
 * Card de saludo del Dashboard (Figma 3216:28308): "Hola" + nombre en Playfair `accent` + pregunta + CTA.
 * El nombre va en `accent` a 20 px negrita (≥ 18,66 px negrita: texto grande), así que 4,0:1 sobre blanco cumple AA.
 */
export function MlGreetingCard({
  name,
  greeting = "Hola",
  prompt = "¿Qué quieres pedir hoy?",
  ctaLabel = "Hacer pedido",
  ctaHref,
  onCtaPress,
  ctaTourId,
  isLoading = false,
  headingLevel = 2,
  className,
}: MlGreetingCardProps) {
  const Heading = `h${headingLevel}` as const;

  return (
    <section
      aria-busy={isLoading || undefined}
      className={cn("flex flex-col gap-3.5 rounded-card bg-content1 px-[22px] py-[14px]", className)}
    >
      <div className="flex flex-col">
        <Heading className="flex flex-col">
          <span className="text-lg font-bold leading-[22px] text-foreground">{greeting}</span>
          {isLoading ? (
            <>
              <span className="sr-only">Cargando tu nombre</span>
              <AtSkeleton className="my-1 h-5 w-40 rounded-full" />
            </>
          ) : (
            <span className="font-display text-xl font-bold leading-7 text-accent">{name}</span>
          )}
        </Heading>
        <p className="text-[15px] font-medium leading-[26px] text-muted">{prompt}</p>
      </div>

      {ctaHref ? (
        <AtButton as={Link} href={ctaHref} size="sm" fullWidth data-tour={ctaTourId}>
          {ctaLabel}
        </AtButton>
      ) : (
        <AtButton size="sm" fullWidth onPress={onCtaPress} data-tour={ctaTourId}>
          {ctaLabel}
        </AtButton>
      )}
    </section>
  );
}
