// Compra de un ítem del catálogo (ficha y compra rápida, T-51): tamaño, opciones, vista previa del total y cuerpo de
// `POST /cart/items`. La verdad del precio es del servidor: el total es solo una vista previa.

import {
  AddCartItemRequest,
  CatalogItemDetail,
  CatalogModifier,
  CatalogModifierGroup,
  CatalogServingOption,
} from "@/domain/types";
import { formatPrice } from "@/shared/utils";

/** Opciones elegidas: id del grupo → ids de sus modificadores. */
export type SeleccionOpciones = Record<string, string[]>;

/** Tamaño por defecto; si ninguno lo es, el primero (el back exige `productSizeId` si hay tamaños). */
export function tamanoInicial(opciones: CatalogServingOption[]): string | null {
  return (opciones.find((opcion) => opcion.isDefault) ?? opciones[0])?.sizeId ?? null;
}

/** Texto visible de un tamaño: el número de personas ("8") o, si no lo hay, su nombre. */
export function etiquetaTamano(opcion: CatalogServingOption): string {
  return opcion.servings !== null ? String(opcion.servings) : opcion.label;
}

/** Nombre accesible de un tamaño: "8 personas · Caja mediana, $34" (sin repetir si el nombre ya es "8 personas"). */
export function etiquetaTamanoAccesible(opcion: CatalogServingOption): string {
  const precio = formatPrice(opcion.price);
  if (opcion.servings === null) return `${opcion.label}, ${precio}`;
  const personas = `${opcion.servings} personas`;
  return opcion.label === personas ? `${personas}, ${precio}` : `${personas} · ${opcion.label}, ${precio}`;
}

/** Pregunta del selector de tamaños: por personas si todos las traen; si no, "Tamaño". */
export function preguntaTamano(opciones: CatalogServingOption[]): string {
  return opciones.every((opcion) => opcion.servings !== null) ? "¿Para cuántas personas?" : "Tamaño";
}

/** Precio unitario de la vista previa: el único (combo o sin tamaños) o el del tamaño elegido. */
export function precioBase(item: CatalogItemDetail, sizeId: string | null): string | null {
  if (item.kind === "combo" || item.servingOptions.length === 0) return item.price;
  return item.servingOptions.find((opcion) => opcion.sizeId === sizeId)?.price ?? null;
}

/** Ajuste de un modificador para el tamaño elegido (el suyo por tamaño, si lo hay). */
export function ajusteModificador(modificador: CatalogModifier, sizeId: string | null): string {
  // `sizePrices` sustituye (no se suma) al ajuste base en ese tamaño (T-51a).
  const porTamano = modificador.sizePrices.find((it) => it.productSizeId === sizeId);
  return porTamano?.priceAdjustment ?? modificador.priceAdjustment;
}

/** "+ $1" o "− $0,50"; sin recargo, `undefined`. */
export function etiquetaAjuste(ajuste: string): string | undefined {
  const valor = Number(ajuste);
  if (!Number.isFinite(valor) || valor === 0) return undefined;
  return valor > 0 ? `+ ${formatPrice(valor)}` : `− ${formatPrice(-valor)}`;
}

/**
 * Mínimo que exige el servidor (T-51a): `minSelect` sin pasar de las opciones disponibles (un admin puede dejar min 2
 * con una sola activa; un grupo obligatorio sin opciones no se exige).
 */
export function minimoEfectivo(grupo: CatalogModifierGroup): number {
  return Math.min(grupo.minSelect, grupo.modifiers.length);
}

/** Los `isDefault` de cada grupo (como mucho `maxSelect`). */
export function seleccionInicial(grupos: CatalogModifierGroup[]): SeleccionOpciones {
  return Object.fromEntries(
    grupos.map((grupo) => [
      grupo.id,
      grupo.modifiers.filter((it) => it.isDefault).slice(0, grupo.maxSelect).map((it) => it.id),
    ]),
  );
}

/** Grupos que aún no cumplen `minSelect` (validación de cliente; el 400 del back manda). */
export function gruposPendientes(
  grupos: CatalogModifierGroup[],
  seleccion: SeleccionOpciones,
): CatalogModifierGroup[] {
  return grupos.filter((grupo) => (seleccion[grupo.id]?.length ?? 0) < minimoEfectivo(grupo));
}

/** Mensaje de un grupo sin completar, como el del back ("Elige una opción de Sabor."). */
export function mensajeGrupoPendiente(grupo: CatalogModifierGroup): string {
  const minimo = minimoEfectivo(grupo);
  return minimo > 1
    ? `Elige al menos ${minimo} opciones de ${grupo.name}.`
    : `Elige una opción de ${grupo.name}.`;
}

