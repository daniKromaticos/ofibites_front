import { AddCartItemRequest, CatalogItemDetail } from "@/domain/types";

/** Lo que la card ya sabe del ítem: la cabecera se pinta con esto mientras carga la ficha. */
export interface OrQuickAddModalPreview {
  name: string;
  imageSrc: string;
}

/** Estado de la carga de la ficha (`GET /catalog/items/:kind/:id`). */
export type OrQuickAddModalStatus = "loading" | "error" | "ready";

export interface OrQuickAddModalProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  preview: OrQuickAddModalPreview;
  status: OrQuickAddModalStatus;
  /** Ficha del ítem (con `status` "ready"). */
  item?: CatalogItemDetail;
  /** Mensaje de error de la carga (con `status` "error"). */
  loadErrorMessage?: string;
  /** "Reintentar" de la carga. Sin él (p. ej. 404), solo se puede cerrar. */
  onRetry?: () => void;
  isRetrying?: boolean;
  /** Cantidad inicial (la del stepper de la card). Por defecto 1. */
  initialQuantity?: number;
  /** "Añadir al carrito": cuerpo de `POST /cart/items` y descripción para el aviso ("2 × Jugo (Mango)"). */
  onAdd: (body: AddCartItemRequest, description: string) => void;
  isAdding?: boolean;
  /** Fallo al añadir, ya en español (el del back si nombra el grupo). */
  addError?: string | null;
  /** Cambió el tamaño, una opción o la cantidad: quien lo usa puede borrar `addError`. */
  onSelectionChange?: () => void;
}
