"use client";

import { ReactNode, useState } from "react";

import { Bell, ClipboardList, Grid3x3, ShoppingCart, Truck } from "lucide-react";

import { checkPasswordRules, getPasswordStrength } from "@/shared/utils";
import {
  AtAvatar,
  AtIconButton,
  AtPasswordToggle,
  AtProgress,
  AtSkeleton,
  AtTextLink,
  AtTooltip,
  MlActiveOrderCard,
  MlEmptyState,
  MlFilterChips,
  MlGreetingCard,
  MlOrderRow,
  MlPasswordChecklist,
  MlPasswordStrengthMeter,
  MlPromoBanner,
  MlQuantityStepper,
  OrAccountMenu,
  OrAppSidebar,
  OrCartPopover,
  OrCartPopoverLine,
  OrNewPasswordForm,
  OrNotificationsPopover,
  OrNotificationsPopoverItem,
  OrProductCard,
  OrPromoCarousel,
  OrRecentOrders,
  TmAppLayout,
} from "@/ui/atomic";

import {
  SAMPLE_ACCOUNT_ITEMS,
  SAMPLE_ACCOUNT_USER,
  SAMPLE_ACTIVE_ORDER,
  SAMPLE_CART_LINES,
  SAMPLE_MAIN_BANNER,
  SAMPLE_NAV_ITEMS,
  SAMPLE_NOTIFICATIONS,
  SAMPLE_ORDERS,
  SAMPLE_PRODUCT,
  SAMPLE_PROMO_SLIDES,
  SAMPLE_SECONDARY_BANNER,
  SAMPLE_USER,
} from "./catalog-data";
import { CompraRapidaDemo } from "./compra-rapida-demo";
import { PagosDemo } from "./pagos-demo";

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="flex flex-col gap-4">
      <h2 id={`${id}-title`} className="font-display text-[28px] font-bold tracking-[-0.04em] text-brand">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Specimen({ label, children }: { label: string; children: ReactNode }) {
  return (
    <figure className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-4">{children}</div>
      <figcaption className="text-xs font-medium text-muted">{label}</figcaption>
    </figure>
  );
}

function StepperDemo({ initial, min, max }: { initial: number; min: number; max: number }) {
  const [value, setValue] = useState(initial);

  return (
    <div className="w-[254px]">
      <MlQuantityStepper value={value} onChange={setValue} min={min} max={max} />
    </div>
  );
}

function ProductCardDemo({ isHovered }: { isHovered?: boolean }) {
  const [quantity, setQuantity] = useState(1);

  return (
    <OrProductCard
      {...SAMPLE_PRODUCT}
      quantity={quantity}
      onQuantityChange={setQuantity}
      maxQuantity={20}
      isHovered={isHovered}
    />
  );
}

const PASSWORD_SAMPLES = ["", "ofibites", "Ofibites2026", "Ofibit3#", "Ofibites2026#"];

const ACTIVE_VARIANTS: { label: string; key?: string }[] = [
  { label: "Dashboard", key: "dashboard" },
  { label: "Ordenar", key: "ordenar" },
  { label: "Pedidos", key: "pedidos" },
  { label: "Administración", key: "administracion" },
  { label: "Sin selección" },
];

/** Carrito con estado local: quitar y vaciar simulan la latencia de la API. */
function CartPopoverDemo() {
  const [lines, setLines] = useState<OrCartPopoverLine[]>(SAMPLE_CART_LINES);
  const [removingLineId, setRemovingLineId] = useState<string | null>(null);
  const [isClearing, setIsClearing] = useState(false);

  return (
    <OrCartPopover
      id="cart-demo"
      count={lines.length * 2}
      status="ready"
      lines={lines}
      cartHref="/dev/ui#popovers"
      browseHref="/dev/ui#popovers"
      removingLineId={removingLineId}
      onRemoveLine={(lineId) => {
        setRemovingLineId(lineId);
        setTimeout(() => {
          setLines((current) => current.filter((line) => line.id !== lineId));
          setRemovingLineId(null);
        }, 500);
      }}
      isClearing={isClearing}
      onClear={() => {
        setIsClearing(true);
        setTimeout(() => {
          setLines([]);
          setIsClearing(false);
        }, 600);
      }}
    />
  );
}

