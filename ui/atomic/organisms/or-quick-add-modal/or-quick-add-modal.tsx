"use client";

import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";

import { cn, ModalContent, ModalHeader } from "@heroui/react";
import { Plus, RefreshCw, X } from "lucide-react";

import {
  ayudaGruposPendientes,
  cuerpoAnadirCarrito,
  descripcionCompra,
  ERROR_ANADIR_GENERICO,
  erroresDeGrupos,
  errorOpcionesSinGrupos,
  etiquetaTamano,
  etiquetaTamanoAccesible,
  gruposParaSelector,
  gruposPendientes,
  precioBase,
  preguntaTamano,
  seleccionInicial,
  SeleccionOpciones,
  tamanoInicial,
  totalVistaPrevia,
} from "@/domain/adapters";
import { CatalogItemDetail } from "@/domain/types";
import { formatPrice } from "@/shared/utils";
import { AtButton, AtModal, AtSkeleton } from "@/ui/atomic/atoms";
import { MlFormAlert, MlModifierPicker, MlQuantityStepper, MlSegmentedControl } from "@/ui/atomic/molecules";

import { OrQuickAddModalProps } from "./or-quick-add-modal.types";

const MAX_CANTIDAD = 99;
const PANEL = "flex flex-col gap-5 rounded-control bg-content1 p-4 sm:p-5";

type FormularioProps = Pick<
  OrQuickAddModalProps,
  "initialQuantity" | "onAdd" | "isAdding" | "addError" | "onSelectionChange"
> & { item: CatalogItemDetail };

/**
 * Cuerpo con datos: tamaño, opciones, cantidad, total y "Añadir al carrito". Se monta al llegar la ficha, así su
 * estado arranca con el tamaño y las opciones por defecto.
 */
