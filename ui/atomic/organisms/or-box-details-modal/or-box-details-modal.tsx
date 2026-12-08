"use client";

import { useId } from "react";
import Image from "next/image";

import { cn, ModalContent, ModalHeader } from "@heroui/react";
import { X } from "lucide-react";

import { AtModal } from "@/ui/atomic/atoms";

import { OrBoxDetailsModalProps, OrBoxDetailsNutrition } from "./or-box-details-modal.types";

const NUMERO = new Intl.NumberFormat("es-VE", { maximumFractionDigits: 1 });

// Orden y textos del Figma (3163:3051).
const FILAS_NUTRICION: { key: keyof OrBoxDetailsNutrition; label: string; unidad: string }[] = [
  { key: "energyKj", label: "Energía", unidad: "kJ" },
  { key: "calories", label: "Calorías", unidad: "kcal" },
  { key: "fat", label: "Grasas", unidad: "g" },
  { key: "saturatedFat", label: "Grasas saturadas", unidad: "g" },
  { key: "carbohydrates", label: "Carbohidratos", unidad: "g" },
  { key: "sugar", label: "Azúcar", unidad: "g" },
  { key: "fiber", label: "Fibra alimentaria", unidad: "g" },
  { key: "cholesterolMg", label: "Colesterol", unidad: "mg" },
  { key: "sodiumMg", label: "Sodio", unidad: "mg" },
];

const TITULO = "font-display text-lg font-extrabold leading-6 text-primary";
// Figma 3163:3051: el pop-up va sobre `#FAF8F3` (≈ `surface-cream`), con el panel de ingredientes en blanco.
const PANEL = "rounded-control bg-content1";

/**
 * Pop-up "Detalles de la caja" (Figma 3163:3051): foto a sangre arriba con botón de cerrar circular, ingredientes
 * (imagen redonda y nombre) e información nutricional (lista de definición), lado a lado desde `sm`. `AtModal` da
 * el motion, la trampa de foco, Esc y la vuelta del foco al botón que lo abrió. Scroll interno: la card tiene un
 * alto máximo (la ventana menos sus márgenes) y lo que se desplaza es la información (ingredientes y nutrición), con la barra de
 * marca `scrollbar-ofi`, separada de las esquinas redondeadas. La foto y el botón de cerrar quedan fijos arriba.
 */
