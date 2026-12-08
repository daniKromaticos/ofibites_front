export type AtAvatarSize = "sm" | "md";

export interface AtAvatarProps {
  /** Nombre de la persona: texto alternativo de la foto y fuente de las iniciales si no hay foto. */
  name: string;
  /** Foto. Sin valor (o si no carga) se muestran las iniciales de `name`. */
  src?: string;
  /** `md` = 40 px (sidebar; Figma, también top bar). `sm` = 36 px (top bar desde la reducción de escala 2026-12-08). */
  size?: AtAvatarSize;
  /**
   * El nombre ya se lee al lado (p. ej. sidebar abierto): el avatar sale del árbol accesible para no
   * repetirlo.
   */
  isDecorative?: boolean;
  className?: string;
}