/** Notificaciones con estado local: pulsar marca leída; "Marcar como leídas", todas. */
function NotificationsPopoverDemo() {
  const [items, setItems] = useState<OrNotificationsPopoverItem[]>(SAMPLE_NOTIFICATIONS);
  const unreadCount = items.filter((item) => item.isUnread).length;

  return (
    <OrNotificationsPopover
      id="notifications-demo"
      items={items}
      unreadCount={unreadCount}
      status="ready"
      onSelect={(selected) =>
        setItems((current) =>
          current.map((item) => (item.id === selected.id ? { ...item, isUnread: false } : item)),
        )
      }
      onMarkAllRead={() => setItems((current) => current.map((item) => ({ ...item, isUnread: false })))}
    />
  );
}

/** Menú de cuenta: "Cerrar sesión" simula la latencia del `POST /auth/logout` y vuelve a su estado. */
function AccountMenuDemo({ id, withLink = false }: { id: string; withLink?: boolean }) {
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  return (
    <OrAccountMenu
      id={id}
      user={SAMPLE_ACCOUNT_USER}
      items={
        withLink
          ? SAMPLE_ACCOUNT_ITEMS.map((item, index) => (index === 0 ? { ...item, href: "/dev/ui#account-menu" } : item))
          : SAMPLE_ACCOUNT_ITEMS
      }
      isLoggingOut={isLoggingOut}
      onLogout={() => {
        setIsLoggingOut(true);
        setTimeout(() => setIsLoggingOut(false), 2500);
      }}
    />
  );
}

