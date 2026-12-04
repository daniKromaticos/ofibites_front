import { ReactNode } from "react";

import { BookOpen, Grid3x3, Headphones, Receipt, ReceiptText, ShoppingCart, UtensilsCrossed } from "lucide-react";

import { OrAccountMenuItem, OrAppSidebarItem } from "@/ui/atomic";

// Navegación del cliente, compartida por /dashboard, /ordenar y su layout (`(cliente)/layout.tsx`).
export const RUTA_DASHBOARD = "/dashboard";
export const RUTA_ORDENAR = "/ordenar";
export const RUTA_PEDIDOS = "/pedidos";
export const RUTA_ADMINISTRACION = "/administracion";
/** "Mi perfil" (T-30), desde el menú de cuenta del avatar. La sección va en `?seccion=` (ver `rutaPerfil`). */
export const RUTA_PERFIL = "/perfil";

export const NAV_ITEMS_CLIENTE: OrAppSidebarItem[] = [
  { key: "dashboard", label: "Dashboard", description: "Resumen y pedidos en curso", href: RUTA_DASHBOARD, icon: <Grid3x3 /> },
  { key: "ordenar", label: "Ordenar", description: "Propuestas para cada momento del día", href: RUTA_ORDENAR, icon: <UtensilsCrossed /> },
  { key: "pedidos", label: "Pedidos", description: "Historial de pedidos por sede y departamento", href: RUTA_PEDIDOS, icon: <ReceiptText /> },
  {
    key: "administracion",
    label: "Administración",
    description: "Usuarios, sedes y datos",
    href: RUTA_ADMINISTRACION,
    icon: <BookOpen />,
  },
  // Figma: aún sin pantalla. Sin `href`, el sidebar los muestra "Próximamente" (sin navegación) para todos los roles.
  { key: "facturas", label: "Facturas", description: "Facturas y pagos", icon: <Receipt /> },
  { key: "soporte", label: "Soporte", description: "Consultas y reclamos", icon: <Headphones /> },
];

/**
 * Ítems del sidebar para la membresía activa: oculta "Administración" a quien no sea `COMPANY_ADMIN` (T-29f).
 * `/administracion` ya se protege con su propia guarda; esto solo evita mostrar el ítem a quien no la puede usar.
 */
export function navItemsCliente(isCompanyAdmin: boolean): OrAppSidebarItem[] {
  return isCompanyAdmin
    ? NAV_ITEMS_CLIENTE
    : NAV_ITEMS_CLIENTE.filter((item) => item.key !== "administracion");
}

// Rutas que la app enlaza fuera del menú (top bar).
export const RUTA_CARRITO = "/carrito";

/** Checkout: paso 1 "Entrega" (`/checkout`), paso 2 "Revisión" y "Pedido confirmado". */
export const RUTA_CHECKOUT = "/checkout";
export const RUTA_CHECKOUT_REVISION = "/checkout/revision";

/** "Pedido confirmado" de un pedido recién creado en el checkout. */
export function rutaPedidoConfirmado(orderId: string): string {
  return `${RUTA_CHECKOUT}/confirmado/${encodeURIComponent(orderId)}`;
}
/**
 * Menú de cuenta del avatar de la top bar (T-25). Sin `href`, la opción sale deshabilitada con "Próximamente": al crear
 * su pantalla, basta con añadir el `href` (y la ruta a `RUTAS_CON_PAGINA` y `PAGINAS_CLIENTE`).
 */
export const MENU_CUENTA_CLIENTE: OrAccountMenuItem[] = [
  { key: "perfil", label: "Mi perfil", href: RUTA_PERFIL },
  { key: "empresa", label: "Datos de la empresa" },
  { key: "pagos", label: "Métodos de pago" },
];

/** Ficha de un producto del catálogo (el "+" de Ordenar). Provisional hasta su tarea. */
export const RUTA_PRODUCTO = "/producto";

