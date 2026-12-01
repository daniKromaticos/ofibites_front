"use client";

import { KeyboardEvent, useRef, useState } from "react";
import Image from "next/image";

import { cn } from "@heroui/react";
import { AnimatePresence, motion } from "framer-motion";

import { duration, ease } from "@/shared/motion";

import { MlProductGalleryProps } from "./ml-product-gallery.types";

const PREV_KEYS = new Set(["ArrowUp", "ArrowLeft"]);
const NEXT_KEYS = new Set(["ArrowDown", "ArrowRight"]);

/**
 * Trae la miniatura a la vista desplazando **solo** su contenedor. `scrollIntoView` (y `focus()` sin
 * `preventScroll`) desplaza también la página si la miniatura no se ve entera: era el "salto" de la ficha.
 */
function revealThumb(container: HTMLElement, thumb: HTMLElement) {
  const c = container.getBoundingClientRect();
  const t = thumb.getBoundingClientRect();
  const style = getComputedStyle(container);
  const top = c.top + parseFloat(style.paddingTop);
  const bottom = c.bottom - parseFloat(style.paddingBottom);
  const left = c.left + parseFloat(style.paddingLeft);
  const right = c.right - parseFloat(style.paddingRight);
  const dy = t.top < top ? t.top - top : t.bottom > bottom ? t.bottom - bottom : 0;
  const dx = t.left < left ? t.left - left : t.right > right ? t.right - right : 0;
  if (dx !== 0 || dy !== 0) container.scrollBy({ left: dx, top: dy });
}

/**
 * Galería de la ficha (Figma 3097:28706): miniaturas (92 × 102, radio 6) y foto grande (radio 22). En `lg` la foto
 * llena el alto que le da el contenedor (en la ficha, el del panel de compra; mínimo 400 px) y las miniaturas van
 * en columna a la izquierda: cada una mide 1/5 de ese alto menos los huecos, así que con 5 fotos la columna empieza
 * y acaba con la foto (con menos, quedan arriba con ese mismo tamaño; con más, se desplaza dentro de ese alto). El
 * ancho es el de la columna (72 / 92 px) y la foto se recorta con `object-cover`: a 1440 (544 px de alto) salen
 * 92 × 102,4, el tamaño del Figma. Por debajo de `lg`, en una fila deslizable bajo la foto. Cada miniatura es un
 * botón con `aria-pressed`; las flechas pasan a la anterior o la siguiente (y la eligen), Inicio y Fin a los
 * extremos. La foto nueva entra con un fundido (200 ms).
 */
export function MlProductGallery({
  images,
  productName,
  fallbackSrc,
  preload = false,
  className,
}: MlProductGalleryProps) {
  const fotos = images.length > 0 ? images : [fallbackSrc];
  const [selected, setSelected] = useState(0);
  const thumbsRef = useRef<HTMLDivElement>(null);
  const actual = Math.min(selected, fotos.length - 1);
  const total = fotos.length;
  const alt = (i: number) => (total > 1 ? `${productName}, foto ${i + 1} de ${total}` : productName);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    let next: number | null = null;
    if (PREV_KEYS.has(event.key)) next = Math.max(0, actual - 1);
    else if (NEXT_KEYS.has(event.key)) next = Math.min(total - 1, actual + 1);
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = total - 1;
    if (next === null) return;
    event.preventDefault();
    setSelected(next);
    const container = thumbsRef.current;
    const thumb = container?.querySelectorAll<HTMLButtonElement>("button")[next];
    if (!container || !thumb) return;
    thumb.focus({ preventScroll: true });
    revealThumb(container, thumb);
  };

  return (
    <div
      className={cn(
        "flex flex-col gap-3",
        total > 1 &&
          "lg:grid lg:grid-cols-[72px_minmax(0,1fr)] lg:gap-4 xl:grid-cols-[92px_minmax(0,1fr)] xl:gap-[19px]",
        className,
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-card bg-surface-sand sm:aspect-[16/11] lg:order-2 lg:aspect-auto lg:h-full lg:min-h-[400px]">
        <AnimatePresence initial={false}>
          <motion.div
            key={fotos[actual]}
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            // La nueva entra encima; la anterior se queda debajo hasta que la tapa (sin "parpadeo" del fondo).
            animate={{ opacity: 1, zIndex: 1, transition: { duration: duration.fast, ease: ease.out } }}
            exit={{
              opacity: 0,
              zIndex: 0,
              transition: { duration: duration.instant, delay: duration.fast },
            }}
          >
            <Image
              src={fotos[actual]}
              alt={alt(actual)}
              fill
              preload={preload && actual === 0}
              loading={preload && actual === 0 ? "eager" : undefined}
              sizes="(min-width: 1280px) 474px, (min-width: 1024px) 34vw, 92vw"
              className="object-cover"
            />
          </motion.div>
        </AnimatePresence>
      </div>

      {total > 1 && (
        // En lg el alto lo pone la foto: la columna de miniaturas se desplaza dentro de ese alto.
        <div className="relative lg:order-1">
          <div
            ref={thumbsRef}
            role="group"
            aria-label={`Fotos de ${productName}`}
            onKeyDown={handleKeyDown}
            // Sin barra de scroll: en Windows ocupa ~15 px de la columna y recorta las miniaturas. Se sigue
            // desplazando con rueda, táctil y flechas (la elegida se trae a la vista). El `p-1` deja sitio al anillo
            // de foco (2 px + 2 de separación) sin recortarlo; en lg el `-inset-1` lo compensa y las miniaturas
            // quedan con el mismo borde superior e inferior que la foto.
            className={cn(
              "flex gap-2 overflow-x-auto p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
              "lg:absolute lg:-inset-1 lg:flex-col lg:overflow-y-auto lg:overflow-x-hidden",
            )}
          >
            {fotos.map((src, i) => {
              const isActive = i === actual;
              return (
                <button
                  key={src}
                  type="button"
                  aria-pressed={isActive}
                  aria-label={`Ver foto ${i + 1} de ${total}`}
                  // Una sola parada de Tab: la miniatura elegida; las flechas recorren el resto.
                  tabIndex={isActive ? 0 : -1}
                  onClick={(event) => {
                    setSelected(i);
                    if (thumbsRef.current) revealThumb(thumbsRef.current, event.currentTarget);
                  }}
                  className={cn(
                    // En lg el ancho lo da la columna del grid (72 / 92 px) y el alto, 1/5 del de la foto menos los 4
                    // huecos de 8 px (`gap-2`); fuera de lg, 72 px con la proporción del Figma.
                    "relative aspect-[92/102] w-[72px] shrink-0 overflow-hidden rounded-[6px] bg-content1",
                    "lg:aspect-auto lg:h-[calc((100%-4*0.5rem)/5)] lg:w-full",
                    // Sin `outline-none`: en Tailwind 4 anula el `focus-visible:outline-2` y el anillo no se veía.
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
                    "group",
                  )}
                >
                  <Image src={src} alt="" fill sizes="92px" className="object-cover" />
                  {/* Figma: la elegida va limpia, sin borde; las demás, bajo un velo blanco que se aclara al pasar. */}
                  <span
                    aria-hidden
                    className={cn(
                      "pointer-events-none absolute inset-0 bg-content1 transition-opacity duration-(--duration-instant) ease-out",
                      isActive ? "opacity-0" : "opacity-60 group-hover:opacity-30",
                    )}
                  />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
