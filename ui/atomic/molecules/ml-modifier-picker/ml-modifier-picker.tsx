"use client";

import { useId } from "react";

import { cn } from "@heroui/react";
import { Check } from "lucide-react";

import { MlModifierPickerGroup, MlModifierPickerProps } from "./ml-modifier-picker.types";

/** Valor del radio "Ninguna" de un grupo opcional de elección única. */
const NINGUNA = "";

/** "Obligatorio", "Obligatorio · elige 2", "Opcional", "Opcional · hasta 3". */
function reglaGrupo({ minSelect, maxSelect }: MlModifierPickerGroup): string {
  if (minSelect === 0) return maxSelect > 1 ? `Opcional · hasta ${maxSelect}` : "Opcional";
  if (maxSelect === 1) return "Obligatorio";
  return minSelect === maxSelect
    ? `Obligatorio · elige ${minSelect}`
    : `Obligatorio · de ${minSelect} a ${maxSelect}`;
}

const FILA = cn(
  "flex min-h-11 cursor-pointer items-center gap-3 rounded-control border bg-content1 px-3.5 py-2",
  "transition-[border-color,box-shadow,background-color] duration-(--duration-instant) ease-out",
  "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus",
);

/**
 * Selector de opciones de un producto (T-51, "Sabor" de un jugo): por grupo, nombre, regla ("Obligatorio",
 * "Opcional · hasta N") y sus opciones con el recargo. Con `maxSelect` 1 son radios nativos (Tab entra al grupo y las
 * flechas cambian; un grupo opcional suma "Ninguna" para poder quitar la elección); con más, casillas que se bloquean
 * al llegar al tope. Controlado (`value`/`onChange`) y sin datos propios: el error por grupo lo decide quien lo usa.
 * Cada grupo lleva `data-modifier-group` para enfocar su primera opción desde fuera.
 */
export function MlModifierPicker({
  groups,
  value,
  onChange,
  errors,
  isDisabled = false,
  className,
}: MlModifierPickerProps) {
  const uid = useId();

  return (
    <div className={cn("flex flex-col gap-5", className)}>
      {groups.map((group) => {
        const groupId = `${uid}-${group.id}`;
        const reglaId = `${groupId}-regla`;
        const descripcionId = `${groupId}-descripcion`;
        const errorId = `${groupId}-error`;
        const error = errors?.[group.id];
        const elegidas = value[group.id] ?? [];
        const esUnica = group.maxSelect === 1;
        const enTope = !esUnica && elegidas.length >= group.maxSelect;
        const describedBy = [reglaId, group.description && descripcionId, error && errorId]
          .filter(Boolean)
          .join(" ");

        const elegir = (optionId: string, marcado: boolean) => {
          let siguientes: string[];
          if (esUnica) siguientes = optionId === NINGUNA ? [] : [optionId];
          else if (marcado) siguientes = [...elegidas, optionId].slice(0, group.maxSelect);
          else siguientes = elegidas.filter((id) => id !== optionId);
          onChange({ ...value, [group.id]: siguientes });
        };

        const opciones = esUnica && group.minSelect === 0
          ? [{ id: NINGUNA, name: "Ninguna", priceLabel: undefined }, ...group.options]
          : group.options;

        return (
          <div
            key={group.id}
            data-modifier-group={group.id}
            role={esUnica ? "radiogroup" : "group"}
            aria-labelledby={`${groupId}-nombre`}
            aria-describedby={describedBy}
            // `aria-invalid`/`aria-required` solo valen en `radiogroup` (no en `group`); en las casillas el error
            // llega por `aria-describedby`.
            aria-invalid={esUnica && error ? true : undefined}
            aria-required={(esUnica && group.minSelect > 0) || undefined}
            className="flex flex-col gap-3"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <p id={`${groupId}-nombre`} className="text-sm font-bold leading-[22px] text-primary">
                {group.name}
              </p>
              <p
                id={reglaId}
                className={cn(
                  "text-xs leading-[18px]",
                  group.minSelect > 0
                    ? "rounded-full bg-surface-sand px-2.5 py-px font-semibold text-brand"
                    : "font-medium text-muted",
                )}
              >
                {reglaGrupo(group)}
              </p>
            </div>
            {group.description && (
              <p id={descripcionId} className="-mt-1.5 text-xs leading-[18px] text-muted">
                {group.description}
              </p>
            )}

            <div className="grid gap-2 sm:grid-cols-2">
              {opciones.map((option) => {
                const seleccionada =
                  option.id === NINGUNA ? elegidas.length === 0 : elegidas.includes(option.id);
                const bloqueada = isDisabled || (enTope && !seleccionada);
                return (
                  <label
                    key={option.id || "ninguna"}
                    className={cn(
                      FILA,
                      seleccionada
                        ? "border-brand bg-brand-soft/25 shadow-[inset_0_0_0_1px_var(--color-brand)]"
                        : "border-surface-sand hover:border-border-input",
                      error && !seleccionada && "border-accent",
                      bloqueada && "cursor-not-allowed opacity-disabled hover:border-surface-sand",
                    )}
                  >
                    <input
                      type={esUnica ? "radio" : "checkbox"}
                      name={groupId}
                      value={option.id}
                      checked={seleccionada}
                      disabled={bloqueada}
                      onChange={(event) => elegir(option.id, event.target.checked)}
                      className="peer sr-only"
                    />
                    {esUnica ? (
                      <span
                        aria-hidden="true"
                        className={cn(
                          "grid size-[18px] shrink-0 place-items-center rounded-full border-1.5",
                          seleccionada ? "border-primary" : "border-border-input",
                        )}
                      >
                        <span
                          className={cn(
                            "size-2.5 rounded-full bg-primary transition-transform duration-(--duration-instant) ease-out",
                            seleccionada ? "scale-100" : "scale-0",
                          )}
                        />
                      </span>
                    ) : (
                      <span
                        aria-hidden="true"
                        className={cn(
                          "grid size-[18px] shrink-0 place-items-center rounded-[5px] border-1.5",
                          "transition-colors duration-(--duration-instant) ease-out",
                          seleccionada
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border-input",
                        )}
                      >
                        {seleccionada && <Check className="size-3" strokeWidth={3.5} />}
                      </span>
                    )}
                    <span className="min-w-0 flex-1 text-sm font-semibold leading-5 text-foreground">
                      {option.name}
                    </span>
                    {option.priceLabel && (
                      <span className="shrink-0 text-[13px] font-semibold tabular-nums text-muted">
                        {option.priceLabel}
                      </span>
                    )}
                  </label>
                );
              })}
            </div>

            {error && (
              <p
                id={errorId}
                className={cn(
                  "flex items-center gap-2 px-1 text-[13px] font-semibold text-accent",
                  "before:size-[7px] before:shrink-0 before:rounded-full before:bg-accent before:content-['']",
                )}
              >
                {error}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
