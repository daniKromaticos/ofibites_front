"use client";

import { useId, useMemo, useState } from "react";
import Image from "next/image";

import { ScrollShadow } from "@heroui/react";
import { Plus } from "lucide-react";

import {
  useCompanyAddressBlockingOrders,
  useCreateCompanyAddress,
  useDeleteCompanyAddress,
  useUpdateCompanyAddress,
} from "@/domain/hooks/company-addresses";
import {
  COMPANY_ADDRESS_TYPE_CHOICES,
  COMPANY_ADDRESS_TYPE_LABELS,
} from "@/domain/models";
import { useAuthStore } from "@/domain/stores";
import { CompanyAddress, CreateCompanyAddressRequest, UpdateCompanyAddressRequest } from "@/domain/types";
import { enfocarPrimerCampoInvalido, parsePhone } from "@/shared/utils";
import {
  AtButton,
  MlEmptyState,
  MlPhoneInputCountry,
  OrDeleteAddressModal,
  OrSedeOnboardingCard,
  OrSedeOnboardingModal,
  OrSedeOnboardingModalErrors,
  OrSedeOnboardingModalTextField,
  OrSedeOnboardingModalValues,
} from "@/ui/atomic";

import { mensajeErrorEliminarSede, mensajeErrorSede, sedesLabel } from "../_data/onboarding";

import { useGuardaDobleClic } from "./use-guarda-doble-clic";

/** El Figma no trae país ni ciudad: fijos, como en Mi perfil y el checkout. */
const PAIS = "Venezuela";
const CIUDAD_POR_DEFECTO = "Caracas";
const PAIS_TELEFONO: MlPhoneInputCountry = { code: "VE", name: "Venezuela", dialCode: "58" };

function valoresVacios(): OrSedeOnboardingModalValues {
  // El Figma marca «Oficina» por defecto.
  return { line1: "", line2: "", reference: "", phone: "", phoneCountry: PAIS_TELEFONO, label: "", type: "OFFICE" };
}

function valoresDesdeDireccion(address: CompanyAddress): OrSedeOnboardingModalValues {
  return {
    line1: address.line1,
    line2: address.line2 ?? "",
    reference: address.reference ?? "",
    phone: (address.contactPhone ?? "").replace(/[^\d+]/g, ""),
    phoneCountry: PAIS_TELEFONO,
    label: address.label,
    type: address.type ?? null,
  };
}

/** Requeridos del Figma (dirección, referencias, teléfono y nombre); ciudad y «quién recibe» se completan al guardar. */
function validar(valores: OrSedeOnboardingModalValues): OrSedeOnboardingModalErrors {
  const errores: OrSedeOnboardingModalErrors = {};
  if (!valores.line1.trim()) errores.line1 = "Escribe la dirección.";
  if (!valores.reference.trim()) errores.reference = "Escribe las indicaciones para la entrega.";
  if (!valores.phone) errores.phone = "Escribe un teléfono de contacto.";
  else if (!parsePhone(valores.phone, valores.phoneCountry.code).ok) errores.phone = "Revisa el número de teléfono.";
  if (!valores.label.trim()) errores.label = "Ponle un nombre a la sede.";
  return errores;
}

interface PasoSedesProps {
  addresses: CompanyAddress[];
  isRefreshing: boolean;
  onContinue: () => void;
}

/**
 * Paso 2 (Figma `3247:12801` vacío, `3392:2924` agregar, `3392:3025` con sede): las sedes son las direcciones de la
 * empresa (T-31) con su `type` (T-34). Hace falta al menos una para continuar. Reutiliza `OrAddressFormModal`,
 * `OrAddressCard` y `OrDeleteAddressModal` de Mi perfil.
 */
