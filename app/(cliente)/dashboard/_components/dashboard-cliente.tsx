"use client";

import { ReactNode, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { AnimatePresence, motion } from "framer-motion";
import { CloudOff, Truck } from "lucide-react";

import { toRecommendationView } from "@/domain/adapters";
import { useRepeatOrder } from "@/domain/hooks/cart";
import {
  EstadoQaDashboard,
  useClientDashboard,
  useClientUser,
  useTeamPreferences,
} from "@/domain/hooks/dashboard";
import {
  ClientActiveOrder,
  ClientRecentOrder,
  ClientRecommendationCategory,
  ORDER_STATUS_LABELS,
  OrderStatus,
  RECOMMENDATION_CATEGORY_LABELS,
} from "@/domain/models";
import { useCartNoticeStore, useQuickAddStore, useTourStore } from "@/domain/stores";
import { duration, ease, fadeRise, listStagger } from "@/shared/motion";
import { usePrefersReducedMotion } from "@/shared/motion/hooks";
import { formatCaracasShortDate, formatCaracasTime, isCaracasToday } from "@/shared/utils";
import {
  AtButton,
  AtSkeleton,
  MlActiveOrderCard,
  MlActiveOrderCardOrder,
  MlActiveOrderCardStep,
  MlEmptyState,
  MlFilterChips,
  MlFormAlert,
  MlGreetingCard,
  MlPromoBanner,
  MlScrollCue,
  OrProductCard,
  OrPromoCarousel,
  OrRecentOrders,
  OrRecentOrdersItem,
} from "@/ui/atomic";

import { IMAGEN_PRODUCTO_POR_DEFECTO } from "../../_data/imagenes";
import { avisoPedidoRepetido, mensajeErrorRepetir } from "../../_data/repetir-pedido";
import { OBJETIVOS_TOUR } from "../../_data/tour-bienvenida";
import {
  parseCategoriaOrdenar,
  RUTA_CARRITO,
  RUTA_ORDENAR,
  RUTA_PEDIDOS,
  rutaOrdenarCategoria,
} from "../../_navegacion";
import { CATEGORIAS_DASHBOARD } from "../_data/categorias";

import { TourBienvenida } from "./tour-bienvenida";
import { useSeccionAlcanzada } from "./use-seccion-alcanzada";

// Reacción de la imagen de cada categoría al pasar (entrega de diseño): botellas que se inclinan, cajas que crecen.
// Si las categorías llegan a venir del back, esto pasa a ser un dato de la categoría.
const CATEGORY_IMAGE_HOVER: Record<string, "tilt" | "zoom"> = {
  bebidas: "tilt",
  desayunos: "zoom",
};

/** Enlace de una categoría a Ordenar; con un id que Ordenar no conoce, a Ordenar sin filtro. */
function categoryHref(id: string): string {
  const categoria = parseCategoriaOrdenar(id);
  return categoria ? rutaOrdenarCategoria(categoria) : RUTA_ORDENAR;
}

// Filtros de "Según tus preferencias": "Todos" + chips fijos (Desayunos · Coffee break · Bebidas) o las secciones
// que eligió el equipo en su solicitud de ingreso (T-45, `toRecommendationView`).
type RecommendationFilter = "todos" | ClientRecommendationCategory;

/** Salida de la lista al cambiar de filtro: fundido corto que acelera. */
const LIST_EXIT = { opacity: 0, transition: { duration: duration.fast, ease: ease.in } };

// Camino principal del pedido (OrderStateMachine): Confirmado → En preparación → En camino → Entregado.
// Antes de confirmar (creado, por aprobar, por confirmar, en ajuste) ningún paso está hecho.
const ORDER_STEPS: OrderStatus[] = ["CONFIRMED", "IN_PREPARATION", "IN_TRANSIT", "DELIVERED"];

function toOrderSteps(status: OrderStatus): MlActiveOrderCardStep[] | undefined {
  if (status === "REJECTED" || status === "CANCELLED") return undefined;
  const reached = ORDER_STEPS.indexOf(status);
  return ORDER_STEPS.map((step, stepIndex) => ({
    label: ORDER_STATUS_LABELS[step],
    isDone: stepIndex <= reached,
    isCurrent: stepIndex === reached,
  }));
}

const STATUS_ICONS: Partial<Record<OrderStatus, ReactNode>> = {
  IN_TRANSIT: <Truck aria-hidden="true" className="size-3" />,
};

function formatBoxes(boxes: number): string {
  return `${boxes} ${boxes === 1 ? "box" : "boxes"}`;
}

/** "Llega hoy a las 10:30 a. m." solo si la llegada es hoy en Caracas; otro día, con la fecha corta (T-39). */
function etaLabel(estimatedArrival: string | null | undefined): string {
  if (!estimatedArrival) return "Hora de entrega por confirmar";
  const hora = formatCaracasTime(estimatedArrival);
  return isCaracasToday(estimatedArrival)
    ? `Llega hoy a las ${hora}`
    : `Llega el ${formatCaracasShortDate(estimatedArrival).toLowerCase()}. a las ${hora}`;
}

function toActiveOrderCard(order: ClientActiveOrder): MlActiveOrderCardOrder {
  return {
    productName: order.productName,
    quantityLabel: formatBoxes(order.boxes),
    etaLabel: etaLabel(order.estimatedArrival),
    statusLabel: ORDER_STATUS_LABELS[order.status],
    statusIcon: STATUS_ICONS[order.status],
    isInTransit: order.status === "IN_TRANSIT",
    steps: toOrderSteps(order.status),
    progress: order.progress,
  };
}

function toRecentOrderItem(order: ClientRecentOrder): OrRecentOrdersItem {
  return {
    id: order.id,
    productName: order.productName,
    quantityLabel: formatBoxes(order.boxes),
    statusLabel: ORDER_STATUS_LABELS[order.status],
    statusIcon: STATUS_ICONS[order.status],
    address: order.address,
    orderNumber: order.number,
    dateLabel: formatCaracasShortDate(order.createdAt),
    dateTime: order.createdAt,
    detailHref: `${RUTA_PEDIDOS}/${order.id}`,
  };
}

function TopSkeleton() {
  return (
    <div className="flex flex-col gap-5 xl:gap-[14px]">
      <AtSkeleton className="h-[240px] xl:h-[308px] rounded-card" />
      <div className="grid gap-5 lg:grid-cols-2 xl:gap-[14px]">
        <AtSkeleton className="h-[148px] rounded-card" />
        <AtSkeleton className="h-[148px] rounded-card" />
      </div>
    </div>
  );
}

function RecommendationsSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <AtSkeleton className="h-9 w-72 max-w-full rounded-full" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        <AtSkeleton className="h-[389px] rounded-card" />
        <AtSkeleton className="hidden h-[389px] rounded-card sm:block" />
        <AtSkeleton className="hidden h-[389px] rounded-card lg:block" />
        <AtSkeleton className="hidden h-[389px] rounded-card 2xl:block" />
      </div>
    </div>
  );
}

