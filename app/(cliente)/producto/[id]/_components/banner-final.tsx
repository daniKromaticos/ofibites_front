"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";

import { cn } from "@heroui/react";

import { useLoopActive } from "@/shared/motion/hooks";
import { AtButton } from "@/ui/atomic";

import { RUTA_ORDENAR } from "../../../_navegacion";

/**
 * Banner "Coffee Break Box premium" al pie de la ficha (Figma 3163:3106, 1295 × 266): fondo `brand-soft`, texto
 * centrado y tres fotos decorativas colocadas como en el Figma (antes era un PNG compuesto con `object-cover`, que
 * recortaba las cajas según el ancho). Los PNG son exports @2x de cada capa: van a la mitad de su tamaño y su
 * posición sale de calcarlos sobre el render del banner (error medio < 13/765 por píxel).
 * - Lunch ("Rectangle 12655"): abajo a la izquierda; la caja sangra por la izquierda y el bol toca el borde inferior.
 * - Panecillos ("image 216"): cuelgan del borde superior entre x 231 y 441.
 * - Bollería ("image 223"): arriba a la derecha, girada 26,83°; la tapa sangra por arriba y por la derecha.
 * Las máscaras del Figma (210 × 113 de los panecillos, de x 1020 al borde de la bollería) coinciden con el borde de
 * la foto y solo cortaban la sombra: aquí no están (dejaban un corte recto visible en la sombra); recorta el banner.
 *
 * Las medidas van en "px del Figma" multiplicados por `--u` (≤ 1px), que encoge la decoración cuando el banner
 * (`@container`) es más estrecho que el del Figma para que no llegue al texto (331 px centrados + 24 de aire):
 * `--u` cabe en los 275 px de la bollería y `--u-p` en los 441 de los panecillos, que se ocultan en banners de
 * menos de 840 px. Por debajo de `md` las fotos taparían el texto: solo queda el fondo.
 *
 * Movimiento, como la decoración del banner principal del Dashboard: las fotos derivan muy despacio (`ofi-drift`,
 * 18 s ida y vuelta) solo mientras el banner se ve, y crecen un poco al pasar sobre él. Las tres rebasan su borde,
 * así que la deriva no abre franjas vacías. Con movimiento reducido, quietas.
 */
export function BannerFinal() {
  const sectionRef = useRef<HTMLElement>(null);
  const isDrifting = useLoopActive(sectionRef);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="ficha-banner"
      className="@container group/banner relative isolate flex min-h-[200px] items-center justify-center overflow-hidden rounded-card bg-brand-soft px-6 py-10"
    >
      <div
        aria-hidden="true"
        className={cn(
          "absolute inset-0 -z-10 hidden md:block",
          "[--u:min(1px,calc((50cqw-190px)/275))] [--u-p:min(1px,calc((50cqw-190px)/441))]",
        )}
      >
        <div className={cn("absolute inset-0", isDrifting && "ofi-drift")}>
          <div
            className={cn(
              "absolute inset-0",
              "motion-safe:transition-[scale] motion-safe:duration-(--duration-focal) motion-safe:ease-out",
              "motion-safe:group-hover/banner:scale-103",
            )}
          >
            {/* Lunch: el PNG (690 × 442) a 345 × 221 en (-74.5, 76.5) del Figma, anclado abajo. */}
            <div className="absolute bottom-[calc(var(--u)*-31.5)] left-[calc(var(--u)*-74.5)] h-[calc(var(--u)*221)] w-[calc(var(--u)*345)]">
              <Image
                src="/images/banners/ficha-final-lunch.png"
                alt=""
                fill
                sizes="345px"
                className="object-contain drop-shadow-[0_4px_7.5px_rgb(0_0_0/0.25)]"
              />
            </div>

            {/* Panecillos: el PNG (486 × 633) a 243 × 316.5 en (203.5, -182). */}
            <div className="absolute left-[calc(var(--u-p)*203.5)] top-[calc(var(--u-p)*-182)] hidden h-[calc(var(--u-p)*316.5)] w-[calc(var(--u-p)*243)] @min-[840px]:block">
              <Image
                src="/images/banners/ficha-final-panecillos.png"
                alt=""
                fill
                sizes="243px"
                className="object-contain drop-shadow-[0_10px_11.2px_rgb(0_0_0/0.25)]"
              />
            </div>

            {/* Bollería: el PNG (978 × 866) a 489 × 433, con la esquina superior izquierda en
                (919.5, -44) (su lado derecho, 113.5 más allá del borde) y girado -26.83° sobre esa
                esquina (rotation -0.4682 rad). */}
            <div
              className={cn(
                "absolute right-[calc(var(--u)*-113.5)] top-[calc(var(--u)*-44)]",
                "h-[calc(var(--u)*433)] w-[calc(var(--u)*489)] origin-top-left -rotate-[26.83deg]",
              )}
            >
              <Image
                src="/images/banners/ficha-final-bolleria.png"
                alt=""
                fill
                sizes="489px"
                className="object-contain drop-shadow-[0_4px_20.3px_rgb(0_0_0/0.25)]"
              />
            </div>
          </div>
        </div>
      </div>
      <div className="flex w-full max-w-[331px] flex-col items-center gap-[17px] text-center">
        <h2
          id="ficha-banner"
          className="text-balance font-display text-[30px] font-black leading-[1] tracking-[-0.04em] text-brand sm:text-[34px]"
        >
          Coffee Break Box premium
        </h2>
        <p className="text-pretty text-[13px] font-semibold leading-[17px] text-foreground">
          Elige la combinación ideal para las reuniones, eventos y pausas de tu equipo.
        </p>
        <AtButton
          as={Link}
          href={RUTA_ORDENAR}
          size="md"
          className="w-full"
        >
          Ordenar ahora
        </AtButton>
      </div>
    </section>
  );
}
