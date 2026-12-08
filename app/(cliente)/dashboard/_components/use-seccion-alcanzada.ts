"use client";

import { RefObject, useCallback, useEffect, useState } from "react";

/** `midiendo`: aún no se sabe (no se muestra nada). `por-debajo`: bajo el pliegue. `alcanzada`: ya se vio. */
export type EstadoSeccion = "midiendo" | "por-debajo" | "alcanzada";

/**
 * Si una sección está aún por debajo de lo visible o el usuario ya llegó a ella. `alcanzada` es definitivo: al
 * volver a subir no pasa a `por-debajo` (el aviso que dependa de esto no reaparece).
 *
 * Observer con `root: null`: el scroll es del `<main>` de `TmAppLayout` (con `overflow-y-auto`), no de la
 * ventana, pero la intersección con el viewport ya se recorta por los ancestros con overflow (spec de
 * IntersectionObserver), así que da lo mismo que usar el `<main>` como root sin acoplar el hook al template.
 * `margenInferior` (64 px = 24 de margen + 40 de alto de la píldora) descuenta la franja donde flota la píldora: la
 * sección cuenta como vista cuando su borde superior pasa por encima de la píldora. Con un margen mayor, el título y
 * los filtros ya visibles quedaban tapados por la píldora (comprobado a 1366 × 768).
 *
 * Se observa el nodo de `ref` cuando `activo` pasa a `true` (debe estar montado entonces).
 */
export function useSeccionAlcanzada(
  ref: RefObject<Element | null>,
  activo: boolean,
  margenInferior = 64,
): { estado: EstadoSeccion; marcarAlcanzada: () => void } {
  const [estado, setEstado] = useState<EstadoSeccion>("midiendo");

  useEffect(() => {
    const node = ref.current;
    if (!activo || estado === "alcanzada" || !node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const arriba = entry.boundingClientRect.top < (entry.rootBounds?.top ?? 0);
        setEstado(entry.isIntersecting || arriba ? "alcanzada" : "por-debajo");
      },
      { rootMargin: `0px 0px -${margenInferior}px 0px`, threshold: 0 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, activo, estado, margenInferior]);

  const marcarAlcanzada = useCallback(() => setEstado("alcanzada"), []);

  return { estado, marcarAlcanzada };
}