export function OrBoxDetailsModal({
  isOpen,
  onOpenChange,
  productName,
  imageSrc,
  imageAlt = "",
  ingredients,
  nutrition,
}: OrBoxDetailsModalProps) {
  const id = useId();
  const ingredientesId = `${id}-ingredientes`;
  const nutricionId = `${id}-nutricion`;
  // Solo los valores cargados; si no queda ninguno, el bloque dice "Sin información nutricional".
  const filasNutricion = nutrition
    ? FILAS_NUTRICION.flatMap((fila) => {
        const valor = nutrition[fila.key];
        return valor === null ? [] : [{ ...fila, valor }];
      })
    : [];

  return (
    <AtModal
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      placement="center"
      scrollBehavior="inside"
      hideCloseButton
      classNames={{
        wrapper: "px-4",
        // Alto máximo = ventana menos los márgenes (el tema de HeroUI pone `sm:my-16 sm:mx-6`): el scroll es del
        // contenido de la card, no del fondo.
        base: cn(
          "mx-0 my-8 sm:mx-0 sm:my-10 w-full max-w-[720px] overflow-hidden rounded-card bg-surface-cream shadow-none",
          "max-h-[calc(100dvh-4rem)] sm:max-h-[calc(100dvh-5rem)]",
        ),
        backdrop: "bg-primary/25 backdrop-blur-[2px]",
      }}
    >
      <ModalContent>
        {(onClose) => (
          <>
            <ModalHeader className="sr-only">{`Detalles de la caja: ${productName}`}</ModalHeader>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar detalles de la caja"
              className={cn(
                // Figma 3163:3064: círculo gris con borde `primary` de 2 px y aspa con trazo de 3 (36 px desde la reducción de escala; Figma: 42).
                "absolute right-4 top-4 z-10 flex size-9 items-center justify-center rounded-full sm:right-5 sm:top-5",
                "border-2 border-primary bg-control-fill text-primary",
                "transition-[background-color,scale] duration-(--duration-instant) ease-out hover:bg-content1 active:scale-95",
                "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-content1",
              )}
            >
              <X aria-hidden="true" className="size-5" strokeWidth={3} />
            </button>

            {/* Foto fija arriba, fuera del scroll. Con tope de alto (35 % de la ventana) para que en pantallas bajas
                quede sitio a la información; `object-cover` recorta lo que sobre en vez de deformar. */}
            <div className="relative aspect-[1564/614] max-h-[35dvh] w-full shrink-0 bg-surface-sand">
              <Image src={imageSrc} alt={imageAlt} fill sizes="(min-width: 760px) 720px, 100vw" className="object-cover" />
            </div>

            {/* Un `div` y no `ModalBody`: este pondría `aria-describedby` y el lector leería todo el contenido al abrir.
                Es el contenedor de scroll (solo la información); enfocable para desplazarlo con el teclado.
                `overscroll-contain`: al llegar al final no arrastra la página de detrás. */}
            <div
              tabIndex={0}
              role="region"
              aria-label="Ingredientes e información nutricional"
              className={cn(
                "scrollbar-ofi flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain",
                "outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus",
              )}
            >
              {/* En columna (ingredientes y luego nutrición), cada bloque repartido a lo ancho: ingredientes en rejilla
                  de 2-3 columnas y la tabla en 2 columnas de pares etiqueta/valor (a todo el ancho dejaba un hueco
                  grande entre etiqueta y valor). */}
              <div className="flex flex-col gap-5 px-4 py-5 sm:px-6 sm:pb-6">
                <section aria-labelledby={ingredientesId} className="flex min-w-0 flex-col gap-3">
                  <h2 id={ingredientesId} className={TITULO}>
                    Ingredientes
                  </h2>
                  {ingredients.length > 0 ? (
                    <ul
                      className={cn(
                        PANEL,
                        "grid grid-cols-2 gap-x-4 gap-y-3 px-4 py-4 sm:grid-cols-3 sm:px-5",
                      )}
                    >
                      {ingredients.map((ingrediente) => (
                        <li key={ingrediente.id} className="flex min-w-0 items-center gap-2.5">
                          <span className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-cream">
                            {ingrediente.imageSrc ? (
                              <Image src={ingrediente.imageSrc} alt="" fill sizes="36px" className="object-contain" />
                            ) : (
                              <span aria-hidden="true" className="text-sm font-bold text-brand">
                                {ingrediente.name.charAt(0).toUpperCase()}
                              </span>
                            )}
                          </span>
                          <span className="min-w-0 text-[13px] font-bold leading-[18px] text-foreground">
                            {ingrediente.name}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm leading-[22px] text-muted">Aún no hay ingredientes cargados para este producto.</p>
                  )}
                </section>

                <section aria-labelledby={nutricionId} className="flex min-w-0 flex-col gap-3">
                  <h2 id={nutricionId} className={TITULO}>
                    Información nutricional
                  </h2>
                  {filasNutricion.length > 0 ? (
                    // Figma 3158:2907: filas que alternan blanco y `#FAF8F3`, sin separadores (32 px desde la reducción
                    // de escala; Figma: 34). Desde `sm`, dos pares por fila: la franja alterna por fila visual
                    // (ítems 1-2, 5-6…), no por ítem.
                    <dl className="grid grid-cols-1 overflow-hidden rounded-control bg-content1 sm:grid-cols-2">
                      {filasNutricion.map(({ key, label, unidad, valor }) => (
                        <div
                          key={key}
                          className={cn(
                            "flex min-h-8 items-center justify-between gap-4 px-4 py-1.5 odd:bg-surface-cream",
                            // Sin `max-sm:` (no se emite aquí, ver tech-rules): en `sm` se corrige sobre `odd`.
                            "sm:[&:nth-child(4n+2)]:bg-surface-cream sm:[&:nth-child(4n+3)]:bg-transparent",
                          )}
                        >
                          <dt className="text-sm font-bold leading-5 text-foreground">{label}</dt>
                          <dd className="text-sm font-medium tabular-nums leading-5 text-foreground">
                            {`${NUMERO.format(valor)} ${unidad}`}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <p className="text-sm leading-[22px] text-muted">Sin información nutricional.</p>
                  )}
                </section>
              </div>
            </div>
          </>
        )}
      </ModalContent>
    </AtModal>
  );
}
