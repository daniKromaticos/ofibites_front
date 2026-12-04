import { ReactNode } from "react";

export interface MlCarouselRowProps {
  /** Nombre accesible de la lista ("Recomendaciones"). */
  label: string;
  /** Un nodo por elemento: cada uno va en un `<li>` que no se encoge (el ancho lo pone `itemClassName`). */
  items: ReactNode[];
  /** Clases de cada `<li>` (ancho). Por defecto 300 px, 332 en `sm`. */
  itemClassName?: string;
  /**
   * Avanza solo un elemento cada `autoplayInterval` y vuelve al principio al llegar al final. Se pausa con el cursor
   * encima, con foco de teclado dentro, mientras el usuario la desplaza, fuera de pantalla, con la pestaña oculta y con
   * su botón de pausa. Con movimiento reducido arranca en pausa. Por defecto, `false`.
   */
  autoplay?: boolean;
  /** Segundos entre avances con `autoplay`. Por defecto 5. */
  autoplayInterval?: number;
  className?: string;
}