export function PasoSedes({ addresses, isRefreshing, onContinue }: PasoSedesProps) {
  const id = useId();
  const create = useCreateCompanyAddress();
  const update = useUpdateCompanyAddress();
  const remove = useDeleteCompanyAddress();
  const esDobleClic = useGuardaDobleClic();

  const nombreAdmin = useAuthStore((state) => state.user?.name ?? "");
  const [modal, setModal] = useState<{ mode: "create" | "edit"; address: CompanyAddress | null } | null>(null);
  const [valores, setValores] = useState<OrSedeOnboardingModalValues>(() => valoresVacios());
  const [errores, setErrores] = useState<OrSedeOnboardingModalErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [errorContinuar, setErrorContinuar] = useState<string | null>(null);

  const [eliminando, setEliminando] = useState<CompanyAddress | null>(null);
  const [errorEliminar, setErrorEliminar] = useState<string | null>(null);
  const blockingOrdersQuery = useCompanyAddressBlockingOrders(eliminando?.id ?? null);

  const sedes = useMemo(
    () =>
      [...addresses].sort(
        (a, b) => Number(Boolean(b.isPrimary)) - Number(Boolean(a.isPrimary)) || a.label.localeCompare(b.label, "es"),
      ),
    [addresses],
  );
  const isSubmitting = create.isPending || update.isPending;
  const errorContinuarId = `${id}-error`;

  const abrirCrear = () => {
    setValores(valoresVacios());
    setErrores({});
    setFormError(null);
    setModal({ mode: "create", address: null });
  };

  const abrirEditar = (address: CompanyAddress) => {
    setValores(valoresDesdeDireccion(address));
    setErrores({});
    setFormError(null);
    setModal({ mode: "edit", address });
  };

  const cambiarCampo = <F extends keyof OrSedeOnboardingModalValues>(
    field: F,
    value: OrSedeOnboardingModalValues[F],
  ) => {
    setValores((actual) => ({ ...actual, [field]: value }));
    if (field !== "type" && field !== "phoneCountry") {
      const campo = field as OrSedeOnboardingModalTextField;
      if (errores[campo]) setErrores((actual) => ({ ...actual, [campo]: undefined }));
    }
  };

  const guardar = () => {
    if (!modal || isSubmitting) return;
    const nuevosErrores = validar(valores);
    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) {
      enfocarPrimerCampoInvalido();
      return;
    }

    setFormError(null);
    const telefono = parsePhone(valores.phone, valores.phoneCountry.code);
    const contactPhone = telefono.ok ? telefono.international : valores.phone;
    const line2 = valores.line2.trim();
    const comunes = {
      label: valores.label.trim(),
      line1: valores.line1.trim(),
      reference: valores.reference.trim(),
      country: PAIS,
      isShipping: true,
      contactPhone,
    };
    const alFallar = (error: unknown) => setFormError(mensajeErrorSede(error));

    if (modal.mode === "create") {
      const body: CreateCompanyAddressRequest = {
        ...comunes,
        // El Figma no pide ciudad ni «quién recibe»: se completan con valores por defecto (editables en Mi perfil).
        city: CIUDAD_POR_DEFECTO,
        contactName: nombreAdmin.trim() || "Administrador",
        // La primera sede queda como principal.
        isPrimary: sedes.length === 0,
        ...(valores.type && { type: valores.type }),
        ...(line2 && { line2 }),
      };
      create
        .mutateAsync(body)
        .then(() => {
          setModal(null);
          setErrorContinuar(null);
        })
        .catch(alFallar);
    } else if (modal.address) {
      // Ciudad, estado, contacto y «principal» no se editan aquí: se conservan.
      const body: UpdateCompanyAddressRequest = { ...comunes, line2: line2 || null, type: valores.type };
      update
        .mutateAsync({ id: modal.address.id, body })
        .then(() => setModal(null))
        .catch(alFallar);
    }
  };

  const confirmarEliminar = () => {
    if (!eliminando || remove.isPending) return;
    setErrorEliminar(null);
    remove
      .mutateAsync(eliminando.id)
      .then(() => setEliminando(null))
      .catch((error: unknown) => setErrorEliminar(mensajeErrorEliminarSede(error)));
  };

  const continuar = () => {
    if (esDobleClic()) return;
    if (sedes.length === 0) {
      setErrorContinuar("Agrega al menos una sede para continuar.");
      return;
    }
    onContinue();
  };

  return (
    <div className="flex min-h-0 w-full flex-col gap-[25px] fit-viewport:gap-5">
      {/* Con `fitViewport` (layout), solo la lista hace scroll; «Continuar» queda fijo. */}
      <ScrollShadow
        size={32}
        className="-mx-2 min-h-0 w-[calc(100%+1rem)] overscroll-contain px-2 py-1.5"
      >
        {sedes.length === 0 ? (
          <div className="rounded-card border border-border-subtle bg-content1">
            <MlEmptyState
              headingLevel={2}
              icon={<Image src="/images/categories/croissant-relleno.png" alt="" width={40} height={40} />}
              title="Todavía no hay sedes"
              description="Agrega al menos una para poder confirmar los pedidos. Después podrás sumar todas las que necesites."
              actionLabel="Agregar sede"
              actionIcon={<Plus aria-hidden="true" className="size-4" />}
              onAction={abrirCrear}
            />
          </div>
        ) : (
          <section aria-labelledby={`${id}-titulo`} aria-busy={isRefreshing || undefined} className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <h2 id={`${id}-titulo`} className="font-display text-[21px] font-bold leading-7 text-foreground">
                Tus sedes
              </h2>
              <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold leading-4 text-primary-foreground">
                {sedesLabel(sedes.length)}
              </span>
            </div>
            <ul className="flex flex-col gap-3">
              {sedes.map((address) => (
                <li key={address.id}>
                  <OrSedeOnboardingCard
                    label={address.label}
                    addressLine={[address.line1, address.line2].filter(Boolean).join(", ")}
                    phone={address.contactPhone}
                    typeLabel={address.type ? COMPANY_ADDRESS_TYPE_LABELS[address.type] : null}
                    onEdit={() => abrirEditar(address)}
                    onDelete={() => {
                      setErrorEliminar(null);
                      setEliminando(address);
                    }}
                  />
                </li>
              ))}
            </ul>
            <AtButton
              size="sm"
              variant="bordered"
              className="self-center border-primary px-4 text-[13px] text-primary"
              onPress={abrirCrear}
              startContent={<Plus aria-hidden="true" className="size-4" />}
            >
              Agregar sede
            </AtButton>
            <p className="text-center text-[13px] leading-[18px] text-muted">
              Podrás agregar, editar o eliminar sedes cuando quieras desde tu perfil.
            </p>
          </section>
        )}
      </ScrollShadow>

      <div className="flex shrink-0 flex-col gap-2">
        <AtButton
          size="lg"
          fullWidth
          onPress={continuar}
          aria-describedby={errorContinuar ? errorContinuarId : undefined}
        >
          Continuar al paso 3
        </AtButton>
        {errorContinuar && (
          <p
            id={errorContinuarId}
            role="alert"
            className="flex items-center justify-center gap-2 text-[13px] font-semibold text-accent before:size-[7px] before:shrink-0 before:rounded-full before:bg-accent before:content-['']"
          >
            {errorContinuar}
          </p>
        )}
      </div>

      <OrSedeOnboardingModal
        isOpen={modal !== null}
        mode={modal?.mode ?? "create"}
        values={valores}
        errors={errores}
        onChange={cambiarCampo}
        typeOptions={COMPANY_ADDRESS_TYPE_CHOICES}
        formError={formError}
        isSubmitting={isSubmitting}
        onSubmit={guardar}
        onClose={() => {
          if (!isSubmitting) setModal(null);
        }}
      />

      <OrDeleteAddressModal
        isOpen={eliminando !== null}
        addressLabel={eliminando?.label ?? ""}
        blockingOrders={blockingOrdersQuery.data}
        isCheckingBlockingOrders={blockingOrdersQuery.isLoading}
        isDeleting={remove.isPending}
        deleteError={errorEliminar}
        onClose={() => {
          if (!remove.isPending) setEliminando(null);
        }}
        onConfirm={confirmarEliminar}
      />
    </div>
  );
}
