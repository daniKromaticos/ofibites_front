// Datos de ejemplo para el catálogo (T-02)
import { BookOpen, FileText, Grid3x3, Headphones, Receipt, Truck, UtensilsCrossed } from "lucide-react";

import {
  OrAccountMenuItem,
  OrAccountMenuUser,
  OrAppSidebarItem,
  OrAppSidebarUser,
  OrCartPopoverLine,
  OrNotificationsPopoverItem,
} from "@/ui/atomic";

export const SAMPLE_NAV_ITEMS: OrAppSidebarItem[] = [
  {
    key: "dashboard",
    label: "Dashboard",
    description: "Resumen y pedidos en curso",
    href: "/dev/ui#dashboard",
    icon: <Grid3x3 />,
  },
  {
    key: "ordenar",
    label: "Ordenar",
    description: "Propuestas para cada momento del día",
    href: "/dev/ui#ordenar",
    icon: <UtensilsCrossed />,
  },
  {
    key: "pedidos",
    label: "Pedidos",
    description: "Historial de pedidos por sede y departamento",
    href: "/dev/ui#pedidos",
    icon: <FileText />,
  },
  {
    key: "administracion",
    label: "Administración",
    description: "Usuarios, sedes y datos",
    href: "/dev/ui#administracion",
    icon: <BookOpen />,
  },
  // Sin `href`: "Próximamente".
  { key: "facturas", label: "Facturas", description: "Facturas y pagos", icon: <Receipt /> },
  { key: "soporte", label: "Soporte", description: "Consultas y reclamos", icon: <Headphones /> },
];

export const SAMPLE_USER: OrAppSidebarUser = {
  name: "Ma. Gabriela",
  role: "Admin Ofibites",
  avatarSrc: "/images/sample/avatar.webp",
};

export const SAMPLE_PRODUCT = {
  title: "Morning Bite",
  description: "Comienza la jornada con opciones frescas, energéticas y listas para compartir.",
  imageSrc: "/images/products/morning-bite.webp",
  imageAlt: "Caja Morning Bite con croissant, sándwiches, magdalenas, fruta y café",
};

export const SAMPLE_MAIN_BANNER = {
  title: "Coffee Break Ejecutivo",
  subtitle: "Ideal para reuniones de 4 a 15 personas",
  imageSrc: "/images/products/coffee-break-box.webp",
  imageAlt: "Caja de coffee break con bagels, sándwiches y canapés",
  ctaLabel: "Ordenar ahora",
};

export const SAMPLE_SECONDARY_BANNER = {
  title: "Bebidas",
  subtitle: "Bebidas naturales o de contenido saludable",
  imageSrc: "/images/products/bebidas.png",
  imageAlt: "Tres botellas de jugo natural",
};

export const SAMPLE_PROMO_SLIDES = [
  { id: "coffee-break", ...SAMPLE_MAIN_BANNER },
  {
    id: "morning-bite",
    title: "Morning Bite",
    subtitle: "Empieza la jornada con opciones frescas para todo el equipo",
    imageSrc: "/images/products/morning-bite.webp",
    imageAlt: "Caja Morning Bite con croissant, sándwiches, magdalenas, fruta y café",
    ctaLabel: "Ordenar ahora",
  },
];

export const SAMPLE_ACTIVE_ORDER = {
  productName: "Morning bites",
  quantityLabel: "10 boxes",
  etaLabel: "Llega a las 10:30 a. m.",
  statusLabel: "En camino",
  statusIcon: <Truck aria-hidden="true" className="size-3" />,
  progress: 54,
};

export const SAMPLE_ORDERS = [
  {
    id: "56779",
    productName: "Morning bites",
    quantityLabel: "8 boxes",
    statusLabel: "Entregado",
    address: "Av. El Bosque, Torre Principal",
    orderNumber: "56779",
    dateLabel: "4 de Sep",
    dateTime: "2026-09-04T08:15:00-04:00",
  },
  {
    id: "45689",
    productName: "Recharge bites",
    quantityLabel: "9 boxes",
    statusLabel: "Entregado",
    address: "Av. El Bosque, Torre Principal",
    orderNumber: "45689",
    dateLabel: "2 de Sep",
    dateTime: "2026-09-02T14:05:00-04:00",
  },
];

// T-22b: popovers de la top bar.
export const SAMPLE_CART_LINES: OrCartPopoverLine[] = [
  { id: "l1", name: "Morning Bite", imageSrc: "/images/products/morning-bite.webp", detail: "2 unidades · 8 personas" },
  {
    id: "l2",
    name: "Coffee Break Ejecutivo",
    imageSrc: "/images/products/coffee-break-box.webp",
    detail: "1 unidad · 12 personas",
  },
  { id: "l3", name: "Caja bowl saludable", imageSrc: "/images/products/caja-bowl.png", detail: "3 unidades" },
];

const hace = (minutos: number) => new Date(Date.now() - minutos * 60_000).toISOString();

export const SAMPLE_NOTIFICATIONS: OrNotificationsPopoverItem[] = [
  {
    id: "n1",
    message: "Tu pedido #7728950E va en camino. Llega a las 10:30 a. m.",
    isUnread: true,
    orderStatus: "IN_TRANSIT",
    createdAt: hace(12),
    href: "/dev/ui#popovers",
  },
  {
    id: "n2",
    message: "Tu pedido #A1C3E2F4 fue confirmado para el 4 de sep a las 10:30 a. m.",
    isUnread: true,
    orderStatus: "CONFIRMED",
    createdAt: hace(120),
    href: null,
  },
  {
    id: "n3",
    message: "Tu pedido #C4B3A2F1 fue entregado.",
    isUnread: false,
    orderStatus: "DELIVERED",
    createdAt: hace(4 * 24 * 60),
    href: null,
  },
];

// T-25: menú de cuenta del avatar.
export const SAMPLE_ACCOUNT_USER: OrAccountMenuUser = {
  name: "María Gabriela Rodríguez",
  email: "maria.rodriguez@inversiones-delta.com.ve",
  avatarSrc: "/images/sample/avatar.webp",
  companyName: "Inversiones Delta C.A.",
  role: "Comprador",
};

export const SAMPLE_ACCOUNT_ITEMS: OrAccountMenuItem[] = [
  { key: "perfil", label: "Mi perfil" },
  { key: "empresa", label: "Datos de la empresa" },
  { key: "pagos", label: "Métodos de pago" },
];
