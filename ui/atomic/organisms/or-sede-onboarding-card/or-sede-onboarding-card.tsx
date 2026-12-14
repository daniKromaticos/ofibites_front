"use client";

import { cn } from "@heroui/react";
import { MapPin, Pencil, Trash2 } from "lucide-react";

import { OrSedeOnboardingCardProps } from "./or-sede-onboarding-card.types";

const BOTON_ICONO =
  "flex size-8 shrink-0 items-center justify-center rounded-full outline-none transition-colors " +
  "hover:bg-background focus-visible:ring-2 focus-visible:ring-focus";

/**
 * Card de una sede en el paso «Directorio de entrega» del onboarding (Figma `3392:3025`): pin, nombre, editar y
 * eliminar con icono, dirección en una línea y, debajo, teléfono y chip del tipo. En Mi perfil se usa `OrAddressCard`.
 */
export function OrSedeOnboardingCard({
  label,
  addressLine,
  phone,
  typeLabel,
  onEdit,
  onDelete,
  className,
}: OrSedeOnboardingCardProps) {
  return (
    <article
      className={cn("flex flex-col gap-1 rounded-card border border-border-subtle bg-content1 px-4 py-3.5", className)}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <MapPin aria-hidden="true" className="size-4 shrink-0 text-accent" />
          <h3 className="min-w-0 text-[17px] font-semibold leading-6 text-foreground">{label}</h3>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Editar ${label}`}
            className={cn(BOTON_ICONO, "text-ghost-foreground")}
          >
            <Pencil aria-hidden="true" className="size-4" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Eliminar ${label}`}
            className={cn(BOTON_ICONO, "text-accent")}
          >
            <Trash2 aria-hidden="true" className="size-4" />
          </button>
        </div>
      </div>
      <p className="text-[15px] leading-6 text-muted">{addressLine}</p>
      {(phone || typeLabel) && (
        <p className="flex flex-wrap items-center gap-2 text-[15px] leading-6 text-muted">
          {phone && <span>{phone}</span>}
          {phone && typeLabel && (
            <span aria-hidden="true" className="text-[13px]">
              ·
            </span>
          )}
          {typeLabel && (
            <span className="rounded-full bg-brand-tint px-4 py-px text-[13px] font-semibold leading-5 text-brand">
              {typeLabel}
            </span>
          )}
        </p>
      )}
    </article>
  );
}
