import { getApiErrorMessages, isApiError } from "@/shared/utils";

/** Fallo de `POST /cart/items` para el usuario. `noDisponible`: el producto, tamaño o combo ya no se vende. */
export interface ErrorAnadirCarrito {
  mensaje: string;
  noDisponible: boolean;
}

export const ERROR_ANADIR_GENERICO = "No pudimos añadir el producto al carrito. Inténtalo de nuevo.";

const UUID = /\s*\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi;
/**
 * Mensajes del back que se muestran tal cual (sin los ids): los de disponibilidad del carrito, pertenencia y permisos
 * de la empresa, y los de opciones de T-51 ("Elige una opción de Sabor.", "Puedes elegir como máximo…", "No puedes
 * repetir…"), en español. El resto (validaciones
 * técnicas, textos en inglés) lleva un mensaje propio por código.
 */
const MENSAJES_DEL_BACK =
  /no está disponible|no pertenece|no tienes permisos|desactivada|\belige\b|puedes elegir|no puedes repetir|\bopci[oó]n(es)?\b/i;
/** Mensaje sobre una opción (modificador) o el tamaño elegido, no sobre el producto. */
const ES_DE_OPCION = /modificador|modifier|tamaño elegido/i;
/** 404 que no es del producto sino de la empresa activa (`Company with id … not found`). */
const ES_DE_EMPRESA = /\b(company|empresa)\b/i;

/** Mensaje en español para un fallo al añadir al carrito (ficha y compra rápida). */
export function errorAnadirCarrito(error: unknown): ErrorAnadirCarrito {
  if (error instanceof TypeError) {
    return {
      mensaje: "No pudimos conectar con Ofibites. Revisa tu conexión e inténtalo de nuevo.",
      noDisponible: false,
    };
  }
  if (!isApiError(error)) return { mensaje: ERROR_ANADIR_GENERICO, noDisponible: false };

  const delBack = getApiErrorMessages(error)[0] ?? "";
  if (error.statusCode < 500 && MENSAJES_DEL_BACK.test(delBack)) {
    const limpio = delBack.replace(UUID, "").trim();
    return {
      mensaje: limpio.endsWith(".") ? limpio : `${limpio}.`,
      // Una opción o un tamaño que ya no valen no son el producto: no se ofrece volver a Ordenar.
      noDisponible:
        /no está disponible/i.test(limpio) && !ES_DE_EMPRESA.test(limpio) && !ES_DE_OPCION.test(limpio),
    };
  }

  switch (error.statusCode) {
    case 400:
      return {
        mensaje: "No pudimos añadir esta opción. Elige el tamaño de nuevo o recarga la página.",
        noDisponible: false,
      };
    case 403:
      return {
        mensaje: "Tu cuenta no puede añadir productos a tu carrito. Si crees que es un error, contacta con Ofibites.",
        noDisponible: false,
      };
    case 404:
      // Opción que ya no existe (`ProductModifier with id … not found`, del cálculo de precio).
      if (/ProductModifier|modificador/i.test(delBack)) {
        return { mensaje: "Esta opción ya no está disponible. Recarga la página.", noDisponible: false };
      }
      return ES_DE_EMPRESA.test(delBack)
        ? { mensaje: "No encontramos tu empresa. Cierra sesión y vuelve a entrar.", noDisponible: false }
        : { mensaje: "Este producto ya no está disponible.", noDisponible: true };
    case 409:
      return { mensaje: "El carrito cambió mientras lo actualizabas. Inténtalo de nuevo.", noDisponible: false };
    default:
      return { mensaje: ERROR_ANADIR_GENERICO, noDisponible: false };
  }
}