function Formulario(props: FormularioProps) {
  const { item, initialQuantity = 1, onAdd, isAdding = false, addError, onSelectionChange } = props;
  const uid = useId();
  const isCombo = item.kind === "combo";
  const tamanos = isCombo ? [] : item.servingOptions;
  const grupos = isCombo ? [] : item.modifierGroups;
  const [sizeId, setSizeId] = useState<string | null>(() => tamanoInicial(tamanos));
  const [seleccion, setSeleccion] = useState<SeleccionOpciones>(() => seleccionInicial(grupos));
  const [cantidad, setCantidad] = useState(() => Math.min(MAX_CANTIDAD, Math.max(1, initialQuantity)));
  const [intentado, setIntentado] = useState(false);
  const [errorLocal, setErrorLocal] = useState<string | null>(null);
  const opcionesRef = useRef<HTMLDivElement>(null);
  const botonRef = useRef<HTMLButtonElement>(null);

  const pendientes = gruposPendientes(grupos, seleccion);
  const total = totalVistaPrevia(item, sizeId, seleccion, cantidad);
  const error = addError ?? errorLocal;
  const ayudaId = `${uid}-ayuda`;

  // `isLoading` deshabilita el botón y el foco cae a <body>: si la petición falla, vuelve al botón.
  useEffect(() => {
    if (addError) botonRef.current?.focus();
  }, [addError]);

  const cambio = () => {
    setErrorLocal(null);
    onSelectionChange?.();
  };

  const anadir = () => {
    if (isAdding) return;
    if (pendientes.length > 0) {
      setIntentado(true);
      const primero = pendientes[0];
      opcionesRef.current
        ?.querySelector<HTMLInputElement>(`[data-modifier-group="${primero.id}"] input:not(:disabled)`)
        ?.focus();
      return;
    }
    const body = cuerpoAnadirCarrito(item, sizeId, seleccion, cantidad);
    const sinGrupos = errorOpcionesSinGrupos(item);
    if (sinGrupos || !body) {
      setErrorLocal(sinGrupos ?? ERROR_ANADIR_GENERICO);
      return;
    }
    onAdd(body, descripcionCompra(item, sizeId, seleccion, cantidad));
  };

  const errores = intentado ? erroresDeGrupos(pendientes) : undefined;
  const hayOpciones = tamanos.length > 1 || grupos.length > 0 || (isCombo && item.comboItems.length > 0);

  return (
    <>
      {hayOpciones && (
        // Contenedor de scroll (solo las opciones): el pie con el total y el botón queda fijo abajo.
        <div className="scrollbar-ofi min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 sm:px-6">
          <div ref={opcionesRef} className={PANEL}>
            {tamanos.length > 1 && (
              <MlSegmentedControl
                name={`${uid}-tamano`}
                label={preguntaTamano(tamanos)}
                options={tamanos.map((it) => ({
                  value: it.sizeId,
                  label: etiquetaTamano(it),
                  ariaLabel: etiquetaTamanoAccesible(it),
                }))}
                value={sizeId}
                onChange={(value) => {
                  setSizeId(value);
                  cambio();
                }}
              />
            )}
            {grupos.length > 0 && (
              <MlModifierPicker
                groups={gruposParaSelector(grupos, sizeId)}
                value={seleccion}
                onChange={(value) => {
                  setSeleccion(value);
                  cambio();
                }}
                errors={errores}
              />
            )}
            {isCombo && item.comboItems.length > 0 && (
              <div className="flex flex-col gap-2">
                <p className="text-sm font-bold leading-[22px] text-primary">Incluye</p>
                <ul className="flex flex-col gap-1 text-sm leading-[22px] text-primary">
                  {item.comboItems.map((producto) => (
                    <li key={producto.productId} className="flex gap-2">
                      <span className="min-w-6 font-bold tabular-nums">{`${producto.quantity} ×`}</span>
                      {producto.name}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="flex shrink-0 flex-col gap-3 border-t border-border-subtle bg-content1 px-4 py-4 sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <MlQuantityStepper
            value={cantidad}
            onChange={(value) => {
              setCantidad(value);
              cambio();
            }}
            max={MAX_CANTIDAD}
            label={`cantidad de ${item.name}`}
            className="w-[137px] shrink-0"
          />
          <output aria-live="polite" aria-atomic="true" className="flex flex-col items-end text-primary">
            <span className="text-xs font-medium leading-4 text-muted">Total</span>
            <span className="sr-only">: </span>
            <span className="text-[17px] font-bold leading-6 tabular-nums">{total}</span>
          </output>
        </div>
        <AtButton
          ref={botonRef}
          size="md"
          fullWidth
          // Con opciones obligatorias sin elegir, inerte pero enfocable: al pulsarlo dice qué falta.
          aria-disabled={pendientes.length > 0 || undefined}
          aria-describedby={pendientes.length > 0 ? ayudaId : undefined}
          className={cn(pendientes.length > 0 && "opacity-disabled")}
          startContent={isAdding ? undefined : <Plus aria-hidden="true" className="size-[15px]" strokeWidth={2.5} />}
          isLoading={isAdding}
          onPress={anadir}
        >
          {isAdding ? "Añadiendo…" : "Añadir al carrito"}
        </AtButton>
        {pendientes.length > 0 && (
          <p id={ayudaId} className="text-center text-xs font-medium leading-[18px] text-muted">
            {ayudaGruposPendientes(pendientes)}
          </p>
        )}
        {error && (
          <MlFormAlert title="No se añadió al carrito." className="ofi-slide-up">
            {error}
          </MlFormAlert>
        )}
      </div>
    </>
  );
}

/** Precio de la cabecera: el del tamaño por defecto (o el único), o "Desde" el menor si hay varios. */
function precioCabecera(item: CatalogItemDetail): string {
  if (item.kind === "product" && item.servingOptions.length > 1) {
    const menor = Math.min(...item.servingOptions.map((opcion) => Number(opcion.price)));
    return Number.isFinite(menor) ? `Desde ${formatPrice(menor)}` : "";
  }
  const precio = precioBase(item, tamanoInicial(item.servingOptions));
  return precio === null ? "" : formatPrice(precio);
}

/**
 * Compra rápida (T-51): desde una card, elegir tamaño, opciones (p. ej. "Sabor") y cantidad y añadir al carrito sin
 * salir de la página. En la línea de "Detalles de la caja" (`OrBoxDetailsModal`): card `surface-cream`, paneles
 * blancos, título Playfair, cerrar circular y fondo `primary` al 25 %. La cabecera (foto, nombre, precio) sale de la
 * card mientras carga la ficha; las opciones se desplazan dentro (`scrollbar-ofi`) y el pie con cantidad, total y
 * botón queda fijo. `AtModal` da el motion, la trampa de foco, Esc y la vuelta del foco a la card. Sin datos propios:
 * la ficha, la carga y el alta en el carrito entran por props.
 */
export function OrQuickAddModal({
  isOpen,
  onOpenChange,
  preview,
  status,
  item,
  loadErrorMessage,
  onRetry,
  isRetrying = false,
  initialQuantity,
  onAdd,
  isAdding = false,
  addError,
  onSelectionChange,
}: OrQuickAddModalProps) {
  const listo = status === "ready" && item;
  const nombre = listo ? item.name : preview.name;
  const imagen = (listo && item.images[0]) || preview.imageSrc;

  return (
    <AtModal
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      placement="center"
      scrollBehavior="inside"
      hideCloseButton
      // Mientras añade no se cierra (ni fondo, ni Esc, ni la X): la respuesta es de este producto.
      isDismissable={!isAdding}
      isKeyboardDismissDisabled={isAdding}
      classNames={{
        wrapper: "px-4",
        base: cn(
          "mx-0 my-8 sm:mx-0 sm:my-10 w-full max-w-[520px] overflow-hidden rounded-card bg-surface-cream shadow-none",
          "max-h-[calc(100dvh-4rem)] sm:max-h-[calc(100dvh-5rem)]",
        ),
        backdrop: "bg-primary/25 backdrop-blur-[2px]",
      }}
    >
      <ModalContent>
        {(onClose) => (
          <>
            <div className="flex shrink-0 items-start gap-4 px-4 pb-4 pr-16 pt-5 sm:px-6 sm:pr-16">
              <div className="relative size-[72px] shrink-0 overflow-hidden rounded-control bg-surface-sand">
                <Image src={imagen} alt="" fill sizes="72px" className="object-cover" />
              </div>
              <div className="flex min-w-0 flex-col gap-1">
                <ModalHeader className="block p-0 text-balance font-display text-[22px] font-extrabold leading-7 tracking-[-0.03em] text-primary">
                  {nombre}
                </ModalHeader>
                {listo ? (
                  <>
                    {precioCabecera(item) && (
                      <p className="text-sm font-bold tabular-nums text-primary">{precioCabecera(item)}</p>
                    )}
                    {item.description && (
                      <p className="line-clamp-2 text-xs leading-[18px] text-muted">{item.description}</p>
                    )}
                  </>
                ) : (
                  status === "loading" && <AtSkeleton className="h-4 w-20 rounded-full" />
                )}
              </div>
            </div>

            {status === "loading" && (
              <div aria-busy="true" className="flex flex-col gap-4 px-4 pb-5 sm:px-6">
                <span role="status" className="sr-only">
                  Cargando opciones…
                </span>
                <div className={PANEL}>
                  <AtSkeleton className="h-4 w-28 rounded-full" />
                  <div className="grid gap-2 sm:grid-cols-2">
                    <AtSkeleton className="h-11" />
                    <AtSkeleton className="h-11" />
                    <AtSkeleton className="h-11" />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <AtSkeleton className="h-[37px] w-[137px] rounded-full" />
                  <AtSkeleton className="h-6 w-16 rounded-full" />
                </div>
                <AtSkeleton className="h-[37px] rounded-full" />
              </div>
            )}

            {status === "error" && (
              <div className="px-4 pb-5 sm:px-6">
                <div className={cn(PANEL, "items-center gap-4 text-center")}>
                  <p role="alert" className="text-sm font-semibold leading-5 text-primary">
                    {loadErrorMessage ?? "No pudimos cargar las opciones de este producto."}
                  </p>
                  {onRetry ? (
                    <AtButton
                      size="md"
                      variant="bordered"
                      className="border-1 border-primary text-primary"
                      startContent={isRetrying ? undefined : <RefreshCw aria-hidden="true" className="size-4" />}
                      isLoading={isRetrying}
                      onPress={onRetry}
                    >
                      Reintentar
                    </AtButton>
                  ) : (
                    <AtButton size="md" onPress={onClose}>
                      Cerrar
                    </AtButton>
                  )}
                </div>
              </div>
            )}

            {listo && (
              <Formulario
                item={item}
                initialQuantity={initialQuantity}
                onAdd={onAdd}
                isAdding={isAdding}
                addError={addError}
                onSelectionChange={onSelectionChange}
              />
            )}

            {/* Último en el DOM (arriba a la derecha a la vista): al abrir, el foco va al diálogo (lee el título) y el
                primer Tab entra en las opciones, no en "Cerrar". */}
            <button
              type="button"
              onClick={() => !isAdding && onClose()}
              aria-label="Cerrar"
              aria-disabled={isAdding || undefined}
              className={cn(
                "absolute right-4 top-4 z-10 flex size-9 items-center justify-center rounded-full sm:right-5",
                "border-2 border-primary bg-control-fill text-primary",
                "transition-[background-color,scale] duration-(--duration-instant) ease-out hover:bg-content1 active:scale-95",
                "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
                isAdding && "cursor-not-allowed opacity-disabled",
              )}
            >
              <X aria-hidden="true" className="size-5" strokeWidth={3} />
            </button>
          </>
        )}
      </ModalContent>
    </AtModal>
  );
}
