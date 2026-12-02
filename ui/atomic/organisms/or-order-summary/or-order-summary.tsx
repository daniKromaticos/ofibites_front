import Image from "next/image";

import { cn } from "@heroui/react";

import { OrOrderSummaryProps } from "./or-order-summary.types";

/**
 * Resumen lateral del pedido (Figma 3462:2094, 3465:2846 y 3465:3585): título, conteo, líneas con foto, cantidad y
 * subtotal, filas de importes y el total grande. Todos los importes llegan formateados: los calcula el servidor.
 * El pie (`children`) lleva las acciones de cada paso.
 * `variant="order"` (detalle del pedido, Figma 3632:1686): sin separador bajo el título, filas en peso regular con la
 * etiqueta en `placeholder`, separador `surface-sand` antes del total, "Total" de 14 px y el importe de 22 px.
 */
export function OrOrderSummary({
  title = "Resumen del pedido",
  titleId,
  countLabel,
  subtitle,
  header,
  lines = [],
  rows,
  totalLabel,
  children,
  className,
  variant = "default",
  isUpdating = false,
}: OrOrderSummaryProps) {
  const esPedido = variant === "order";
  /**
   * Caja de cada importe, igual con o sin `isUpdating`: con él se atenúa a `muted` (sigue en AA sobre blanco) y le
   * pasa el brillo `ofi-busy` tras `--busy-delay`. `clip-path` recorta la franja sin tocar la línea base.
   */
  const valorAtenuado = "relative [clip-path:inset(0)] transition-colors duration-(--duration-fast) ease-out";
  return (
    <aside
      aria-labelledby={titleId}
      aria-busy={isUpdating || undefined}
      className={cn("flex flex-col rounded-card bg-content1 p-5 sm:p-6", className)}
    >
      {/* Sin separador bajo la cabecera (título + "Entrega en"): la lista o las filas que siguen ya traen su py-4. */}
      <div className={cn("flex flex-col gap-0.5", esPedido && "pb-2")}>
        <h2 id={titleId} className="font-display text-xl font-bold leading-7 text-foreground">
          {title}
        </h2>
        {countLabel && <p className="text-xs leading-5 text-subtle">{countLabel}</p>}
        {subtitle && <p className="text-xs leading-5 text-brand">{subtitle}</p>}
      </div>

      {header && <div className="border-b border-surface-sand py-4">{header}</div>}

      {lines.length > 0 && (
        <ul aria-label="Productos" className="flex flex-col gap-3.5 border-b border-surface-sand py-4">
          {lines.map((line) => (
            <li key={line.id} className="flex items-center gap-3">
              <span className="relative size-9 shrink-0 overflow-hidden rounded-md bg-surface-sand">
                <Image src={line.imageSrc} alt="" fill sizes="36px" className="object-cover" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-xs font-semibold leading-[18px] text-foreground">{line.name}</span>
                <span className="text-[11px] leading-4 text-subtle">{line.detail}</span>
                {line.notice && (
                  <span className="text-[11px] font-semibold leading-4 text-danger-700">{line.notice}</span>
                )}
              </span>
              <span className="shrink-0 text-xs font-semibold tabular-nums text-foreground">{line.subtotalLabel}</span>
            </li>
          ))}
        </ul>
      )}

      <dl
        className={cn(
          "flex flex-col border-b text-[13px] leading-5",
          esPedido ? "gap-2.5 border-surface-sand pb-4 pt-2" : "gap-2 border-surface-sand py-4",
        )}
      >
        {rows.map((row) => (
          <div key={row.label} className="flex items-baseline justify-between gap-4">
            <dt
              className={
                esPedido ? "text-placeholder" : "font-sans text-[15px] font-normal leading-none text-primary/70"
              }
            >
              {row.label}
            </dt>
            <dd
              className={cn(
                "tabular-nums",
                valorAtenuado,
                esPedido ? "font-normal" : "font-semibold",
                isUpdating
                  ? "ofi-busy text-muted delay-(--busy-delay)"
                  : row.isHighlighted
                    ? "text-accent"
                    : "text-foreground",
              )}
            >
              {row.value}
            </dd>
          </div>
        ))}
      </dl>

      <dl className="flex items-baseline justify-between gap-4 pb-5 pt-4">
        <dt className={cn("font-semibold text-foreground", esPedido ? "text-sm" : "text-[15px]")}>Total</dt>
        <dd
          className={cn(
            "font-black tracking-[-0.01em] tabular-nums",
            valorAtenuado,
            isUpdating ? "ofi-busy text-muted delay-(--busy-delay)" : "text-foreground",
            esPedido ? "text-[22px] leading-7" : "text-[26px] leading-8",
          )}
        >
          {isUpdating && <span className="sr-only">Recalculando el total: </span>}
          {totalLabel}
        </dd>
      </dl>

      {children && <div className="flex flex-col gap-3">{children}</div>}
    </aside>
  );
}
