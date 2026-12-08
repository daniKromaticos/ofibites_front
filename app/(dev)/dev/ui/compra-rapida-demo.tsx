"use client";

import { useState } from "react";

import { CatalogItemDetail } from "@/domain/types";
import {
  AtButton,
  MlModifierPicker,
  MlModifierPickerGroup,
  OrQuickAddModal,
  OrQuickAddModalStatus,
} from "@/ui/atomic";

const IMAGEN = "/images/products/morning-bite.webp";

const GRUPOS_DEMO: MlModifierPickerGroup[] = [
  {
    id: "sabor",
    name: "Sabor",
    minSelect: 1,
    maxSelect: 1,
    options: [
      { id: "parchita", name: "Parchita" },
      { id: "mango", name: "Mango" },
      { id: "fresa", name: "Fresa", priceLabel: "+ $1" },
    ],
  },
  {
    id: "extras",
    name: "Extras",
    description: "Para acompañar.",
    minSelect: 0,
    maxSelect: 2,
    options: [
      { id: "hielo", name: "Hielo aparte" },
      { id: "menta", name: "Menta", priceLabel: "+ $0,50" },
      { id: "jengibre", name: "Jengibre", priceLabel: "+ $0,50" },
    ],
  },
];

const JUGO: CatalogItemDetail = {
  id: "demo-jugo",
  kind: "product",
  name: "Bebidas naturales",
  description: "Jugos naturales del día, sin azúcar añadida.",
  images: [IMAGEN],
  isFeatured: false,
  isOnSale: false,
  isNew: false,
  tags: [],
  servingOptions: [
    { sizeId: "s1", label: "Medio litro", servings: null, price: "4.00", isDefault: true },
    { sizeId: "s2", label: "1 litro", servings: null, price: "7.00", isDefault: false },
  ],
  price: null,
  comboItems: [],
  ingredients: [],
  nutrition: null,
  hasRequiredModifiers: true,
  modifierGroups: [
    {
      id: "sabor",
      name: "Sabor",
      description: null,
      minSelect: 1,
      maxSelect: 1,
      modifiers: [
        { id: "parchita", name: "Parchita", priceAdjustment: "0.00", isDefault: false, sizePrices: [] },
        { id: "mango", name: "Mango", priceAdjustment: "0.00", isDefault: false, sizePrices: [] },
        {
          id: "fresa",
          name: "Fresa",
          priceAdjustment: "1.00",
          isDefault: false,
          sizePrices: [{ productSizeId: "s2", priceAdjustment: "1.50" }],
        },
      ],
    },
  ],
  recommendations: [],
};

/** `MlModifierPicker` suelto y `OrQuickAddModal` con datos de ejemplo y sus estados (sin API). */
export function CompraRapidaDemo() {
  const [valor, setValor] = useState<Record<string, string[]>>({ sabor: [], extras: [] });
  const [conErrores, setConErrores] = useState(false);
  const [abierto, setAbierto] = useState(false);
  const [estado, setEstado] = useState<OrQuickAddModalStatus>("ready");
  const [anadido, setAnadido] = useState("");

  const abrir = (siguiente: OrQuickAddModalStatus) => {
    setEstado(siguiente);
    setAnadido("");
    setAbierto(true);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex max-w-[520px] flex-col gap-4 rounded-card bg-content1 p-6">
        <MlModifierPicker
          groups={GRUPOS_DEMO}
          value={valor}
          onChange={setValor}
          errors={conErrores && valor.sabor.length === 0 ? { sabor: "Elige una opción de Sabor." } : undefined}
        />
        <AtButton size="sm" variant="bordered" className="w-fit" onPress={() => setConErrores((v) => !v)}>
          {conErrores ? "Ocultar errores" : "Mostrar errores"}
        </AtButton>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <AtButton size="sm" onPress={() => abrir("ready")} aria-haspopup="dialog">
          Compra rápida: jugo
        </AtButton>
        <AtButton size="sm" variant="bordered" onPress={() => abrir("loading")} aria-haspopup="dialog">
          Cargando
        </AtButton>
        <AtButton size="sm" variant="bordered" onPress={() => abrir("error")} aria-haspopup="dialog">
          Error al cargar
        </AtButton>
        {anadido && <p className="text-sm text-muted">{`Añadido: ${anadido}`}</p>}
      </div>
      <OrQuickAddModal
        isOpen={abierto}
        onOpenChange={setAbierto}
        preview={{ name: JUGO.name, imageSrc: IMAGEN }}
        status={estado}
        item={estado === "ready" ? JUGO : undefined}
        onRetry={() => setEstado("ready")}
        onAdd={(_body, descripcion) => {
          setAnadido(descripcion);
          setAbierto(false);
        }}
      />
    </div>
  );
}