interface DashboardClienteProps {
  estadoQa?: EstadoQaDashboard;
  /** `?preferencias=` (solo desarrollo): slugs de sección simulados como preferencias del equipo. */
  preferenciasQa?: string[];
  /** `?tour=1`: abre el tour de bienvenida (pruebas; ver `TourBienvenida`). */
  abrirTour?: boolean;
}

export function DashboardCliente({
  estadoQa,
  preferenciasQa,
  abrirTour = false,
}: DashboardClienteProps) {
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const router = useRouter();
  const repeat = useRepeatOrder();
  const setCartNotice = useCartNoticeStore((state) => state.setNotice);
  const abrirCompraRapida = useQuickAddStore((state) => state.abrir);
  const [repeatingOrderId, setRepeatingOrderId] = useState<string | undefined>();
  // Doble clic: el segundo llega antes de que `isPending` se pinte.
  const repitiendo = useRef(false);
  const [repeatError, setRepeatError] = useState<{ orderId: string; message: string } | null>(null);

  const { data, isPending, isError, isFetching, refetch } = useClientDashboard({ qaState: estadoQa });
  // Opcional: mientras carga o si falla (`data` sin valor), las recomendaciones salen como sin preferencias.
  const { data: preferences } = useTeamPreferences({ qaSectionSlugs: preferenciasQa });

  // "Repetir" de una orden: copia sus líneas disponibles al carrito y lleva a `/carrito` con el aviso (qué se
  // añadió y qué no). Con error no navega: el mensaje sale bajo la fila. Un segundo clic mientras repite no hace
  // nada; tras un éxito el bloqueo y el spinner siguen hasta que la navegación desmonta el dashboard (si no, un
  // clic durante la navegación volvería a sumar el pedido al carrito).
  const repetirPedido = (orderId: string) => {
    if (repitiendo.current) return;
    repitiendo.current = true;
    const orderNumber = data?.recentOrders.find((order) => order.id === orderId)?.number;
    setRepeatError(null);
    setRepeatingOrderId(orderId);
    repeat
      .mutateAsync(orderId)
      .then((result) => {
        setCartNotice(avisoPedidoRepetido(result, orderNumber));
        router.push(RUTA_CARRITO);
      })
      .catch((error: unknown) => {
        repitiendo.current = false;
        setRepeatingOrderId(undefined);
        setRepeatError({ orderId, message: mensajeErrorRepetir(error) });
      });
  };
  // Las recomendaciones entran escalonadas solo cuando sustituyen al esqueleto de carga. Con datos ya
  // en caché llegan con la página, sin una segunda entrada encima de la transición de ruta.
  const [startedLoading] = useState(isPending);
  const [selectedFilter, setFilter] = useState<RecommendationFilter>("todos");
  const recommendationView = useMemo(
    () => toRecommendationView(data?.recommendations ?? [], preferences),
    [data?.recommendations, preferences],
  );
  const recommendationFilters: { value: RecommendationFilter; label: string }[] = [
    { value: "todos", label: "Todos" },
    ...recommendationView.categories.map((value) => ({
      value,
      label: RECOMMENDATION_CATEGORY_LABELS[value],
    })),
  ];
  // Si llegan las preferencias y el chip elegido ya no está (p. ej. "Desayunos"), se vuelve a "Todos" de verdad
  // (ajuste de estado durante el render; la guarda evita el bucle): si el chip vuelve, no se reactiva solo.
  if (selectedFilter !== "todos" && !recommendationView.categories.includes(selectedFilter)) {
    setFilter("todos");
  }
  const filter = selectedFilter;
  const visibleRecommendations =
    filter === "todos" ? recommendationView.todos : (recommendationView.porCategoria[filter] ?? []);
  const filterLabel = filter === "todos" ? "Todos" : RECOMMENDATION_CATEGORY_LABELS[filter];
  const filterAnnouncement = filter === "todos"
    ? `Todas las recomendaciones: ${visibleRecommendations.length}`
    : `${visibleRecommendations.length} ${visibleRecommendations.length === 1 ? "recomendación" : "recomendaciones"} de ${filterLabel}`;
  const recommendationsMotion = listStagger(visibleRecommendations.length);
  const categoriesMotion = listStagger(CATEGORIAS_DASHBOARD.length);

  // Píldora "N recomendaciones para ti": solo si las tarjetas están bajo el pliegue al cargar y hasta que el usuario
  // llega a ellas (no reaparece al subir). Se oculta con cualquier tour abierto para no tapar su tarjeta.
  const recomendadosRef = useRef<HTMLDivElement>(null);
  const tituloRecomendadosRef = useRef<HTMLHeadingElement>(null);
  const tarjetasRecomendadasRef = useRef<HTMLDivElement>(null);
  const totalRecomendaciones = recommendationView.todos.length;
  // Se observan las tarjetas, no el título: en pantallas de ~700-900 px el título asoma abajo con las tarjetas aún
  // fuera y la píldora no llegaba a salir. Cuenta como vista con ~160 px de la primera fila sobre la píldora.
  const { estado: estadoRecomendados, marcarAlcanzada } = useSeccionAlcanzada(
    tarjetasRecomendadasRef,
    !isPending && totalRecomendaciones > 0,
    64 + 160,
  );
  const tourAbierto = useTourStore((state) => state.activeTour !== null);
  const prefiereMenosMovimiento = usePrefersReducedMotion();
  const irARecomendaciones = () => {
    // Sin scrollIntoView: también desplaza los ancestros (la página entera) cuando la sección no puede subir del todo
    // dentro de `<main>`, y el layout quedaba corrido con un hueco abajo. Solo se desplaza el contenedor de scroll.
    const seccion = recomendadosRef.current;
    const contenedor = seccion?.closest("main");
    if (seccion && contenedor) {
      const desplazamiento =
        seccion.getBoundingClientRect().top - contenedor.getBoundingClientRect().top - 24;
      contenedor.scrollTo({
        top: contenedor.scrollTop + desplazamiento,
        behavior: prefiereMenosMovimiento ? "auto" : "smooth",
      });
    }
    tituloRecomendadosRef.current?.focus({ preventScroll: true });
    marcarAlcanzada();
  };

  // De la sesión, no del snapshot cacheado del Dashboard: así el saludo cambia al editar el nombre en Mi perfil.
  const user = useClientUser();

  let content: ReactNode;
  if (isError && !data) {
    content = (
      <div className="mx-auto w-full max-w-xl rounded-card bg-content1">
        <MlEmptyState
          tone="error"
          headingLevel={2}
          icon={<CloudOff />}
          title="No pudimos cargar tu dashboard"
          description="Puede ser un problema de conexión. Inténtalo de nuevo en unos segundos."
          actionLabel="Reintentar"
          onAction={() => refetch()}
          isActionLoading={isFetching}
        />
      </div>
    );
  } else {
    /*
     * Una sola rejilla con las cuatro piezas en orden de lectura (promos y categorías, saludo y pedido en
     * curso, recomendaciones, últimas órdenes):
     * - Hasta xl, una columna en ese orden; desde md, saludo y pedido en curso van lado a lado.
     * - xl (≥ 1280): las dos columnas del Figma. La de 288 px (saludo, pedido en curso y últimas órdenes) es un
     *   bloque fijo que ocupa las filas 1-2; promos en la fila 1 y recomendaciones en la 2.
     * - Últimos pedidos se pinta en la columna fija (xl) o al final de la rejilla (hasta xl), nunca en las dos.
     */
    // Se pinta en dos sitios (columna fija en xl y final de la rejilla hasta xl), con `display: none` en el otro:
    // así el orden del foco coincide con el visual en todos los anchos (WCAG 1.3.2 y 2.4.3).
    const ultimasOrdenes = (className: string) => (
      <OrRecentOrders
        className={className}
        isLoading={isPending}
        orders={data?.recentOrders.map(toRecentOrderItem) ?? []}
        viewAllHref={RUTA_PEDIDOS}
        onRepeat={repetirPedido}
        repeatingOrderId={repeatingOrderId}
        repeatError={repeatError}
        emptyActionHref={RUTA_ORDENAR}
      />
    );
    content = (
      <div className="flex flex-col gap-5">
        {/* Falló una actualización pero hay datos previos: aviso discreto y se siguen mostrando. */}
        {isError && (
          <MlFormAlert title="No pudimos actualizar tu dashboard.">
            Te mostramos los últimos datos cargados.{" "}
            <AtButton
              size="xs"
              variant="light"
              color="default"
              className="h-auto min-w-0 px-1 align-baseline text-[13px] text-primary underline underline-offset-2"
              onPress={() => refetch()}
              isLoading={isFetching}
            >
              Reintentar
            </AtButton>
          </MlFormAlert>
        )}
        {/*
          xl:grid-rows-[auto_1fr]: la fila 2 (recomendaciones) es flexible, así absorbe lo que la columna derecha (filas
          1-2) mida de más. Sin ella, esa altura se repartía también a la fila 1 y dejaba un hueco bajo las promos.
        */}
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_288px] xl:grid-rows-[auto_1fr] xl:gap-x-6">
          <div
            aria-busy={isPending || undefined}
            className="min-w-0 xl:col-start-1 xl:row-start-1"
          >
            {isPending ? (
              <>
                <span className="sr-only">Cargando promociones y recomendaciones</span>
                <TopSkeleton />
              </>
            ) : (
              <div className="flex flex-col gap-5 xl:gap-[14px]">
                {/* Alto común con "Tu actividad" (308 px, ver abajo). En xl, el mismo gap vertical que la columna
                    derecha (14 px): las categorías arrancan a la altura de "Últimos pedidos" y se
                    separan igual entre sí. */}
                <OrPromoCarousel slides={data.promotions} bannerClassName="xl:min-h-[308px]" />

                {/* Cada categoría enlaza a Ordenar filtrado (la pantalla real llega con T-19). */}
                <motion.div
                  className="grid gap-5 lg:grid-cols-2 xl:gap-[14px]"
                  variants={categoriesMotion.container}
                  initial={startedLoading ? "hidden" : false}
                  animate="visible"
                >
                  {CATEGORIAS_DASHBOARD.map((category) => (
                    <motion.div key={category.id} variants={categoriesMotion.item} className="flex">
                      <MlPromoBanner
                        variant="secondary"
                        title={category.title}
                        subtitle={category.subtitle}
                        imageSrc={category.imageSrc}
                        imageAlt={category.imageAlt}
                        imagePosition={category.imagePosition}
                        imageFit={category.imageFit}
                        backgroundSrc={category.backgroundSrc}
                        imageHover={CATEGORY_IMAGE_HOVER[category.id] ?? "zoom"}
                        href={categoryHref(category.id)}
                      />
                    </motion.div>
                  ))}
                </motion.div>
              </div>
            )}
          </div>

          {/*
            Columna derecha (saludo, pedido en curso y últimas órdenes): en xl es un solo bloque fijo (sticky) mientras
            el resto hace scroll (feedback Gaby, D5). Sin scroll interno: si es más alta que la ventana, su parte baja se
            ve al llegar al final de la página. `top-0` y no `top-6`: el inset del sticky se mide desde el padding de
            `<main>` (42 px en xl), así que cualquier top > 0 la bajaba respecto al banner en reposo. Hasta xl el
            envoltorio no pinta caja (`contents`) y el saludo queda en la
            rejilla de una columna.
          */}
          <div className="contents xl:sticky xl:top-0 xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:flex xl:flex-col xl:gap-[14px] xl:self-start">
            <section
              aria-label="Tu actividad"
              // xl: alto común con el banner principal (308 px, mayor que estas cards con los pasos del pedido desplegados,
              // ~305 px): ambas columnas acaban a la misma altura y el hover se despliega dentro, sin mover nada.
              className="flex min-w-0 flex-col gap-[14px] md:grid md:grid-cols-2 md:gap-5 xl:flex xl:min-h-[308px] xl:gap-[14px]"
            >
              <MlGreetingCard
                name={user?.displayName ?? ""}
                isLoading={isPending}
                ctaHref={RUTA_ORDENAR}
                ctaTourId={OBJETIVOS_TOUR.realizarPedido}
              />
              {/* Al llegar los datos (tras el esqueleto), la card entra con fadeRise. */}
              <motion.div
                key={isPending ? "cargando" : "lista"}
                variants={fadeRise}
                initial={startedLoading && !isPending ? "hidden" : false}
                animate="visible"
                // En md va junto al saludo: misma altura. En xl ocupa lo que falta hasta el alto del banner.
                className="flex flex-col xl:flex-1"
              >
                <MlActiveOrderCard
                  className="flex-1"
                  isLoading={isPending}
                  order={data?.activeOrder ? toActiveOrderCard(data.activeOrder) : null}
                />
              </motion.div>
            </section>

            {/* Solo en xl: aquí forma parte de la columna fija. Hasta xl se pinta al final de la rejilla. */}
            {ultimasOrdenes("hidden min-w-0 xl:flex")}
          </div>

          {/* Sin ninguna recomendación: el estado "Para empezar" (T-39), distinto del vacío por filtro. */}
          {!isPending && recommendationView.todos.length === 0 && (
            <section
              aria-labelledby="preferencias-titulo"
              className="flex min-w-0 flex-col gap-6 xl:col-start-1 xl:row-start-2"
            >
              <h2
                id="preferencias-titulo"
                className="font-display text-section font-bold tracking-[-0.04em] text-foreground"
              >
                Según tus preferencias
              </h2>
              <div className="rounded-card bg-content1">
                <MlEmptyState
                  size="sm"
                  headingLevel={3}
                  title="Para empezar"
                  description="Con los primeros pedidos te mostramos sugerencias a la medida."
                />
              </div>
            </section>
          )}

          {(isPending || recommendationView.todos.length > 0) && (
            <div
              aria-busy={isPending || undefined}
              ref={recomendadosRef}
              data-tour={OBJETIVOS_TOUR.recomendados}
              className="min-w-0 xl:col-start-1 xl:row-start-2"
            >
              {isPending ? (
                <RecommendationsSkeleton />
              ) : (
                <section aria-labelledby="preferencias-titulo" className="flex flex-col gap-6">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
                    {/* tabIndex -1: recibe el foco al bajar con la píldora (sin anillo: no es un control). */}
                    <h2
                      ref={tituloRecomendadosRef}
                      id="preferencias-titulo"
                      tabIndex={-1}
                      className="font-display text-section font-bold tracking-[-0.04em] text-foreground outline-none"
                    >
                      Según tus preferencias
                    </h2>
                    <MlFilterChips
                      label="Filtrar recomendaciones"
                      options={recommendationFilters}
                      value={filter}
                      onChange={setFilter}
                    />
                  </div>
                  {/* Resultado del filtro para lectores de pantalla (no se anuncia al cargar). */}
                  <p aria-live="polite" className="sr-only">
                    {filterAnnouncement}
                  </p>
                  {/* Al filtrar: la lista sale con un fundido corto y la nueva entra escalonada. */}
                  {/* Envoltorio estable (la rejilla se re-monta al filtrar): lo observa la píldora. */}
                  <div ref={tarjetasRecomendadasRef}>
                    <AnimatePresence mode="wait" initial={startedLoading}>
                      <motion.div
                      key={filter}
                      className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4"
                      variants={{ ...recommendationsMotion.container, exit: LIST_EXIT }}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                    >
                        {visibleRecommendations.length === 0 ? (
                          <motion.div
                          variants={recommendationsMotion.item}
                          className="rounded-card bg-content1 sm:col-span-2 lg:col-span-3 2xl:col-span-4"
                        >
                            <MlEmptyState
                            size="sm"
                            headingLevel={3}
                            title={`Aún no tenemos recomendaciones de ${filterLabel.toLowerCase()}`}
                            description="Prueba con otra categoría o mira todas las recomendaciones."
                            actionLabel="Ver todas"
                            onAction={() => setFilter("todos")}
                          />
                          </motion.div>
                      ) : (
                        visibleRecommendations.map((product) => {
                          const quantity = quantities[product.id] ?? 1;
                          return (
                            <motion.div key={product.id} variants={recommendationsMotion.item} className="flex" data-tour-item>
                              <OrProductCard
                                className="w-full"
                                title={product.name}
                                description={product.description}
                                imageSrc={product.imageSrc ?? IMAGEN_PRODUCTO_POR_DEFECTO}
                                imageAlt={product.imageAlt}
                                imageKind={product.imageKind}
                                quantity={quantity}
                                onQuantityChange={(value) =>
                                  setQuantities((prev) => ({ ...prev, [product.id]: value }))
                                }
                                // Compra rápida (T-51) con la cantidad del stepper como cantidad inicial.
                                ctaOpensDialog
                                onCtaPress={() =>
                                  abrirCompraRapida({
                                    kind: product.kind,
                                    id: product.id,
                                    name: product.name,
                                    image: product.imageSrc ?? null,
                                    quantity,
                                  })
                                }
                              />
                            </motion.div>
                          );
                        })
                      )}
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </section>
              )}
            </div>
          )}

          {/* Hasta xl: al final, tras las recomendaciones (el orden del DOM coincide con el visual). */}
          {ultimasOrdenes("min-w-0 xl:hidden")}
        </div>

        {/*
          Píldora flotante: franja sticky de alto 0 al final del contenido (el scroll es del `<main>`, no de la
          ventana), con -mt que anula el gap. `bottom-0` cuenta desde el padding inferior de `<main>` (40 px) y la
          píldora baja 16 px más: ~24 px sobre el borde. Las mismas columnas que la rejilla: en xl se centra en la
          columna izquierda. z-20: sobre las cards; bajo el sidebar (30), drawer y modales (50) y el tour (70).
        */}
        <div className="pointer-events-none sticky bottom-0 z-20 -mt-5 grid h-0 grid-cols-1 xl:grid-cols-[minmax(0,1fr)_288px] xl:gap-x-6">
          <div className="relative min-w-0">
            <div className="absolute bottom-[-16px] left-1/2 -translate-x-1/2">
              <MlScrollCue
                className="pointer-events-auto"
                isVisible={estadoRecomendados === "por-debajo" && !tourAbierto}
                label={`${totalRecomendaciones} ${totalRecomendaciones === 1 ? "recomendación" : "recomendaciones"} para ti`}
                onPress={irARecomendaciones}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {content}
      <TourBienvenida
        abrirDesdeUrl={abrirTour}
        puedeIniciar={!(isError && !data)}
        sinRecomendaciones={!!data && recommendationView.todos.length === 0}
      />
    </>
  );
}
