"use client";

import { FocusEvent, PointerEvent, useCallback, useEffect, useId, useRef, useState } from "react";

import { cn } from "@heroui/react";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";

import { useInViewport, usePageVisible, usePrefersReducedMotion } from "@/shared/motion/hooks";
import { AtIconButton } from "@/ui/atomic/atoms";

import { MlCarouselRowProps } from "./ml-carousel-row.types";

// Figma 3151:2135: zona táctil (44 px) con un círculo gris (36 px desde la reducción de escala; Figma: 49 / 41) y una
// flecha `brand` de trazo 2, sobre las cards (a 14 px del borde de la fila). El círculo es el `span` interior; el botón conserva el área táctil.
const ARROW = cn(
  "absolute top-1/2 z-10 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full md:flex",
  "text-brand",
  "transition-[opacity,scale] duration-(--duration-instant) ease-out active:scale-95",
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
);

const ARROW_CIRCLE = "flex size-9 items-center justify-center rounded-full bg-control-fill";

/** Tras tocar, arrastrar, usar la rueda o el teclado en la fila, el autoavance espera esto antes de seguir. */
const RESUME_DELAY_MS = 5000;

type PlayPreference = "auto" | "playing" | "paused";

/**
 * Fila horizontal deslizable con flechas (el "Carrusel" de recomendaciones del Figma, 3151:2410). Es una lista con
 * scroll nativo y `scroll-snap`: táctil, rueda y teclado (Tab lleva cada elemento a la vista) funcionan sin JS.
 * Las flechas (desde `md`) avanzan casi un ancho de fila y se atenúan en los extremos (`aria-disabled`, siguen
 * enfocables). Con movimiento reducido, el desplazamiento es instantáneo.
 *
 * Los bordes laterales se funden (`ofi-fade-x`) solo del lado donde queda contenido. Con `autoplay`, avanza un
 * elemento cada `autoplayInterval` con `scrollBy` sobre la lista (nunca mueve la página ni el foco).
 */
