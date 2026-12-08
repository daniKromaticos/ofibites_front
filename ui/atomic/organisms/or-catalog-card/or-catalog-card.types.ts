export interface OrCatalogCardProps {
  name: string;
  description?: string | null;
  imageSrc: string;
  /** Texto alternativo de la imagen. Usa "" si solo repite el nombre. */
  imageAlt: string;
  /** Precio ya formateado ("$45 – $120"): lo calcula el servidor, la card solo lo muestra. Sin él, no hay línea de precio. */
  priceLabel?: string;
  /** Ficha del producto. Toda la card enlaza aquí; el botón "+" es el enlace (con foco y nombre). */
  href: string;
  /** Nombre accesible del enlace. Por defecto "Ver <nombre>". */
  linkLabel?: string;
  /** Tooltip del "+" al pasar el ratón. Por defecto "Añadir al carrito" (T-39). Repite la acción visible: se oculta a lectores. */
  actionTooltip?: string;
  /**
   * Si se pasa, el "+" es un botón que abre la compra rápida (T-51) y el nombre pasa a ser el enlace a la ficha,
   * estirado a toda la card. Sin él, el "+" es el enlace (como antes).
   */
  onAdd?: () => void;
  /** Nombre accesible del "+" con `onAdd`. Por defecto "Añadir <nombre> al carrito". */
  addLabel?: string;
  /** Badge "POPULAR". */
  isFeatured?: boolean;
  /** Badge "En oferta". */
  isOnSale?: boolean;
  /** Nivel del título dentro de la página. Por defecto 3. */
  headingLevel?: 2 | 3 | 4;
  /** Carga prioritaria de la imagen (primeras cards visibles). */
  preloadImage?: boolean;
  className?: string;
}
