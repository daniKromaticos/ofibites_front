import { create } from "zustand";

import { CatalogItemKind } from "@/domain/types";

/** Ítem que abre la compra rápida, con lo que la card ya sabe (para la cabecera mientras carga la ficha). */
export interface QuickAddTarget {
  kind: CatalogItemKind;
  id: string;
  name: string;
  image: string | null;
  /** Cantidad inicial (la del stepper de la card del dashboard). Por defecto 1. */
  quantity?: number;
  /**
   * Se llama al añadirse (solo si sigue siendo la apertura actual). Si se pasa, la página da su propio aviso y el
   * foco (p. ej. "Agrega a tu pedido", cuya card desaparece al añadirse) y no sale el aviso flotante.
   */
  onAnadido?: () => void;
}

interface QuickAddState {
  /** Último ítem abierto: se conserva al cerrar para que el modal salga con su contenido. */
  target: QuickAddTarget | null;
  isOpen: boolean;
  /** Sube en cada apertura: reinicia la selección aunque se abra el mismo ítem. */
  apertura: number;
  abrir: (target: QuickAddTarget) => void;
  cerrar: () => void;
}

/**
 * Modal de compra rápida (T-51): uno solo para toda el área del cliente, montado por `AppCliente`. Las cards
 * (Ordenar, dashboard, recomendaciones de la ficha, "Agrega a tu pedido") lo abren con `abrir`. Solo en memoria.
 */
export const useQuickAddStore = create<QuickAddState>((set) => ({
  target: null,
  isOpen: false,
  apertura: 0,
  abrir: (target) => set((state) => ({ target, isOpen: true, apertura: state.apertura + 1 })),
  cerrar: () => set({ isOpen: false }),
}));
