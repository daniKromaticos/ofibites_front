"use client";

import { useQuickAddStore } from "@/domain/stores";
import { CatalogItem } from "@/domain/types";
import { MlCarouselRow, OrCatalogCard } from "@/ui/atomic";

import { IMAGEN_PRODUCTO_POR_DEFECTO } from "../../../_data/imagenes";
import { rutaProducto } from "../../../_navegacion";

/**
 * "Nuestra recomendación para ti" (Figma 3151:2767): fila deslizable de cards del catálogo con flechas y
 * autoavance (pausable), sin precio. El "+" abre la compra rápida; la foto y el nombre, la ficha.
 */
export function RecomendacionesFicha({ items }: { items: CatalogItem[] }) {
  // "+" de cada card: compra rápida (T-51), sin salir de esta ficha.
  const abrirCompraRapida = useQuickAddStore((state) => state.abrir);

  return (
    <section aria-labelledby="ficha-recomendaciones" className="flex flex-col gap-5 xl:gap-7">
      <h2
        id="ficha-recomendaciones"
        className="text-balance text-center font-display text-[20px] font-bold leading-tight tracking-[-0.03em] text-foreground sm:text-[22px]"
      >
        Nuestra recomendación para ti
      </h2>
      <MlCarouselRow
        label="Recomendaciones"
        autoplay
        items={items.map((item) => (
          <OrCatalogCard
            key={`${item.kind}-${item.id}`}
            className="h-full"
            name={item.name}
            description={item.description}
            // La foto es ilustrativa: el nombre ya dice qué es.
            imageSrc={item.image ?? IMAGEN_PRODUCTO_POR_DEFECTO}
            imageAlt=""
            href={rutaProducto(item.id, item.kind)}
            isFeatured={item.isFeatured}
            isOnSale={item.isOnSale}
            onAdd={() =>
              abrirCompraRapida({ kind: item.kind, id: item.id, name: item.name, image: item.image })
            }
          />
        ))}
      />
    </section>
  );
}