/** Detalle de un pedido (Figma 3568:1611, T-28b): `/pedidos/<id>`. */
export function rutaPedido(id: string): string {
  return `${RUTA_PEDIDOS}/${encodeURIComponent(id)}`;
}

/** Editor "Repetir pedido" (Figma 3730:3130, T-38d): `/pedidos/<id>/repetir`. Sustituye al modal de confirmación. */
export function rutaRepetirPedido(id: string): string {
  return `${rutaPedido(id)}/repetir`;
}

/**
 * Detalle del pedido con "Registrar el pago" abierto (T-06d): `?pagar=1`. `volver` (solo rutas propias, p. ej.
 * `/carrito` desde el aviso de factura vencida) añade "Volver al carrito" tras enviar el comprobante.
 */
export function rutaPagarFactura(orderId: string, volver?: string): string {
  const query = new URLSearchParams({ pagar: "1" });
  if (volver) query.set("volver", volver);
  return `${rutaPedido(orderId)}?${query.toString()}`;
}

/** Secciones de "Mi perfil" con pantalla (fase 1 + T-30f + T-31b + T-32b). Última pestaña del Figma. */
export type SeccionPerfil = "datos" | "contrasena" | "notificaciones" | "sedes" | "indicadores";

/** `?seccion=` de Mi perfil: `contrasena`, `notificaciones`, `sedes`, `indicadores` o, por defecto, `datos`. */
export function parseSeccionPerfil(value: unknown): SeccionPerfil {
  if (value === "contrasena" || value === "notificaciones" || value === "sedes" || value === "indicadores") {
    return value;
  }
  return "datos";
}

/** Enlace a una sección de Mi perfil (`/perfil` para Datos básicos, `/perfil?seccion=contrasena`). */
export function rutaPerfil(seccion: SeccionPerfil = "datos"): string {
  return seccion === "datos" ? RUTA_PERFIL : `${RUTA_PERFIL}?seccion=${seccion}`;
}

/** "Añadir usuario" (Figma `3463:2225`, T-29b): `/administracion/nuevo`. */
export const RUTA_ADMINISTRACION_NUEVO = `${RUTA_ADMINISTRACION}/nuevo`;

/** "Editar usuario" de un miembro de la empresa (Figma `3511:9089`, T-29b): `/administracion/<id>`. */
export function rutaMiembro(id: string): string {
  return `${RUTA_ADMINISTRACION}/${encodeURIComponent(id)}`;
}

/**
 * Rutas del grupo que ya tienen página. Un enlace que llega de la API (p. ej. el `link` de una notificación,
 * `/pedidos/<id>`) solo se sigue si cae aquí: al crear una página nueva del grupo, añádela.
 */
const RUTAS_CON_PAGINA = [
  RUTA_DASHBOARD,
  RUTA_ORDENAR,
  RUTA_PRODUCTO,
  RUTA_CARRITO,
  RUTA_CHECKOUT,
  RUTA_PEDIDOS,
  RUTA_ADMINISTRACION,
  RUTA_PERFIL,
];

