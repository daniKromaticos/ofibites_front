export interface MlProductMiniCardProps {
  name: string;
  imageSrc: string;
  /** Precio ya formateado ("Desde $18"): lo calcula el servidor. */
  priceLabel: string;
  /** Ficha del producto: la card entera la abre. */
  href: string;
  /** Nombre accesible del enlace a la ficha. Por defecto "Ver <nombre>" (o el nombre, con `onAdd`). */
  linkLabel?: string;
  /** Si se pasa, el "+" es un botón: añade sin salir o abre la compra rápida (T-51), en vez de la ficha. */
  onAdd?: () => void;
  /** El "+" con `onAdd` abre un diálogo (compra rápida): `aria-haspopup="dialog"`. */
  addOpensDialog?: boolean;
  /** Añadiendo: spinner en el "+". */
  isAdding?: boolean;
  /** Nombre accesible del "+" con `onAdd`. Por defecto "Añadir <nombre> al carrito". */
  addLabel?: string;
  /** Tooltip del "+" con `onAdd`. Por defecto "Añadir al carrito" (T-39); no sustituye al `aria-label`. */
  addTooltip?: string;
  /** Nivel del título. Por defecto 3. */
  headingLevel?: 2 | 3 | 4;
  className?: string;
}
