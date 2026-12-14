"use client";

import {
  CSSProperties,
  ReactNode,
  RefObject,
  useEffect,
  useRef,
  useState,
  ViewTransition,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@heroui/react";
import { LogOut } from "lucide-react";

import { VIEW_TRANSITION_CLASS, VIEW_TRANSITION_NAME } from "@/shared/motion";
import { AtAvatar, AtButton, AtMenuIcon, AtTooltip } from "@/ui/atomic/atoms";

import {
  OrAppSidebarDrawerCloseReason,
  OrAppSidebarItem,
  OrAppSidebarProps,
} from "./or-app-sidebar.types";

const FOCUS_RING =
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/**
 * Ítem inactivo: fondo de hover, icono y texto suben 2 px juntos al pasar o enfocar (microfeedback, curva
 * spring). Se aplica a las capas de dentro, nunca al enlace: si subiera el área de hit, el cursor en su borde
 * inferior entraría y saldría del hover en bucle.
 */
const LIFT = "";

/*
 * Panel superpuesto (Figma "Sidebar" 2308:24770): en el flujo el sidebar ocupa siempre el riel de 80 px; el
 * panel de 304 px va encima del contenido y se descubre con `clip-path` (no `width`), así la página no se
 * reflowea al abrir. Abrir: 320 ms ease-out. Cerrar: 200 ms ease-in. Con movimiento reducido el recorte
 * cambia al instante y las etiquetas solo se funden.
 *
 * Cada ítem mide 216 px de ancho (la tarjeta del activo del Figma) a 10 px del borde y lleva su propio recorte,
 * sincronizado con el del panel: cerrado se ven sus primeros 60 px (x 10-70, centrado en el riel), abierto la
 * tarjeta completa.
 *
 * Cerrado (Figma Dashboard 3000:17294, con la reducción de escala de 2026-12-08): alto fijo, que no depende del
 * texto: el activo es la caja amarilla de 60 × 48 (padding 14 × 8; Figma: cuadrado de 60) y un inactivo, su caja de
 * icono de 32 (Figma: 36) dentro de un área de 60 × 32 (la del hover), con 20 px entre ítems; la caja del icono
 * queda centrada en los 60 px visibles (14 + 32 + 14). Abierto (captura del usuario, Figma "abierto" 2308:24768):
 * el alto lo da el texto, con la descripción en una o dos líneas (inactivo 36 o 52, activo 52 o 68), 24 px entre ítems y los inactivos con
 * 15 px a la izquierda (icono en x 25; el activo, en x 22). El alto, el padding y el gap se animan con el panel
 * (`interpolate-size` para ir de un alto fijo a `auto`; donde no existe, el alto cambia sin transición).
 */
function panelTransition(isOpen: boolean) {
  return cn(
    "transition-[clip-path,box-shadow] motion-reduce:transition-none",
    isOpen
      ? "duration-(--duration-base) ease-out"
      : "duration-(--duration-fast) ease-in",
  );
}

/** Mismo ritmo que el panel, para el recorte, el alto y el padding del ítem (y el color del hover). */
function itemTransition(isOpen: boolean) {
  return cn(
    "transition-[clip-path,height,padding,background-color] motion-reduce:transition-none",
    isOpen ? "duration-(--duration-base) ease-out" : "duration-(--duration-fast) ease-in",
  );
}

function itemClip(isOpen: boolean, hasHoverLayer = false) {
  // Cerrado: se ven los primeros 60 px de ancho (216 − 156) con el radio de 12 px (`rounded-control`): el
  // caja de 60 × 48 del activo o el área de 60 × 32 de un inactivo. Abierto y con foco de teclado se abren
  // 4 px por cada lado para no cortar el anillo.
  // Con capa de hover (inactivos que se elevan), cerrado el recorte va siempre 4 px por fuera: la capa sube 2 px
  // y con un top de 0 se cortaba. El fondo ya mide 60 px y lleva su radio (`HoverLayer`), así que no hace falta
  // que el recorte lo redondee; el texto, cerrado, es invisible.
  return cn(
    itemTransition(isOpen),
    isOpen
      ? "[clip-path:inset(-4px_-4px_-4px_-4px_round_16px)]"
      : hasHoverLayer
        ? "[clip-path:inset(-4px_152px_-4px_-4px_round_16px)]"
        : "[clip-path:inset(0px_156px_0px_0px_round_12px)] focus-visible:[clip-path:inset(-4px_152px_-4px_-4px_round_16px)]",
  );
}

/**
 * Fondo de hover de un ítem inactivo, en una capa propia para que suba junto al contenido (`LIFT`) mientras el
 * enlace se queda quieto. Cerrado mide 60 px (el área visible del riel) y abierto todo el ítem, al ritmo del panel.
 * El activo también la monta, apagada (`hasHover` false): así activo e inactivo tienen el mismo árbol y al
 * activarse no se remontan el icono ni el texto (un texto remontado entraba visible y se fundía: "se ven las letras").
 */
function HoverLayer({
  isOpen,
  canLift,
  hasHover = true,
}: {
  isOpen: boolean;
  canLift: boolean;
  hasHover?: boolean;
}) {
  return (
    <span aria-hidden="true" className={cn("absolute inset-0 pointer-events-none", canLift && LIFT)}>
      <span
        className={cn(
          "left-0 absolute inset-y-0 bg-brand-tint opacity-0 rounded-control",
          hasHover && "group-hover:opacity-100",
          "transition-[width,opacity] motion-reduce:transition-none",
          isOpen ? "w-full duration-(--duration-base) ease-out" : "w-[60px] duration-(--duration-fast) ease-in",
        )}
      />
    </span>
  );
}

/** Contenido (icono y texto) de un ítem inactivo: por encima del fondo de hover y subiendo con él. */
function liftContent(canLift: boolean) {
  return cn("relative flex items-center gap-3 min-w-0", canLift && LIFT);
}

/**
 * Caja del ítem: 216 px de ancho y radio 12. Activo: padding 14 × 8. Inactivo: sin padding vertical (mide lo que su
 * contenido) y 14 px a la izquierda cerrado, 15 abierto. Cerrado, alto fijo (48 / 32): el texto, invisible, puede
 * desbordar sin mover a los vecinos. Abierto, `auto`: lo que pida la descripción.
 */
function itemBox(isOpen: boolean, isActive = false) {
  return cn(
    "group relative flex items-center gap-3 rounded-control w-[216px] text-left",
    isActive ? "px-3.5 py-2" : cn("pr-3", isOpen ? "pl-[15px]" : "pl-3.5"),
    isOpen ? "h-auto" : isActive ? "h-12" : "h-8",
  );
}

/**
 * Columna de texto: 140 px (el Figma dice 128, pero "Historial de pedidos por sede y departamento" necesita
 * 136 px para quedarse en dos líneas; 141 es lo máximo que cabe en el ítem de 216 sin padding, icono ni gap).
 * Título (14/20) y descripción (12/16), que puede ocupar dos líneas ("Resumen y pedidos / en curso"): 36 o 52 px.
 */
const TEXT_COLUMN = "flex flex-col w-[140px] min-w-0";

/** Caja del icono: 32 × 32 (Figma: 36; reducción de escala 2026-12-08), radio 8, icono de 18 px. */
const ICON_BOX =
  "flex justify-center items-center rounded-lg size-8 [&_svg]:size-[18px] shrink-0";

/** Texto que entra con el panel: fundido + 6 px desde la izquierda, escalonado; al cerrar se va al instante. */
function revealClass(isOpen: boolean) {
  return cn(
    "transition-opacity motion-safe:transition-[opacity,translate]",
    isOpen
      ? "translate-x-0 opacity-100 duration-(--duration-base) ease-out"
      : "opacity-0 motion-safe:-translate-x-1.5 duration-(--duration-instant) ease-in",
  );
}

/** Retardo de entrada del texto del ítem `index`: 30 ms por ítem, con tope. Al cerrar, ninguno. */
function revealDelay(
  isOpen: boolean,
  index: number,
): CSSProperties | undefined {
  return isOpen
    ? { transitionDelay: `${60 + Math.min(index, 5) * 30}ms` }
    : undefined;
}

/**
 * El ítem mide 216 px pero cerrado solo se ven 60: el tooltip se coloca desde el borde visible (14 px), no
 * desde el borde real del enlace.
 */
const TOOLTIP_OFFSET = 14 - (216 - 60);

interface SidebarLinkProps {
  item: OrAppSidebarItem;
  index: number;
  isActive: boolean;
  isOpen: boolean;
  /** Drawer móvil: al pulsar un enlace se cierra (también si lleva a la ruta actual). */
  onNavigate?: () => void;
}

function SidebarLink({
  item,
  index,
  isActive,
  isOpen,
  onNavigate,
}: SidebarLinkProps) {
  // Al elegir el ítem el cursor (o el foco) sigue encima: sin esto, el tooltip seguía abierto al arrancar la
  // transición de página y se veía debajo de la página que entra. Se cierra al pulsar y no vuelve a abrirse
  // hasta que el cursor sale del ítem o el foco lo deja.
  const [isTooltipOpen, setIsTooltipOpen] = useState(false);
  const tooltipSuprimido = useRef(false);
  const liberarTooltip = () => {
    tooltipSuprimido.current = false;
  };

  if (!item.href) return <SidebarSoonItem item={item} index={index} isOpen={isOpen} />;

  const content = (
    <>
      <span
        aria-hidden="true"
        className={cn(
          ICON_BOX,
          isActive
            ? "bg-nav-active-icon-bg text-white"
            : // Al pasar el cursor queda solo el cuadro grande de fondo: la caja del icono se funde con él.
              "bg-nav-icon-bg text-primary motion-safe:transition-colors motion-safe:duration-200 group-hover:bg-transparent group-focus-visible:bg-transparent",
        )}
      >
        {item.icon}
      </span>
      {/* Siempre montada; cerrada, fuera del árbol accesible (el nombre lo da el aria-label del enlace). */}
      <span
        aria-hidden={isOpen ? undefined : true}
        style={revealDelay(isOpen, index)}
        className={cn(TEXT_COLUMN, revealClass(isOpen))}
      >
        <span
          className={cn(
            "text-sm truncate leading-5",
            isActive ? "font-extrabold text-foreground" : "font-semibold text-muted",
          )}
        >
          {item.label}
        </span>
        {item.description && (
          <span className={cn("text-xs leading-4", isActive ? "text-foreground" : "text-muted")}>
            {item.description}
          </span>
        )}
      </span>
    </>
  );

  // Cerrado, el nombre lo da el aria-label y el tooltip lo muestra (hover y foco de teclado).
  return (
    <AtTooltip
      content={item.label}
      isDisabled={isOpen}
      offset={TOOLTIP_OFFSET}
      isOpen={isTooltipOpen}
      onOpenChange={(abierto) => setIsTooltipOpen(abierto && !tooltipSuprimido.current)}
    >
      <Link
        href={item.href}
        aria-current={isActive ? "page" : undefined}
        aria-label={isOpen ? undefined : item.label}
        onClick={() => {
          tooltipSuprimido.current = true;
          setIsTooltipOpen(false);
          onNavigate?.();
        }}
        onPointerLeave={liberarTooltip}
        onBlur={liberarTooltip}
        className={cn(
          itemBox(isOpen, isActive),
          isActive && "bg-nav-active shadow-xs",
          itemClip(isOpen, !isActive),
          FOCUS_RING,
        )}
      >
        {/* Mismas capas activo o no (sin remontar al activarse); el activo, sin hover ni elevación. */}
        <HoverLayer isOpen={isOpen} canLift={!isActive} hasHover={!isActive} />
        <span className={liftContent(!isActive)}>{content}</span>
      </Link>
    </AtTooltip>
  );
}

interface SidebarSoonItemProps {
  item: OrAppSidebarItem;
  index: number;
  isOpen: boolean;
}

/**
 * Ítem sin `href` (sección del Figma aún sin pantalla): mismo aspecto que un inactivo (título y descripción, sin
 * atenuar, como en la captura del usuario), sin hover. "Próximamente" va en el nombre accesible y en el tooltip,
 * no a la vista. Es un enlace
 * deshabilitado (`role="link"` + `aria-disabled`, sin `href` ni acción): enfocable para que el tooltip y el nombre
 * se anuncien, como las opciones "Próximamente" del menú de cuenta. Pulsarlo no navega ni cierra el drawer, y
 * nunca se marca activo.
 */
function SidebarSoonItem({ item, index, isOpen }: SidebarSoonItemProps) {
  return (
    <AtTooltip content={`${item.label} · Próximamente`} isDisabled={isOpen} offset={TOOLTIP_OFFSET}>
      <span
        role="link"
        tabIndex={0}
        aria-disabled="true"
        // Abierto o cerrado, el nombre avisa de que aún no hay pantalla (el texto visible no lo dice).
        aria-label={`${item.label}, Próximamente`}
        className={cn(itemBox(isOpen), "cursor-default", itemClip(isOpen), FOCUS_RING)}
      >
        <span aria-hidden="true" className={cn(ICON_BOX, "bg-nav-icon-bg text-primary")}>
          {item.icon}
        </span>
        <span
          aria-hidden="true"
          style={revealDelay(isOpen, index)}
          className={cn(TEXT_COLUMN, revealClass(isOpen))}
        >
          <span className="font-semibold text-muted text-sm truncate leading-5">{item.label}</span>
          {item.description && <span className="text-muted text-xs leading-4">{item.description}</span>}
        </span>
      </span>
    </AtTooltip>
  );
}

interface LogoutButtonProps {
  index: number;
  isOpen: boolean;
  isLoggingOut: boolean;
  onLogout: () => void;
}

/** Mismo aspecto que un ítem inactivo del menú (36 px de alto), con una sola línea: es una acción, no una sección. */
function LogoutButton({
  index,
  isOpen,
  isLoggingOut,
  onLogout,
}: LogoutButtonProps) {
  const label = isLoggingOut ? "Cerrando sesión…" : "Cerrar sesión";

  return (
    <AtTooltip content={label} isDisabled={isOpen} offset={TOOLTIP_OFFSET}>
      <button
        type="button"
        onClick={isLoggingOut ? undefined : onLogout}
        // aria-disabled y no disabled: el foco no cae a <body> mientras se cierra la sesión.
        aria-disabled={isLoggingOut || undefined}
        aria-label={isOpen ? undefined : label}
        className={cn(
          itemBox(isOpen),
          "text-muted",
          itemClip(isOpen, true),
          isLoggingOut && "cursor-wait opacity-70",
          FOCUS_RING,
        )}
      >
        {/* Mientras se cierra la sesión, el hover pinta el fondo pero nada sube. */}
        <HoverLayer isOpen={isOpen} canLift={!isLoggingOut} />
        <span className={liftContent(!isLoggingOut)}>
          <span aria-hidden="true" className={cn(ICON_BOX, "bg-nav-icon-bg text-primary")}>
            <LogOut />
          </span>
          <span
            aria-hidden={isOpen ? undefined : true}
            style={revealDelay(isOpen, index)}
            className={cn("font-semibold text-sm truncate leading-5", revealClass(isOpen))}
          >
            {label}
          </span>
        </span>
      </button>
    </AtTooltip>
  );
}

const FOCUSABLE =
  "a[href], button:not([disabled]), [tabindex]:not([tabindex='-1'])";

/** Por debajo de 768 px no hay riel: el panel sale como drawer desde la top bar. */
const DRAWER_QUERY = "(max-width: 767.98px)";

interface SidebarPanelProps extends Pick<
  OrAppSidebarProps,
  "items" | "activeKey" | "user" | "onLogout" | "isLoggingOut" | "homeHref"
> {
  isOpen: boolean;
  navId: string;
  logoTransitionName: string | null;
  /** Botón bajo el logo: expandir/contraer en el riel, cerrar en el drawer. */
  menuButton: ReactNode;
  onNavigate?: () => void;
}

/** Contenido del panel (logo, menú, cerrar sesión y usuario), compartido por el riel y el drawer. */
function SidebarPanel({
  items,
  activeKey,
  user,
  onLogout,
  isLoggingOut = false,
  homeHref = "/",
  isOpen,
  navId,
  logoTransitionName,
  menuButton,
  onNavigate,
}: SidebarPanelProps) {
  // Isotipo y logotipo montados y superpuestos: se cruzan con un fundido al ritmo del panel.
  const logo = (
    <span className="block relative w-[114px] h-[33px]">
      <Image
        src="/images/brand/logo-mark.png"
        alt=""
        width={25}
        height={33}
        preload
        className={cn(
          "top-0 left-0 absolute transition-[opacity,rotate,scale] motion-reduce:transition-none",
          isOpen
            ? "opacity-0 duration-(--duration-fast) ease-in"
            : cn(
                "opacity-100 duration-500 ease-spring",
                // Cerrado, el isotipo gira -8° y crece un poco al pasar.
                "motion-safe:group-hover:-rotate-8 motion-safe:group-hover:scale-108",
                "motion-safe:group-focus-visible:-rotate-8 motion-safe:group-focus-visible:scale-108",
              ),
        )}
      />
      {/* Logotipo 4 px a la derecha del isotipo: x 31 abierto, como en el Figma (el isotipo, centrado en el riel). */}
      <Image
        src="/images/brand/logo-ofibites.svg"
        alt=""
        width={110}
        height={32}
        preload
        className={cn(
          "top-0.5 left-1 absolute transition-opacity motion-reduce:transition-none",
          isOpen
            ? "opacity-100 delay-75 duration-(--duration-base) ease-out"
            : "opacity-0 duration-(--duration-instant) ease-in",
        )}
      />
    </span>
  );

  return (
    <>
      {/*
       * Figma: 40 px del icono de menú al primer ítem (y 145). El botón de menú deja 6 px bajo su icono: 6 + 34 = 40.
       */}
      <div className="flex flex-col gap-[34px] w-full shrink-0">
        {/* Logo (33 px) y botón de menú de 32 px: 14 + 6 de su padding = los 20 px del Figma hasta el icono. */}
        <div className="flex flex-col items-start gap-3.5">
          <Link
            href={homeHref}
            aria-label="Ofibites, ir al inicio"
            onClick={onNavigate}
            className={cn(
              "group block ml-[27px] rounded-sm",
              // Cerrado, el área del enlace es la del isotipo (no sale del riel).
              isOpen ? "w-[114px]" : "w-[25px]",
              FOCUS_RING,
            )}
          >
            {/* Mismo nombre que el logo de las pantallas de acceso: tras el login, viaja hasta aquí. */}
            {logoTransitionName ? (
              <ViewTransition
                name={logoTransitionName}
                share={VIEW_TRANSITION_CLASS.shared}
              >
                {logo}
              </ViewTransition>
            ) : (
              logo
            )}
          </Link>
          {menuButton}
        </div>

        <nav id={navId} aria-label="Principal" className="px-2.5 w-full">
          {/*
           * 20 px entre ítems cerrado (Figma) y 24 abierto (captura del usuario). Si no caben, el panel hace scroll.
           * `interpolate-size` deja animar el alto de los ítems hasta `auto`.
           */}
          <ul
            className={cn(
              "flex flex-col [interpolate-size:allow-keywords]",
              "transition-[gap] motion-reduce:transition-none",
              isOpen
                ? "gap-6 duration-(--duration-base) ease-out"
                : "gap-5 duration-(--duration-fast) ease-in",
            )}
          >
            {items.map((item, index) => (
              <li key={item.key}>
                <SidebarLink
                  item={item}
                  index={index}
                  isActive={item.key === activeKey}
                  isOpen={isOpen}
                  onNavigate={onNavigate}
                />
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="flex flex-col w-full shrink-0">
        {onLogout && (
          <div className="px-2.5 pt-4 pb-3 w-full">
            <LogoutButton
              index={items.length}
              isOpen={isOpen}
              isLoggingOut={isLoggingOut}
              onLogout={onLogout}
            />
          </div>
        )}

        {user && (
          /*
           * Cerrado (Figma): avatar centrado en el riel (x 20) y separador a todo el ancho. Abierto (captura del
           * usuario y Figma "abierto"): avatar en x 30 y separador con 10 px a cada lado. Se mueven con el panel.
           */
          <div
            className={cn(
              "relative flex items-center gap-[15px] pr-5 py-4 w-full h-[84px] shrink-0",
              "transition-[padding] motion-reduce:transition-none",
              isOpen
                ? "pl-[30px] duration-(--duration-base) ease-out"
                : "pl-5 duration-(--duration-fast) ease-in",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "top-0 absolute bg-border-subtle h-px",
                "transition-[left,right] motion-reduce:transition-none",
                isOpen
                  ? "inset-x-2.5 duration-(--duration-base) ease-out"
                  : "inset-x-0 duration-(--duration-fast) ease-in",
              )}
            />
            {/* Abierto, el nombre se lee al lado: el avatar no lo repite. */}
            <AtAvatar
              src={user.avatarSrc}
              name={user.name}
              isDecorative={isOpen}
            />
            <div
              aria-hidden={isOpen ? undefined : true}
              style={revealDelay(isOpen, items.length + 1)}
              className={cn("flex flex-col min-w-0", revealClass(isOpen))}
            >
              <span className="font-semibold text-foreground text-base truncate">
                {user.name}
              </span>
              {user.role && (
                <span className="text-foreground text-sm truncate">
                  {user.role}
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

/**
 * Mantiene el Tab dentro de `container` (drawer modal). Escucha en `document`: también cubre el foco que
 * esté fuera del drawer (en `<body>` tras un clic en zona no enfocable, por ejemplo).
 */
function trapTab(event: KeyboardEvent, container: HTMLElement | null) {
  if (event.key !== "Tab" || !container) return;
  const focusables = Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE),
  );
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (!first || !last) return;
  const active = document.activeElement;
  if (event.shiftKey && (active === first || !container.contains(active))) {
    event.preventDefault();
    last.focus();
  } else if (
    !event.shiftKey &&
    (active === last || !container.contains(active))
  ) {
    event.preventDefault();
    first.focus();
  }
}

type CloseDrawer = (reason: OrAppSidebarDrawerCloseReason) => void;

/** Drawer abierto: Esc, trampa de Tab, scroll del body bloqueado, foco inicial y cierre si crece a tablet. */
function useDrawerEffects(
  isOpen: boolean,
  closeRef: RefObject<CloseDrawer>,
  drawerRef: RefObject<HTMLElement | null>,
  initialFocusRef: RefObject<HTMLButtonElement | null>,
) {
  useEffect(() => {
    if (!isOpen) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    initialFocusRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeRef.current("escape");
      else trapTab(event, drawerRef.current);
    };
    const media = window.matchMedia(DRAWER_QUERY);
    const handleMediaChange = () => {
      if (!media.matches) closeRef.current("resize");
    };
    document.addEventListener("keydown", handleKeyDown);
    media.addEventListener("change", handleMediaChange);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", handleKeyDown);
      media.removeEventListener("change", handleMediaChange);
    };
  }, [isOpen, closeRef, drawerRef, initialFocusRef]);
}

const NOOP: CloseDrawer = () => {};

export function OrAppSidebar({
  items,
  activeKey,
  isOpen,
  onToggle,
  onClose,
  user,
  homeHref = "/",
  onLogout,
  isLoggingOut = false,
  navId = "app-sidebar-nav",
  logoTransitionName = VIEW_TRANSITION_NAME.logo,
  drawer,
  tourId,
  className,
}: OrAppSidebarProps) {
  const panelRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const drawerCloseButtonRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const lastPathname = useRef(pathname);
  // Los cierres más recientes, sin volver a suscribir los listeners en cada render.
  const closeRef = useRef(onClose ?? onToggle);
  const closeDrawerRef = useRef<CloseDrawer>(drawer?.onClose ?? NOOP);
  const isDrawerOpen = drawer?.isOpen ?? false;

  useEffect(() => {
    closeRef.current = onClose ?? onToggle;
    closeDrawerRef.current = drawer?.onClose ?? NOOP;
  });

  // Al navegar a otra ruta, se cierran el panel y el drawer.
  useEffect(() => {
    if (lastPathname.current === pathname) return;
    lastPathname.current = pathname;
    if (isOpen) closeRef.current();
    if (isDrawerOpen) closeDrawerRef.current("navigate");
  }, [pathname, isOpen, isDrawerOpen]);

  // Riel abierto (no es un modal: sin trampa de foco), un clic fuera o Esc lo cierran.
  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!panelRef.current?.contains(event.target as Node)) closeRef.current();
    };
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return;
      closeRef.current();
      menuButtonRef.current?.focus();
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  useDrawerEffects(
    isDrawerOpen,
    closeDrawerRef,
    drawerRef,
    drawerCloseButtonRef,
  );

  const panelProps = {
    items,
    activeKey,
    user,
    onLogout,
    isLoggingOut,
    homeHref,
  };

  return (
    // Desde tablet, riel en el flujo de 80 px y panel de 304 px encima del contenido. En móvil no hay
    // riel (ancho 0): el mismo panel sale como drawer desde la top bar (`drawer`).
    <div
      data-tour={tourId}
      className={cn("z-30 relative md:w-20 h-full shrink-0", className)}
    >
      {/*
       * Borde del riel cerrado; abierto, el borde es el del panel (a 304 px). Va encima del panel, así que al
       * cerrar no aparece hasta que el recorte termina (200 ms): antes se pintaba al instante y, durante el cierre,
       * cruzaba el panel aún abierto como una línea clara sobre la tarjeta activa. Al abrir se va al instante.
       */}
      <span
        aria-hidden="true"
        className={cn(
          "hidden md:block left-[79px] z-10 absolute inset-y-0 bg-border-subtle w-px pointer-events-none",
          "transition-opacity duration-0 motion-reduce:transition-none",
          isOpen ? "opacity-0 delay-0" : "opacity-100 delay-(--duration-fast)",
        )}
      />
      <aside
        ref={panelRef}
        className={cn(
          // 304 px; cerrado se recortan 224 y queda el riel de 80. Si la ventana es baja, el panel hace scroll.
          "hidden left-0 absolute inset-y-0 md:flex flex-col justify-between overflow-y-auto overscroll-contain bg-content1 pt-8 border-border-subtle border-r w-[304px]",
          panelTransition(isOpen),
          // Abierto, el recorte deja 48 px a la derecha para la sombra.
          isOpen
            ? "shadow-panel [clip-path:inset(0_-48px_0_0)]"
            : "[clip-path:inset(0_224px_0_0)]",
        )}
      >
        <SidebarPanel
          {...panelProps}
          isOpen={isOpen}
          navId={navId}
          logoTransitionName={logoTransitionName}
          menuButton={
            <AtButton
              ref={menuButtonRef}
              isIconOnly
              size="sm"
              variant="light"
              color="default"
              className="ml-6 text-primary"
              aria-label={isOpen ? "Contraer menú" : "Expandir menú"}
              aria-expanded={isOpen}
              aria-controls={navId}
              onPress={onToggle}
            >
              {/* Captura del usuario: abierto sigue siendo ☰ (el estado lo anuncian aria-label y aria-expanded). */}
              <AtMenuIcon />
            </AtButton>
          }
        />
      </aside>

      {drawer && (
        /*
         * Drawer modal (< 768 px): el mismo panel, siempre en su estado abierto. Entra desde la izquierda en
         * 320 ms ease-out y sale en 200 ms ease-in; con movimiento reducido, solo un fundido. Cerrado queda
         * `inert` y, al terminar la salida, `invisible`: fuera del orden de foco y del árbol accesible.
         */
        <div
          inert={!isDrawerOpen}
          className={cn(
            "md:hidden z-50 fixed inset-0",
            isDrawerOpen
              ? "visible"
              : "pointer-events-none invisible transition-[visibility] duration-(--duration-fast)",
          )}
        >
          {/* Scrim: `primary` al 25 % con 2 px de desenfoque. Un clic lo cierra. */}
          <div
            aria-hidden="true"
            onClick={() => closeDrawerRef.current("scrim")}
            style={
              isDrawerOpen
                ? { viewTransitionName: VIEW_TRANSITION_NAME.appDrawerScrim }
                : {}
            }
            className={cn(
              "absolute inset-0 bg-primary/25 backdrop-blur-[2px] transition-opacity",
              isDrawerOpen
                ? "opacity-100 duration-(--duration-base) ease-out"
                : "opacity-0 duration-(--duration-fast) ease-in",
            )}
          />
          <aside
            ref={drawerRef}
            id={drawer.id ?? "app-sidebar-drawer"}
            role="dialog"
            aria-modal="true"
            aria-label="Menú principal"
            // Nombre propio solo abierto: en una navegación queda por encima de la página que entra.
            style={
              isDrawerOpen
                ? { viewTransitionName: VIEW_TRANSITION_NAME.appDrawer }
                : undefined
            }
            className={cn(
              "left-0 absolute inset-y-0 flex flex-col justify-between gap-6 w-[304px] max-w-[85vw]",
              "overflow-y-auto overscroll-contain border-r border-border-subtle bg-content1 pt-8 shadow-panel",
              "motion-safe:transition-[translate] motion-reduce:transition-opacity",
              isDrawerOpen
                ? "translate-x-0 opacity-100 duration-(--duration-base) ease-out"
                : "duration-(--duration-fast) ease-in motion-safe:-translate-x-full motion-reduce:opacity-0",
            )}
          >
            <SidebarPanel
              {...panelProps}
              isOpen
              navId={`${navId}-movil`}
              // El nombre de View Transition del logo ya lo lleva el riel (solo puede estar una vez).
              logoTransitionName={null}
              onNavigate={() => closeDrawerRef.current("navigate")}
              menuButton={
                <AtButton
                  ref={drawerCloseButtonRef}
                  isIconOnly
                  size="sm"
                  variant="light"
                  color="default"
                  className="ml-6 text-primary"
                  aria-label="Cerrar menú"
                  onPress={() => closeDrawerRef.current("button")}
                >
                  <AtMenuIcon isOpen />
                </AtButton>
              }
            />
          </aside>
        </div>
      )}
    </div>
  );
}