/** `true` si `link` (ruta relativa) lleva a una página del cliente que existe. */
export function tienePaginaCliente(link: string): boolean {
  const pathname = link.split(/[?#]/)[0];
  return RUTAS_CON_PAGINA.some((ruta) => pathname === ruta || pathname.startsWith(`${ruta}/`));
}

/** Tipo de ítem del catálogo que abre la ficha: el id de un combo no es un id de producto. */
export type TipoFicha = "product" | "combo";

/** Ficha de un ítem del catálogo: `/producto/<id>` o, si es un combo, `/producto/<id>?tipo=combo`. */
export function rutaProducto(id: string, tipo: TipoFicha = "product"): string {
  const ruta = `${RUTA_PRODUCTO}/${encodeURIComponent(id)}`;
  return tipo === "combo" ? `${ruta}?tipo=combo` : ruta;
}

/** `?tipo=` de la ficha: `combo` o, por defecto, producto. */
export function parseTipoFicha(value: unknown): TipoFicha {
  return value === "combo" ? "combo" : "product";
}

/** Página del grupo `(cliente)`: título (e icono) de la top bar y, si está en el menú, su ítem activo. */
export interface PaginaCliente {
  href: string;
  label: string;
  icon?: ReactNode;
  /** `key` del ítem del sidebar que se marca como activo. Sin valor, ninguno. */
  navKey?: string;
}

/**
 * Páginas del cliente para el layout compartido. **Toda página nueva del grupo `(cliente)` debe entrar aquí**:
 * si no, la top bar muestra "Ofibites" y ningún ítem activo. Una ruta hija (`/pedidos/<id>`) cuenta como la de
 * su `href` salvo que tenga entrada propia (gana la más larga).
 */
export const PAGINAS_CLIENTE: PaginaCliente[] = [
  // "Pedidos" (/pedidos) y "Administración" ya salen de NAV_ITEMS_CLIENTE (sidebar); sus h1 propios ("Pedidos
  // realizados", "Añadir usuario"...) y las rutas hijas (`/pedidos/<id>`, `/administracion/<id>`) heredan
  // este título: mismo patrón que `/checkout/confirmado/<id>` con "Checkout".
  // Los ítems "Próximamente" (sin `href`) no tienen página: no entran.
  ...NAV_ITEMS_CLIENTE.flatMap(({ href, label, icon, key }) =>
    href ? [{ href, label, icon, navKey: key }] : [],
  ),
  { href: RUTA_CARRITO, label: "Carrito", icon: <ShoppingCart /> },
  // Figma 3462:2094: título "Checkout" con el icono de Ordenar, que sigue activo en el sidebar.
  { href: RUTA_CHECKOUT, label: "Checkout", icon: <UtensilsCrossed />, navKey: "ordenar" },
  // Se llega desde Ordenar: su ítem sigue activo.
  { href: RUTA_PRODUCTO, label: "Detalle del producto", icon: <UtensilsCrossed />, navKey: "ordenar" },
  // Figma 3651:1921: título "Mi perfil" con el icono de libro; ningún ítem del sidebar activo.
  { href: RUTA_PERFIL, label: "Mi perfil", icon: <BookOpen /> },
];

const TITULO_POR_DEFECTO = "Ofibites";

/** Página del cliente en la que se está (por `pathname`), con respaldo para una ruta no listada. */
export function paginaClienteActual(pathname: string): PaginaCliente {
  const pagina = PAGINAS_CLIENTE.filter(
    ({ href }) => pathname === href || pathname.startsWith(`${href}/`),
  ).sort((a, b) => b.href.length - a.href.length)[0];
  return pagina ?? { href: pathname, label: TITULO_POR_DEFECTO };
}

/**
 * Mapeo de las categorías del dashboard (id de la card "Explorar") al slug de la `Section` del catálogo
 * (`GET /catalog`, T-19), que es lo que Ordenar lee en `?categoria=<slug>`. Hoy coinciden; si el back usa
 * otros slugs (p. ej. `desayuno`), solo se cambia el valor aquí. Un slug que el catálogo no tenga (404) hace
 * que Ordenar muestre "Todos" con un aviso.
 */
export const CATEGORIAS_ORDENAR = {
  bebidas: "bebidas",
  desayunos: "desayunos",
} as const;

export type CategoriaOrdenar = keyof typeof CATEGORIAS_ORDENAR;

/** Categoría del dashboard con enlace a Ordenar. Un valor desconocido se ignora. */
export function parseCategoriaOrdenar(value: unknown): CategoriaOrdenar | undefined {
  return typeof value === "string" && value in CATEGORIAS_ORDENAR ? (value as CategoriaOrdenar) : undefined;
}

/** Ordenar filtrado por la sección del catálogo que corresponde a una categoría del dashboard. */
export function rutaOrdenarCategoria(categoria: CategoriaOrdenar): string {
  return `${RUTA_ORDENAR}?categoria=${CATEGORIAS_ORDENAR[categoria]}`;
}