export function MlCarouselRow({
  label,
  items,
  itemClassName = "w-[260px] sm:w-[280px]",
  autoplay = false,
  autoplayInterval = 5,
  className,
}: MlCarouselRowProps) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  const [preference, setPreference] = useState<PlayPreference>("auto");
  const [isHovered, setIsHovered] = useState(false);
  const [hasKeyboardFocus, setHasKeyboardFocus] = useState(false);
  const [isHeld, setIsHeld] = useState(false);
  const holdTimer = useRef<number | undefined>(undefined);
  const isInView = useInViewport(rootRef);
  const isPageVisible = usePageVisible();
  const prefersReducedMotion = usePrefersReducedMotion();

  const update = useCallback(() => {
    const list = listRef.current;
    if (!list) return;
    const max = list.scrollWidth - list.clientWidth;
    setEdges({ start: list.scrollLeft <= 4, end: list.scrollLeft >= max - 4 });
  }, []);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    update();
    const observer = new ResizeObserver(update);
    observer.observe(list);
    return () => observer.disconnect();
  }, [update, items.length]);

  useEffect(() => () => window.clearTimeout(holdTimer.current), []);

  const overflows = !(edges.start && edges.end);
  // Modo autoplay (lo que decide el usuario o la preferencia del sistema) y si ahora mismo corre.
  const isAutoplay =
    autoplay &&
    overflows &&
    (preference === "playing" || (preference === "auto" && !prefersReducedMotion));
  const isRunning =
    isAutoplay && !isHovered && !hasKeyboardFocus && !isHeld && isInView && isPageVisible;

  const scrollBy = (direction: 1 | -1) => {
    const list = listRef.current;
    if (!list) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollBy({ left: direction * list.clientWidth * 0.85, behavior: reduce ? "auto" : "smooth" });
  };

  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      const list = listRef.current;
      if (!list) return;
      const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
      if (list.scrollLeft >= list.scrollWidth - list.clientWidth - 4) {
        list.scrollTo({ left: 0, behavior });
        return;
      }
      // Un paso = distancia entre dos elementos (ancho + gap): desde un punto de snap cae en el siguiente.
      const [first, second] = Array.from(list.children) as HTMLElement[];
      const step = second ? second.offsetLeft - first.offsetLeft : list.clientWidth;
      list.scrollBy({ left: step, behavior });
    }, autoplayInterval * 1000);
    return () => window.clearInterval(id);
  }, [isRunning, autoplayInterval]);

  // El usuario mueve la fila (o pulsa una flecha): pausa y reanuda unos segundos después del último gesto.
  const hold = () => {
    if (!autoplay) return;
    setIsHeld(true);
    window.clearTimeout(holdTimer.current);
    holdTimer.current = window.setTimeout(() => setIsHeld(false), RESUME_DELAY_MS);
  };

  // Solo el foco de teclado pausa: un clic deja el foco en la flecha y no debe parar el avance.
  const handleFocus = (event: FocusEvent<HTMLDivElement>) => {
    if (event.target.matches(":focus-visible")) setHasKeyboardFocus(true);
  };

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setHasKeyboardFocus(false);
  };

  // El tacto no tiene "salir": solo el ratón pausa al pasar (el tacto pausa con `hold`).
  const handlePointer = (isEntering: boolean) => (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse") setIsHovered(isEntering);
  };

  return (
    <div
      ref={rootRef}
      className={cn("flex flex-col", className)}
      {...(autoplay && {
        onPointerEnter: handlePointer(true),
        onPointerLeave: handlePointer(false),
        onPointerDown: hold,
        onTouchStart: hold,
        onTouchEnd: hold,
        onWheel: hold,
        onKeyDown: hold,
        onFocus: handleFocus,
        onBlur: handleBlur,
      })}
    >
      <div className="relative">
        <ul
          id={listId}
          ref={listRef}
          aria-label={label}
          onScroll={update}
          data-fade-start={!edges.start || undefined}
          data-fade-end={!edges.end || undefined}
          className={cn(
            "flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth sm:gap-5",
            "motion-reduce:scroll-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
            // `overflow-x` también recorta en vertical: aire alrededor (anulado con margen negativo) para que la card
            // que sube al pasar y su `shadow-lift-card` (hasta ~36 px abajo y ~14 a los lados) no se corten. Simétrico
            // en vertical para que las flechas sigan centradas; `scroll-px` alinea el snap con el borde real de la fila.
            "-mx-4 -my-10 scroll-px-4 px-4 py-10",
            // Fundido lateral (máscara horizontal: no toca las sombras de arriba y abajo).
            "ofi-fade-x",
          )}
        >
          {items.map((item, i) => (
            <li key={i} className={cn("shrink-0 snap-start", itemClassName)}>
              {item}
            </li>
          ))}
        </ul>
        <button
          type="button"
          aria-label="Ver anteriores"
          aria-controls={listId}
          aria-disabled={edges.start || undefined}
          onClick={() => !edges.start && scrollBy(-1)}
          className={cn(ARROW, "left-[10px]", edges.start && "cursor-not-allowed opacity-40")}
        >
          <span aria-hidden="true" className={ARROW_CIRCLE}>
            <ArrowLeft className="size-5" strokeWidth={2} />
          </span>
        </button>
        <button
          type="button"
          aria-label="Ver siguientes"
          aria-controls={listId}
          aria-disabled={edges.end || undefined}
          onClick={() => !edges.end && scrollBy(1)}
          className={cn(ARROW, "right-[10px]", edges.end && "cursor-not-allowed opacity-40")}
        >
          <span aria-hidden="true" className={ARROW_CIRCLE}>
            <ArrowRight className="size-5" strokeWidth={2} />
          </span>
        </button>
      </div>
      {/* WCAG 2.2.2: el movimiento automático se puede parar de forma persistente (también en táctil, sin hover). */}
      {autoplay && overflows && (
        <div className="mt-3 flex justify-end">
          <AtIconButton
            aria-label={isAutoplay ? "Pausar avance automático" : "Reanudar avance automático"}
            aria-controls={listId}
            onPress={() => setPreference(isAutoplay ? "paused" : "playing")}
            className="size-8 min-w-8 [&_svg]:size-4"
          >
            {isAutoplay ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
          </AtIconButton>
        </div>
      )}
    </div>
  );
}
