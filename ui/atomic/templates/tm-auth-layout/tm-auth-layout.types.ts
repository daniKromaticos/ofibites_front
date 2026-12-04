import { ReactNode } from "react";

/**
 * `split`: login v1 (3236:11719), fondo a pantalla completa y columna centrada de 502 px.
 * `centered`: solicitud de ingreso (3244:12471), una columna centrada de 673 px.
 */
export type TmAuthLayoutVariant = "split" | "centered";

export interface TmAuthLayoutProps {
  children: ReactNode;
  variant?: TmAuthLayoutVariant;
  /** Muestra el logo arriba del contenido. Por defecto `true` (la pantalla de éxito del Figma no lo lleva). */
  showLogo?: boolean;
  /** Fondo a pantalla completa con las ilustraciones ya compuestas (solo `centered`). Sustituye a las sueltas. */
  backgroundSrc?: string;
  /**
   * Solo `centered`: la página mide exactamente la ventana y nunca hace scroll (a partir de 768 × 560;
   * por debajo, scroll normal). La columna y el panel se encogen (`min-h-0`): el contenido debe
   * reservar su propia zona con `min-h-0 overflow-y-auto` y dejar fijo lo demás.
   */
  fitViewport?: boolean;
  /** Clases extra de la columna en `centered` (p. ej. alinear arriba; por defecto 705 px = 673 + gutter). */
  contentClassName?: string;
  className?: string;
}