/** Modificadores elegidos, en el orden de los grupos. */
function modificadoresElegidos(
  grupos: CatalogModifierGroup[],
  seleccion: SeleccionOpciones,
): CatalogModifier[] {
  return grupos.flatMap((grupo) => {
    const ids = seleccion[grupo.id] ?? [];
    return grupo.modifiers.filter((it) => ids.includes(it.id));
  });
}

/**
 * (Precio del tamaño + ajustes de las opciones) × cantidad, en céntimos enteros (sin errores de coma flotante).
 * Vista previa formateada: el carrito recalcula. Sin precio, "".
 */
export function totalVistaPrevia(
  item: CatalogItemDetail,
  sizeId: string | null,
  seleccion: SeleccionOpciones,
  cantidad: number,
): string {
  const precio = precioBase(item, sizeId);
  const unitario = Number(precio);
  if (precio === null || !Number.isFinite(unitario)) return "";
  const ajustes = modificadoresElegidos(item.modifierGroups, seleccion).reduce((suma, modificador) => {
    const ajuste = Number(ajusteModificador(modificador, sizeId));
    return suma + (Number.isFinite(ajuste) ? Math.round(ajuste * 100) : 0);
  }, 0);
  return formatPrice(((Math.round(unitario * 100) + ajustes) * cantidad) / 100);
}

/**
 * Cuerpo de `POST /cart/items`, o `null` si no se puede armar (combo sin productos: el back pide un `productId` de
 * ancla, el primero de sus productos).
 */
export function cuerpoAnadirCarrito(
  item: CatalogItemDetail,
  sizeId: string | null,
  seleccion: SeleccionOpciones,
  cantidad: number,
): AddCartItemRequest | null {
  if (item.kind === "combo") {
    const ancla = item.comboItems[0];
    return ancla ? { productId: ancla.productId, comboId: item.id, quantity: cantidad } : null;
  }
  const tamano = item.servingOptions.find((opcion) => opcion.sizeId === sizeId);
  const modificadores = modificadoresElegidos(item.modifierGroups, seleccion);
  return {
    productId: item.id,
    quantity: cantidad,
    ...(tamano && { productSizeId: tamano.sizeId }),
    ...(modificadores.length > 0 && { modifiers: modificadores.map((it) => ({ modifierId: it.id })) }),
  };
}

/** "2 × Bebidas naturales (1 litro · Mango)": tamaño solo si hay varios, y las opciones elegidas. */
export function descripcionCompra(
  item: CatalogItemDetail,
  sizeId: string | null,
  seleccion: SeleccionOpciones,
  cantidad: number,
): string {
  const tamano = item.servingOptions.length > 1
    ? item.servingOptions.find((opcion) => opcion.sizeId === sizeId)?.label
    : undefined;
  const detalle = [tamano, ...modificadoresElegidos(item.modifierGroups, seleccion).map((it) => it.name)]
    .filter(Boolean)
    .join(" · ");
  return `${cantidad} × ${item.name}${detalle ? ` (${detalle})` : ""}`;
}

/** Grupos para el selector de opciones (`MlModifierPicker`), con el recargo según el tamaño elegido. */
export function gruposParaSelector(grupos: CatalogModifierGroup[], sizeId: string | null) {
  return grupos.map((grupo) => ({
    id: grupo.id,
    name: grupo.name,
    description: grupo.description,
    minSelect: minimoEfectivo(grupo),
    maxSelect: grupo.maxSelect,
    options: grupo.modifiers.map((modificador) => ({
      id: modificador.id,
      name: modificador.name,
      priceLabel: etiquetaAjuste(ajusteModificador(modificador, sizeId)),
    })),
  }));
}

/** Errores por grupo para el selector (id del grupo → mensaje). */
export function erroresDeGrupos(pendientes: CatalogModifierGroup[]): Record<string, string> {
  return Object.fromEntries(pendientes.map((grupo) => [grupo.id, mensajeGrupoPendiente(grupo)]));
}

/**
 * La ficha dice que hay opciones obligatorias pero no trae sus grupos (back sin T-51): no se puede añadir bien.
 * Mensaje para el usuario, o `null` si todo cuadra.
 */
export function errorOpcionesSinGrupos(item: CatalogItemDetail): string | null {
  return item.kind === "product" && item.hasRequiredModifiers && item.modifierGroups.length === 0
    ? "No pudimos cargar las opciones de este producto. Recarga la página e inténtalo de nuevo."
    : null;
}

/** Ayuda bajo "Añadir al carrito" mientras faltan opciones obligatorias: "Elige Sabor para añadirlo.". */
export function ayudaGruposPendientes(pendientes: CatalogModifierGroup[]): string {
  return `Elige ${pendientes.map((grupo) => grupo.name).join(" y ")} para añadirlo.`;
}
