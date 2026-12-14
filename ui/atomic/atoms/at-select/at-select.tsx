"use client";

import { cn, Select } from "@heroui/react";

import { useCamposCrema } from "@/shared/context/campos-crema";

import { AtSelectProps } from "./at-select.types";

/**
 * HeroUI fija en línea el ancho de la lista al del trigger, y las opciones largas se cortaban ("Progra…").
 * `minWidth: max-content` deja que la lista crezca hasta mostrar la opción completa sin quedar más estrecha que
 * el trigger (feedback de diseño T-35). Úsalo también en los `Select` de HeroUI que no pasan por `AtSelect`.
 */
export const SELECT_POPOVER_PROPS = {
  style: { minWidth: "max-content" },
} as const;

export function AtSelect<T extends object = object>({
  variant = "bordered",
  radius = "full",
  classNames,
  ...props
}: AtSelectProps<T>) {
  const crema = useCamposCrema();
  return (
    <Select<T>
      variant={variant}
      radius={radius}
      popoverProps={SELECT_POPOVER_PROPS}
      classNames={{
        ...classNames,
        trigger: cn(
          crema
            ? "h-12 min-h-12 bg-background border-small border-border-input px-[18px]"
            : "h-12 min-h-12 bg-content1 border-small border-surface-sand px-[18px]",
          crema
            ? "data-[hover=true]:border-border-input"
            : "data-[hover=true]:border-surface-sand",
          "data-[open=true]:border-primary",
          "data-[focus-visible=true]:ring-2 data-[focus-visible=true]:ring-focus",
          "group-data-[invalid=true]:!border-accent group-data-[invalid=true]:border-2",
          classNames?.trigger,
        ),
        value: cn(
          "text-base font-semibold !text-foreground",
          classNames?.value,
        ),
        selectorIcon: cn("size-5 text-foreground", classNames?.selectorIcon),
      }}
      {...props}
    />
  );
}
