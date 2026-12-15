import { NotificationPreferenceType } from "@/domain/types";

export type NotificationPreferenceGroup = "pedidos" | "novedades";

export interface NotificationPreferenceCatalogItem {
  type: NotificationPreferenceType;
  label: string;
  description: string;
  group: NotificationPreferenceGroup;
}

/**
 * Copy exacto del Figma "Perfil · Notificaciones" (`3656:2115`, ver `diseno/figma/textos/perfil.md`).
 * El back solo conoce el `type`; etiquetas y descripciones viven aquí, no en el componente.
 */
export const NOTIFICATION_PREFERENCE_CATALOG: readonly NotificationPreferenceCatalogItem[] = [
  {
    type: "ORDER_CONFIRMED_OR_REJECTED",
    group: "pedidos",
    label: "Confirmación de pedidos",
    description: "Cuando Ofibites confirme, ajuste o rechace un pedido tuyo.",
  },
  {
    type: "ORDER_STATUS_CHANGED",
    group: "pedidos",
    label: "Seguimiento del pedido",
    description: "Cuando pase a en preparación, en camino o entregado.",
  },
  {
    type: "INVOICE_GENERATED",
    group: "pedidos",
    label: "Factura emitida",
    description: "Cuando se emita la factura de uno de tus pedidos.",
  },
  {
    type: "INVOICE_DUE_SOON_OR_OVERDUE",
    group: "pedidos",
    label: "Vencimiento de facturas",
    description: "Te avisamos 3 días antes y el día en que vence.",
  },
  {
    type: "PAYMENT_STATUS_CHANGED",
    group: "pedidos",
    label: "Estado de los pagos",
    description: "Cuando registremos, validemos o rechacemos un comprobante que subiste.",
  },
  {
    type: "NEW_ASSORTMENT",
    group: "novedades",
    label: "Nuevos surtidos",
    description: "Cuando sumemos un surtido o una línea nueva al catálogo.",
  },
  {
    type: "QUICK_COFFEE_BREAK_OPTIONS",
    group: "novedades",
    label: "Opciones rápidas",
    description: "Ideas de coffee break para resolver pedidos de último momento.",
  },
  {
    type: "SUGGESTION_FOR_YOU",
    group: "novedades",
    label: "Recomendaciones",
    description: "Ideas según lo que más pide tu equipo.",
  },
  {
    type: "TERMS_CHANGES",
    group: "novedades",
    label: "Cambios en el servicio",
    description: "Ajustes en precios, zonas de entrega o tiempos.",
  },
];

/** Encabezado y badge de cada grupo (cabecera de su tabla en el Figma). */
export const NOTIFICATION_PREFERENCE_GROUP_INFO: Record<
  NotificationPreferenceGroup,
  { heading: string; badge: string }
> = {
  pedidos: { heading: "Pedidos y facturas", badge: "Siempre activas en la plataforma" },
  novedades: { heading: "Novedades y recomendaciones", badge: "Opcionales" },
};

/** Orden de los grupos en la pantalla: pedidos primero, luego novedades. */
export const NOTIFICATION_PREFERENCE_GROUPS: readonly NotificationPreferenceGroup[] = ["pedidos", "novedades"];

export function notificationPreferencesByGroup(
  group: NotificationPreferenceGroup,
): NotificationPreferenceCatalogItem[] {
  return NOTIFICATION_PREFERENCE_CATALOG.filter((item) => item.group === group);
}

/** En el grupo "pedidos" el canal de plataforma siempre está activo y no se puede editar (ver el back, T-30e). */
export function isPlatformChannelLocked(group: NotificationPreferenceGroup): boolean {
  return group === "pedidos";
}

export const NOTIFICATION_PREFERENCES_INTRO = "Define cómo quieres recibir cada aviso.";

export const NOTIFICATION_PREFERENCES_FOOTER_NOTE =
  "Los avisos de pedidos y facturas siempre aparecen en notificaciones porque forman parte del servicio. Tú decides si además los recibes por correo.";

export const NOTIFICATION_PREFERENCES_SAVE_NOTE = "Los cambios aplican solo a tu usuario.";
