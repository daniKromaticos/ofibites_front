"use client";

import { MouseEvent, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { cn } from "@heroui/react";
import { ChevronLeft, Plus } from "lucide-react";

import {
  ayudaGruposPendientes,
  cuerpoAnadirCarrito,
  descripcionCompra,
  ERROR_ANADIR_GENERICO,
  errorAnadirCarrito,
  erroresDeGrupos,
  errorOpcionesSinGrupos,
  etiquetaTamano,
  etiquetaTamanoAccesible,
  gruposParaSelector,
  gruposPendientes,
  preguntaTamano,
  seleccionInicial,
  SeleccionOpciones,
  tamanoInicial,
  totalVistaPrevia,
} from "@/domain/adapters";
import { useAddCartItem } from "@/domain/hooks/cart";
import { CatalogItemDetail } from "@/domain/types";
import { AtButton, MlModifierPicker, MlQuantityStepper, MlSegmentedControl, OrBoxDetailsModal } from "@/ui/atomic";

import { marcarVueltaCliente, rutaAnteriorCliente } from "../../../_components/ruta-anterior";
import { RUTA_ORDENAR } from "../../../_navegacion";

import { AvisoCompra, ResultadoCompra } from "./aviso-compra";

const MAX_CANTIDAD = 99;

interface PanelCompraProps {
  item: CatalogItemDetail;
  /** Foto superior del pop-up "Detalles de la caja". */
  imagenCaja: string;
}

/**
 * Panel blanco de la ficha (Figma 3097:28706): "‹ Volver al catálogo", "Ver información nutricional", nombre, descripción, selector de
 * personas (solo productos con más de un tamaño), opciones (T-51, p. ej. "Sabor"), cantidad, "Añadir al carrito" (`POST /cart/items`) y total.
 */
export function PanelCompra({ item, imagenCaja }: PanelCompraProps) {
  const router = useRouter();
  const isCombo = item.kind === "combo";
  const opciones = item.servingOptions;
  const grupos = isCombo ? [] : item.modifierGroups;
  const [sizeId, setSizeId] = useState<string | null>(() => tamanoInicial(opciones));
  const [seleccion, setSeleccion] = useState<SeleccionOpciones>(() => seleccionInicial(grupos));
  const [intentado, setIntentado] = useState(false);
  const [cantidad, setCantidad] = useState(1);
  const [isCajaOpen, setIsCajaOpen] = useState(false);
  const [resultado, setResultado] = useState<ResultadoCompra | null>(null);
  const { mutate: addItem, isPending } = useAddCartItem();
  const opcionesRef = useRef<HTMLDivElement>(null);

  const pendientes = gruposPendientes(grupos, seleccion);
  const total = totalVistaPrevia(item, sizeId, seleccion, cantidad);
  const tieneDetalles = item.ingredients.length > 0 || item.nutrition !== null;

  const volver = (event: MouseEvent<HTMLAnchorElement>) => {
    // A la página de la app de la que se vino, con su query (filtros de Ordenar); si se entró directamente, a
    // Ordenar. Sin `router.back()`: el historial puede salir de la app. Con modificadores, el enlace normal.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    const anterior = rutaAnteriorCliente();
    if (anterior) marcarVueltaCliente();
    router.push(anterior ?? RUTA_ORDENAR);
  };

  const cambiarOpcion = (value: string) => {
    setSizeId(value);
    setResultado(null);
  };

  const cambiarSeleccion = (value: SeleccionOpciones) => {
    setSeleccion(value);
    setResultado(null);
  };

  const cambiarCantidad = (value: number) => {
    setCantidad(value);
    setResultado(null);
  };

  const anadir = () => {
    if (isPending) return;
    if (pendientes.length > 0) {
      // Faltan opciones obligatorias: se marcan los grupos y el foco va al primero.
      setIntentado(true);
      setResultado(null);
      opcionesRef.current
        ?.querySelector<HTMLInputElement>(`[data-modifier-group="${pendientes[0].id}"] input:not(:disabled)`)
        ?.focus();
      return;
    }
    const sinGrupos = errorOpcionesSinGrupos(item);
    if (sinGrupos) {
      setResultado({ tipo: "error", mensaje: sinGrupos });
      return;
    }
    // Combo sin productos: el back pide un `productId` de ancla y la línea no sería coherente.
    const body = cuerpoAnadirCarrito(item, sizeId, seleccion, cantidad);
    if (!body) {
      setResultado({ tipo: "error", mensaje: ERROR_ANADIR_GENERICO });
      return;
    }

    const descripcion = descripcionCompra(item, sizeId, seleccion, cantidad);
    setResultado(null);
    addItem(body, {
      onSuccess: () => setResultado({ tipo: "exito", descripcion }),
      onError: (error) => setResultado({ tipo: "error", ...errorAnadirCarrito(error) }),
    });
  };

  return (
    <section
      aria-labelledby="ficha-nombre"
      className="flex flex-col gap-[18px] rounded-card bg-content1 px-5 py-6 sm:p-7 xl:px-8 xl:py-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={RUTA_ORDENAR}
          onClick={volver}
          className={cn(
            "-ml-1 inline-flex h-8 items-center gap-2 rounded-full pl-1 pr-3 text-sm font-medium text-ghost-foreground",
            "transition-colors duration-(--duration-instant) ease-out hover:bg-background hover:text-primary",
            "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
          )}
        >
          <ChevronLeft aria-hidden="true" className="size-5" strokeWidth={2} />
          Volver al catálogo
        </Link>
        {tieneDetalles && (
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => setIsCajaOpen(true)}
            className={cn(
              "inline-flex h-[27px] items-center gap-[11px] rounded-full bg-brand-soft px-[18px] text-xs font-semibold text-primary",
              "transition-[background-color,scale] duration-(--duration-instant) ease-out hover:bg-surface-sand active:scale-[0.97]",
              "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
            )}
          >
            <Image src="/images/icons/caja-detalle.svg" alt="" width={19} height={15} aria-hidden="true" />
            Ver información nutricional
          </button>
        )}
      </div>

      <div className="flex flex-col gap-[18px]">
        <h2
          id="ficha-nombre"
          className="text-balance font-display text-[26px] font-extrabold leading-[1.1] tracking-[-0.03em] text-primary sm:text-[28px]"
        >
          {item.name}
        </h2>
        {item.description && (
          <p className="max-w-[68ch] whitespace-pre-line text-pretty text-sm leading-[22px] text-primary">
            {item.description}
          </p>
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

      {/* `mt-auto`: con la fila más alta que el contenido (lg), el bloque de compra baja hasta el pie del panel. */}
      <div className="flex flex-col gap-6 pt-1 lg:mt-auto">
        {!isCombo && opciones.length > 1 && (
          <MlSegmentedControl
            name="personas"
            label={preguntaTamano(opciones)}
            options={opciones.map((it) => ({
              value: it.sizeId,
              label: etiquetaTamano(it),
              ariaLabel: etiquetaTamanoAccesible(it),
            }))}
            value={sizeId}
            onChange={cambiarOpcion}
          />
        )}

        {grupos.length > 0 && (
          <div ref={opcionesRef}>
            <MlModifierPicker
              groups={gruposParaSelector(grupos, sizeId)}
              value={seleccion}
              onChange={cambiarSeleccion}
              errors={
                intentado ? erroresDeGrupos(pendientes) : undefined
              }
            />
          </div>
        )}

        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 min-[420px]:flex-row min-[420px]:items-center min-[420px]:gap-[18px]">
            <MlQuantityStepper
              value={cantidad}
              onChange={cambiarCantidad}
              max={MAX_CANTIDAD}
              className="min-[420px]:w-[137px] min-[420px]:shrink-0"
            />
            <AtButton
              size="md"
              // En columna (móvil) `flex-1` aplastaría el alto: solo crece en fila.
              className={cn("w-full min-[420px]:flex-1", pendientes.length > 0 && "opacity-disabled")}
              // Con opciones obligatorias sin elegir, inerte pero enfocable: al pulsarlo marca qué falta.
              aria-disabled={pendientes.length > 0 || undefined}
              aria-describedby={pendientes.length > 0 ? "ficha-ayuda-opciones" : undefined}
              startContent={isPending ? undefined : <Plus aria-hidden="true" className="size-[15px]" strokeWidth={2.5} />}
              isLoading={isPending}
              onPress={anadir}
            >
              {isPending ? "Añadiendo…" : "Añadir al carrito"}
            </AtButton>
          </div>
          {pendientes.length > 0 && (
            <p id="ficha-ayuda-opciones" className="text-xs font-medium leading-[18px] text-muted">
              {ayudaGruposPendientes(pendientes)}
            </p>
          )}
          <AvisoCompra resultado={resultado} />
        </div>

        <div className="flex items-center justify-between gap-4">
          <p aria-hidden="true" className="text-sm font-bold leading-[22px] text-primary">
            Total del pedido
          </p>
          <output
            id="ficha-total"
            aria-live="polite"
            aria-atomic="true"
            className="flex h-11 min-w-[124px] items-center justify-center rounded-control border-1 border-primary px-5 text-[17px] font-bold tabular-nums text-primary"
          >
            <span className="sr-only">Total del pedido: </span>
            {total}
          </output>
        </div>
      </div>

      {tieneDetalles && (
        <OrBoxDetailsModal
          isOpen={isCajaOpen}
          onOpenChange={setIsCajaOpen}
          productName={item.name}
          imageSrc={imagenCaja}
          ingredients={item.ingredients.map(({ id, name, image }) => ({ id, name, imageSrc: image }))}
          nutrition={item.nutrition}
        />
      )}
    </section>
  );
}
