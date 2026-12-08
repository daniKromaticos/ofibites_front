"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@heroui/react";
import { CircleCheck, X } from "lucide-react";

import { errorAnadirCarrito } from "@/domain/adapters";
import { useAddCartItem } from "@/domain/hooks/cart";
import { useCatalogItem } from "@/domain/hooks/catalog";
import { useQuickAddStore } from "@/domain/stores";
import { AddCartItemRequest } from "@/domain/types";
import { isApiError } from "@/shared/utils";
import { OrQuickAddModal, OrQuickAddModalStatus } from "@/ui/atomic";

import { IMAGEN_PRODUCTO_POR_DEFECTO } from "../_data/imagenes";
import { RUTA_CARRITO } from "../_navegacion";

/** Lo que dura el aviso de "Añadido al carrito" (se pausa con el ratón o el foco encima). */
const DURACION_AVISO_MS = 6000;

interface Aviso {
  descripcion: string;
  /** Distingue dos avisos seguidos con el mismo texto (reinicia la entrada y el temporizador). */
  id: number;
}

const ENLACE =
  "rounded-sm font-bold text-primary underline decoration-1 underline-offset-[3px] hover:decoration-2 " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/**
 * Aviso flotante tras añadir desde la compra rápida: abajo (centrado en móvil, a la derecha desde `sm`), con
 * "Ver carrito" y cerrar. La región `status` está siempre montada para que el lector lo anuncie al aparecer.
 */
function AvisoAnadido({ aviso, onClose }: { aviso: Aviso | null; onClose: () => void }) {
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-6 z-40 flex justify-center px-4 sm:justify-end sm:px-8"
    >
      {/* `key`: cada aviso nuevo re-monta la tarjeta (entrada, temporizador y pausa desde cero). */}
      {aviso && <TarjetaAviso key={aviso.id} aviso={aviso} onClose={onClose} />}
    </div>
  );
}

/** Tarjeta del aviso: se va sola a los 6 s, en pausa mientras tiene el ratón o el foco encima. */
function TarjetaAviso({ aviso, onClose }: { aviso: Aviso; onClose: () => void }) {
  const [pausado, setPausado] = useState(false);

  useEffect(() => {
    if (pausado) return;
    const timer = window.setTimeout(onClose, DURACION_AVISO_MS);
    return () => window.clearTimeout(timer);
  }, [pausado, onClose]);

  return (
    <div
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocus={() => setPausado(true)}
      onBlur={() => setPausado(false)}
      className={cn(
        "ofi-slide-up pointer-events-auto flex w-full max-w-[400px] items-start gap-3 rounded-card border",
        "border-border-subtle bg-content1 py-3.5 pl-4 pr-2.5 text-[13px] font-semibold leading-[18px] text-primary",
        "shadow-popover",
      )}
    >
      <CircleCheck aria-hidden="true" className="mt-px size-[18px] shrink-0 text-brand" strokeWidth={2.25} />
      <p className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <span>
          <span className="font-bold">Añadido al carrito.</span>{" "}
          <span className="font-medium">{aviso.descripcion}</span>
        </span>
        <Link href={RUTA_CARRITO} className={ENLACE}>
          Ver carrito
        </Link>
      </p>
      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar aviso"
        className={cn(
          "-my-1 flex size-7 shrink-0 items-center justify-center rounded-full text-ghost-foreground",
          "transition-colors duration-(--duration-instant) ease-out hover:bg-background hover:text-primary",
          "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
        )}
      >
        <X aria-hidden="true" className="size-4" strokeWidth={2.5} />
      </button>
    </div>
  );
}

/**
 * Compra rápida del área del cliente (T-51), montada una vez por `AppCliente`: un solo modal para todas las cards
 * (Ordenar, dashboard, recomendaciones de la ficha, "Agrega a tu pedido"), que lo abren con `useQuickAddStore`.
 * Aquí se conectan los datos: la ficha con `useCatalogItem` (la misma caché que la página de la ficha) y el alta
 * con `useAddCartItem` (su respuesta actualiza el contador del carrito). `OrQuickAddModal` solo pinta.
 * Al añadir: cierra el modal (el foco vuelve a la card) y muestra el aviso flotante.
 */
export function CompraRapida() {
  const pathname = usePathname();
  const target = useQuickAddStore((state) => state.target);
  const isOpen = useQuickAddStore((state) => state.isOpen);
  const apertura = useQuickAddStore((state) => state.apertura);
  const cerrar = useQuickAddStore((state) => state.cerrar);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [ruta, setRuta] = useState(pathname);
  const cerrarAviso = useCallback(() => setAviso(null), []);

  const query = useCatalogItem(target?.kind ?? "product", target?.id ?? "", {
    enabled: isOpen && target !== null,
  });
  const add = useAddCartItem();
  // Error de añadir con la apertura en que ocurrió: al reabrir (otra apertura) no se ve ni roba el foco.
  const [errorAnadir, setErrorAnadir] = useState<{ apertura: number; mensaje: string } | null>(null);

  // Al navegar (p. ej. "Ver carrito" o atrás del navegador), fuera el modal y el aviso.
  if (ruta !== pathname) {
    setRuta(pathname);
    setAviso(null);
  }
  useEffect(() => {
    cerrar();
  }, [pathname, cerrar]);

  let status: OrQuickAddModalStatus = "loading";
  let loadErrorMessage: string | undefined;
  let puedeReintentar = true;
  if (query.data) status = "ready";
  else if (query.isError) {
    status = "error";
    // 400 (id inválido) y 404 (inexistente o inactivo) no mejoran al reintentar.
    const codigo = isApiError(query.error) ? query.error.statusCode : 0;
    puedeReintentar = !(codigo >= 400 && codigo < 500);
    loadErrorMessage = puedeReintentar
      ? "No pudimos cargar las opciones de este producto. Revisa tu conexión e inténtalo de nuevo."
      : "Este producto ya no está disponible.";
  }

  const anadir = (body: AddCartItemRequest, descripcion: string) => {
    // Mientras añade, el modal no se deja cerrar; aun así (p. ej. al navegar) la respuesta solo actúa si sigue
    // siendo la misma apertura: no cierra ni avisa sobre otro producto abierto después.
    const deApertura = apertura;
    const onAnadido = target?.onAnadido;
    setErrorAnadir(null);
    add
      .mutateAsync(body)
      .then(() => {
        if (useQuickAddStore.getState().apertura !== deApertura) return;
        cerrar();
        if (onAnadido) onAnadido();
        else setAviso({ descripcion, id: Date.now() });
      })
      .catch((error: unknown) =>
        setErrorAnadir({ apertura: deApertura, mensaje: errorAnadirCarrito(error).mensaje }),
      );
  };
  const isAdding = add.isPending;

  return (
    <>
      <OrQuickAddModal
        key={apertura}
        isOpen={isOpen}
        onOpenChange={(open) => {
          if (!open && !isAdding) cerrar();
        }}
        preview={{
          name: target?.name ?? "",
          imageSrc: target?.image ?? IMAGEN_PRODUCTO_POR_DEFECTO,
        }}
        status={status}
        item={query.data}
        loadErrorMessage={loadErrorMessage}
        onRetry={puedeReintentar ? () => void query.refetch() : undefined}
        isRetrying={query.isFetching}
        initialQuantity={target?.quantity}
        onAdd={anadir}
        isAdding={isAdding}
        addError={errorAnadir?.apertura === apertura ? errorAnadir.mensaje : null}
        onSelectionChange={() => setErrorAnadir(null)}
      />
      <AvisoAnadido aviso={aviso} onClose={cerrarAviso} />
    </>
  );
}