export function UiCatalog() {
  const [isLayoutSidebarOpen, setLayoutSidebarOpen] = useState(false);
  const [isOpenDemoOpen, setOpenDemoOpen] = useState(true);
  const [filterDemo, setFilterDemo] = useState("todos");

  return (
    <div className="mx-auto flex max-w-[1280px] flex-col gap-14 px-4 py-10 sm:px-8">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-[41px] font-black leading-[55px] tracking-[-0.04em] text-brand">
          Catálogo de componentes
        </h1>
        <p className="text-sm font-semibold text-muted">
          Solo en desarrollo (T-02). Datos de ejemplo; en producción esta ruta responde 404.
        </p>
      </header>

      <Section id="icon-button" title="AtIconButton">
        <div className="flex flex-wrap gap-8 rounded-card bg-content1 p-6">
          <Specimen label="Sin badge">
            <AtIconButton aria-label="Carrito">
              <ShoppingCart aria-hidden="true" />
            </AtIconButton>
            <AtIconButton aria-label="Notificaciones">
              <Bell aria-hidden="true" />
            </AtIconButton>
          </Specimen>
          <Specimen label="Con badge">
            <AtIconButton aria-label="Carrito, 3 productos" badgeContent={3}>
              <ShoppingCart aria-hidden="true" />
            </AtIconButton>
            <AtIconButton aria-label="Notificaciones, 12 sin leer" badgeContent={12}>
              <Bell aria-hidden="true" />
            </AtIconButton>
          </Specimen>
          <Specimen label="Con punto (sin leer)">
            <AtIconButton aria-label="Notificaciones, 2 sin leer" badgeDot badgePing>
              <Bell aria-hidden="true" />
            </AtIconButton>
          </Specimen>
          <Specimen label="Deshabilitado">
            <AtIconButton aria-label="Carrito" isDisabled>
              <ShoppingCart aria-hidden="true" />
            </AtIconButton>
          </Specimen>
        </div>
      </Section>

      <Section id="popovers" title="OrCartPopover · OrNotificationsPopover">
        <div className="flex flex-wrap gap-8 rounded-card bg-content1 p-6">
          <Specimen label="Carrito (quitar, vaciar)">
            <CartPopoverDemo />
          </Specimen>
          <Specimen label="Carrito vacío">
            <OrCartPopover id="cart-empty" status="ready" lines={[]} cartHref="/dev/ui" browseHref="/dev/ui" />
          </Specimen>
          <Specimen label="Carrito cargando">
            <OrCartPopover id="cart-loading" status="loading" lines={[]} cartHref="/dev/ui" browseHref="/dev/ui" />
          </Specimen>
          <Specimen label="Carrito con error">
            <OrCartPopover
              id="cart-error"
              status="error"
              lines={[]}
              cartHref="/dev/ui"
              browseHref="/dev/ui"
              onRetry={() => undefined}
            />
          </Specimen>
          <Specimen label="Sin carrito (403)">
            <OrCartPopover id="cart-403" status="unavailable" lines={[]} cartHref="/dev/ui" browseHref="/dev/ui" />
          </Specimen>
          <Specimen label="Notificaciones">
            <NotificationsPopoverDemo />
          </Specimen>
          <Specimen label="Sin avisos">
            <OrNotificationsPopover id="notifications-empty" items={[]} unreadCount={0} status="ready" />
          </Specimen>
          <Specimen label="Cargando">
            <OrNotificationsPopover id="notifications-loading" items={[]} unreadCount={0} status="loading" />
          </Specimen>
          <Specimen label="Con error">
            <OrNotificationsPopover
              id="notifications-error"
              items={[]}
              unreadCount={0}
              status="error"
              onRetry={() => undefined}
            />
          </Specimen>
        </div>
      </Section>

      <Section id="account-menu" title="OrAccountMenu">
        <div className="flex flex-wrap gap-8 rounded-card bg-content1 p-6">
          <Specimen label="Opciones con «Próximamente» y cerrar sesión (2,5 s)">
            <AccountMenuDemo id="account-demo" />
          </Specimen>
          <Specimen label="«Mi perfil» con href">
            <AccountMenuDemo id="account-demo-link" withLink />
          </Specimen>
          <Specimen label="Sin foto ni empresa">
            <OrAccountMenu
              id="account-demo-min"
              user={{ name: "Luis Pérez", email: "luis@example.com" }}
              items={SAMPLE_ACCOUNT_ITEMS}
            />
          </Specimen>
        </div>
      </Section>

      <Section id="avatar" title="AtAvatar">
        <div className="flex flex-wrap gap-8 rounded-card bg-content1 p-6">
          <Specimen label="Con foto (40 px)">
            <AtAvatar name={SAMPLE_USER.name} src={SAMPLE_USER.avatarSrc} />
          </Specimen>
          <Specimen label="Sin foto: iniciales">
            <AtAvatar name="María Gabriela" />
          </Specimen>
          <Specimen label="Con paréntesis, guion y sin letras">
            <AtAvatar name="Ana Demo (admin)" />
            <AtAvatar name="José-Luis" />
            <AtAvatar name="123" />
          </Specimen>
          <Specimen label="Foto que no carga">
            <AtAvatar name="Luis Pérez" src="/images/sample/no-existe.webp" />
          </Specimen>
        </div>
      </Section>

      <Section id="filter-chips" title="MlFilterChips">
        <div className="max-w-[320px] rounded-card bg-content1 p-6 sm:max-w-none">
          <MlFilterChips
            label="Filtrar recomendaciones"
            options={[
              { value: "todos", label: "Todos" },
              { value: "desayunos", label: "Desayunos" },
              { value: "coffee-break", label: "Coffee break" },
              { value: "bebidas", label: "Bebidas" },
            ]}
            value={filterDemo}
            onChange={setFilterDemo}
          />
        </div>
      </Section>

      <Section id="tooltip" title="AtTooltip">
        <div className="flex flex-wrap items-center gap-8 rounded-card bg-content1 p-6">
          {/* Pasa el cursor o enfoca con Tab: a la derecha, 14 px, fundido + 6 px. */}
          <AtTooltip content="Notificaciones">
            <AtIconButton aria-label="Notificaciones">
              <Bell aria-hidden="true" />
            </AtIconButton>
          </AtTooltip>
          <AtTooltip content="Abre el carrito" isRedundant={false}>
            <AtIconButton aria-label="Carrito">
              <ShoppingCart aria-hidden="true" />
            </AtIconButton>
          </AtTooltip>
        </div>
      </Section>

      <Section id="progress" title="AtProgress">
        <div className="flex max-w-[320px] flex-col gap-6 rounded-card bg-content1 p-6">
          <AtProgress aria-label="Progreso del pedido" value={0} />
          <AtProgress aria-label="Progreso del pedido" value={50} />
          <AtProgress aria-label="Progreso del pedido" value={100} />
          <AtProgress label="Pedido en curso" value={54} showValueLabel />
        </div>
      </Section>

      <Section id="stepper" title="MlQuantityStepper">
        <div className="flex flex-wrap gap-8 rounded-card bg-content1 p-6">
          <Specimen label="En el mínimo (1)">
            <StepperDemo initial={1} min={1} max={10} />
          </Specimen>
          <Specimen label="En medio (5)">
            <StepperDemo initial={5} min={1} max={10} />
          </Specimen>
          <Specimen label="En el máximo (10)">
            <StepperDemo initial={10} min={1} max={10} />
          </Specimen>
        </div>
      </Section>

      <Section id="compra-rapida" title="MlModifierPicker · OrQuickAddModal">
        <CompraRapidaDemo />
      </Section>

      <Section id="text-link" title="AtTextLink · AtPasswordToggle">
        <div className="flex flex-wrap items-center gap-8 rounded-card bg-background p-6">
          <Specimen label="AtTextLink (hereda tamaño y color del contenedor)">
            <p className="text-base font-semibold text-placeholder">
              <AtTextLink href="/login">Volver al inicio de sesión</AtTextLink>
            </p>
          </Specimen>
          <Specimen label="AtPasswordToggle oculta / visible">
            <AtPasswordToggle aria-label="Mostrar contraseña" isVisible={false} />
            <AtPasswordToggle aria-label="Mostrar contraseña" isVisible />
          </Specimen>
        </div>
      </Section>

      <Section id="password" title="MlPasswordStrengthMeter · MlPasswordChecklist · OrNewPasswordForm">
        <div className="grid gap-6 rounded-card bg-background p-6 lg:grid-cols-2">
          {PASSWORD_SAMPLES.map((sample) => (
            <Specimen key={sample || "vacía"} label={sample ? `"${sample}"` : "Vacía"}>
              <div className="flex w-full max-w-[502px] flex-col gap-[14px]">
                <MlPasswordStrengthMeter strength={getPasswordStrength(sample)} />
                <MlPasswordChecklist rules={checkPasswordRules(sample)} showStatus={sample !== ""} />
              </div>
            </Specimen>
          ))}
        </div>
        <div className="max-w-[550px] rounded-card bg-background p-6">
          <OrNewPasswordForm onSubmit={() => undefined} />
        </div>
      </Section>

      <Section id="product-card" title="OrProductCard">
        <div className="flex flex-wrap gap-[27px]">
          <Specimen label="Default">
            <ProductCardDemo />
          </Specimen>
          <Specimen label="Hover (forzado)">
            <ProductCardDemo isHovered />
          </Specimen>
        </div>
      </Section>

      <Section id="promo-banner" title="MlPromoBanner">
        <Specimen label="Principal (main)">
          <MlPromoBanner {...SAMPLE_MAIN_BANNER} />
        </Specimen>
        <Specimen label="Cabecera de sección (hero, Ordenar)">
          <MlPromoBanner
            variant="hero"
            title="Coffee Break Box premium"
            subtitle="Elige la combinación ideal para las reuniones, eventos y pausas de tu equipo."
            imageSrc="/images/banners/ordenar-principal.png"
            imageAlt=""
            ctaLabel="Pedir ahora"
            onCtaPress={() => undefined}
          />
        </Specimen>
        <div className="grid gap-[29px] lg:grid-cols-2">
          <Specimen label="Secundario (imagen al inicio)">
            <MlPromoBanner variant="secondary" {...SAMPLE_SECONDARY_BANNER} />
          </Specimen>
          <Specimen label="Secundario con CTA (imagen al final)">
            <MlPromoBanner
              variant="secondary"
              imagePosition="end"
              ctaLabel="Ver bebidas"
              {...SAMPLE_SECONDARY_BANNER}
            />
          </Specimen>
          <Specimen label="Secundario como enlace (href): pasa el cursor o enfoca con Tab">
            <MlPromoBanner
              variant="secondary"
              href="#"
              linkLabel="Ver bebidas"
              imageHover="tilt"
              {...SAMPLE_SECONDARY_BANNER}
            />
          </Specimen>
        </div>
      </Section>

      <Section id="skeleton" title="AtSkeleton">
        <div className="flex max-w-[320px] flex-col gap-3 rounded-card bg-content1 p-6">
          <AtSkeleton className="h-6 w-40 rounded-full" />
          <AtSkeleton className="h-3 w-full rounded-full" />
          <AtSkeleton className="h-[120px] rounded-card" />
        </div>
      </Section>

      <Section id="empty-state" title="MlEmptyState">
        <div className="grid gap-6 lg:grid-cols-2">
          <Specimen label="Vacío (md)">
            <div className="rounded-card bg-content1">
              <MlEmptyState
                icon={<ClipboardList />}
                title="Todavía no has hecho ningún pedido"
                description="Arma el próximo coffee break de tu equipo en menos de dos minutos."
                actionLabel="Hacer mi primer pedido"
                onAction={() => {}}
              />
            </div>
          </Specimen>
          <Specimen label="Error con reintento">
            <div className="rounded-card bg-content1">
              <MlEmptyState
                tone="error"
                title="No pudimos cargar tu dashboard"
                description="Puede ser un problema de conexión. Inténtalo de nuevo en unos segundos."
                actionLabel="Reintentar"
                onAction={() => {}}
              />
            </div>
          </Specimen>
        </div>
      </Section>

      <Section id="greeting-card" title="MlGreetingCard">
        <div className="flex flex-wrap items-start gap-6">
          <Specimen label="Con datos">
            <MlGreetingCard name="María Gabriela" onCtaPress={() => {}} className="w-[288px]" />
          </Specimen>
          <Specimen label="Cargando">
            <MlGreetingCard name="" isLoading onCtaPress={() => {}} className="w-[288px]" />
          </Specimen>
        </div>
      </Section>

      <Section id="order-row" title="MlOrderRow">
        <div className="flex flex-wrap items-start gap-6">
          <Specimen label="Repetir sin acción (deshabilitado)">
            <div className="w-[288px] rounded-card bg-content1 p-[15px]">
              <MlOrderRow {...SAMPLE_ORDERS[0]} detailHref="/dev/ui#order-row" />
            </div>
          </Specimen>
          <Specimen label="Repetir con acción, estado con icono">
            <div className="w-[288px] rounded-card bg-content1 p-[15px]">
              <MlOrderRow
                {...SAMPLE_ORDERS[1]}
                statusLabel="En camino"
                statusIcon={<Truck aria-hidden="true" className="size-3" />}
                onRepeat={() => {}}
                onDetail={() => {}}
              />
            </div>
          </Specimen>
        </div>
      </Section>

      <Section id="active-order" title="MlActiveOrderCard">
        <div className="flex flex-wrap items-start gap-6">
          <Specimen label="Con pedido">
            <MlActiveOrderCard order={SAMPLE_ACTIVE_ORDER} className="w-[288px]" />
          </Specimen>
          <Specimen label="Sin pedido">
            <MlActiveOrderCard order={null} className="w-[288px]" />
          </Specimen>
          <Specimen label="Cargando">
            <MlActiveOrderCard order={null} isLoading className="w-[288px]" />
          </Specimen>
        </div>
      </Section>

      <Section id="recent-orders" title="OrRecentOrders">
        <div className="flex flex-wrap items-start gap-6">
          <Specimen label="Con órdenes">
            <OrRecentOrders orders={SAMPLE_ORDERS} viewAllHref="/dev/ui#recent-orders" className="w-[288px]" />
          </Specimen>
          <Specimen label="Vacío">
            <OrRecentOrders orders={[]} emptyActionHref="/dev/ui#recent-orders" className="w-[288px]" />
          </Specimen>
          <Specimen label="Cargando">
            <OrRecentOrders orders={[]} isLoading className="w-[288px]" />
          </Specimen>
        </div>
      </Section>

      <Section id="promo-carousel" title="OrPromoCarousel">
        <OrPromoCarousel slides={SAMPLE_PROMO_SLIDES} />
      </Section>

      <Section id="sidebar" title="OrAppSidebar">
        <div className="flex flex-wrap items-start gap-6">
          <Specimen label="Abierto (304 px)">
            {/* El panel abierto se superpone: el ejemplo reserva sus 304 px para no tapar al vecino. */}
            <div className="h-[666px] w-[304px]">
              <OrAppSidebar
                items={SAMPLE_NAV_ITEMS}
                activeKey="ordenar"
                isOpen={isOpenDemoOpen}
                onToggle={() => setOpenDemoOpen((open) => !open)}
                user={SAMPLE_USER}
                homeHref="/dev/ui"
                navId="sidebar-demo-open"
                logoTransitionName={null}
              />
            </div>
          </Specimen>
          {ACTIVE_VARIANTS.map((variant) => (
            <Specimen key={variant.label} label={`Cerrado · ${variant.label}`}>
              <div className="h-[666px]">
                <OrAppSidebar
                  items={SAMPLE_NAV_ITEMS}
                  activeKey={variant.key}
                  isOpen={false}
                  onToggle={() => undefined}
                  user={SAMPLE_USER}
                  homeHref="/dev/ui"
                  navId={`sidebar-demo-${variant.key ?? "none"}`}
                  logoTransitionName={null}
                />
              </div>
            </Specimen>
          ))}
        </div>
      </Section>

      <Section
        id="pagos"
        title="AtStatusChip · MlNoticeBanner · MlStatusNote · MlCreditLineCard · OrPaymentProofModal · OrInvoicePaymentModal · OrDocumentViewer"
      >
        <PagosDemo />
      </Section>

      <Section id="layout" title="TmAppLayout">
        <div className="overflow-hidden rounded-card border border-border-subtle">
          <TmAppLayout
            className="h-[760px]"
            sidebar={{
              items: SAMPLE_NAV_ITEMS,
              activeKey: "dashboard",
              isOpen: isLayoutSidebarOpen,
              onToggle: () => setLayoutSidebarOpen((open) => !open),
              user: SAMPLE_USER,
              homeHref: "/dev/ui",
              navId: "sidebar-demo-layout",
            }}
            title="Dashboard"
            titleIcon={<Grid3x3 />}
            cart={{
              id: "cart-layout",
              count: 3,
              status: "ready",
              lines: SAMPLE_CART_LINES,
              cartHref: "/dev/ui#layout",
              browseHref: "/dev/ui#layout",
            }}
            notifications={{
              id: "notifications-layout",
              items: SAMPLE_NOTIFICATIONS,
              unreadCount: 2,
              status: "ready",
            }}
            account={{
              id: "account-layout",
              user: SAMPLE_ACCOUNT_USER,
              items: SAMPLE_ACCOUNT_ITEMS,
              onLogout: () => undefined,
            }}
          >
            <div className="flex flex-col gap-[27px]">
              <MlPromoBanner {...SAMPLE_MAIN_BANNER} />
              <div className="flex flex-wrap gap-[27px]">
                <ProductCardDemo />
                <div className="flex w-[295px] flex-col gap-3 rounded-card bg-content1 p-[22px]">
                  <h2 className="text-base font-bold leading-[26px]">Pedido en curso</h2>
                  <p className="text-[11px] text-subtle">Pedido #1024 · Calle 72, oficina 301</p>
                  <AtProgress aria-label="Progreso del pedido en curso" value={54} />
                </div>
              </div>
            </div>
          </TmAppLayout>
        </div>
      </Section>
    </div>
  );
}
