"use client";

import { cn, Textarea } from "@heroui/react";

import { useCamposCrema } from "@/shared/context/campos-crema";

import { AtTextareaProps } from "./at-textarea.types";

type TextareaSlots = NonNullable<AtTextareaProps["classNames"]>;

// Mismo estilo base que AtInput (fondo, borde, foco) sin la altura fija; radio de control (12px).
// Superficie blanca por defecto; con `CamposCrema` fondo crema y borde border-input.
function baseSlots(crema: boolean): TextareaSlots {
  return {
    inputWrapper: [
      crema
        ? "bg-background border-small border-border-input"
        : "bg-content1 border-small border-surface-sand",
      crema
        ? "data-[hover=true]:border-border-input"
        : "data-[hover=true]:border-surface-sand",
      "group-data-[focus=true]:border-primary",
      "group-data-[focus=true]:ring-1 group-data-[focus=true]:ring-focus",
      // Error igual que AtInput: borde accent de 2 px (1 px + sombra interior) y texto en accent.
      "group-data-[invalid=true]:!border-accent group-data-[invalid=true]:shadow-[inset_0_0_0_1px_var(--color-accent)]",
    ].join(" "),
    input: [
      "text-foreground placeholder:text-placeholder",
      "group-data-[invalid=true]:!text-foreground group-data-[invalid=true]:placeholder:!text-placeholder",
    ].join(" "),
    label: "group-data-[invalid=true]:!text-accent",
    errorMessage: [
      "flex items-center gap-2 text-[13px] font-semibold text-accent",
      "before:size-[7px] before:shrink-0 before:rounded-full before:bg-accent before:content-['']",
    ].join(" "),
  };
}

function mergeSlots(...slotSets: (TextareaSlots | undefined)[]): TextareaSlots {
  const merged: Record<string, string> = {};
  for (const slots of slotSets) {
    if (!slots) continue;
    for (const [key, value] of Object.entries(slots)) {
      merged[key] = cn(merged[key], value) ?? "";
    }
  }
  return merged as TextareaSlots;
}

export function AtTextarea({
  variant = "bordered",
  radius = "md",
  classNames,
  ...props
}: AtTextareaProps) {
  const crema = useCamposCrema();
  return (
    <Textarea
      variant={variant}
      radius={radius}
      classNames={mergeSlots(baseSlots(crema), classNames)}
      {...props}
    />
  );
}
