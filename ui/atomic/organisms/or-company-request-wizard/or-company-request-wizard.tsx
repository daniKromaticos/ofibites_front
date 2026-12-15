"use client";

import { FormEvent, useEffect, useId, useRef, useState } from "react";

import { ScrollShadow, SelectItem } from "@heroui/react";

import {
  CreateCompanyRequest,
  ORDER_FREQUENCY_LABELS,
  OrderFrequency,
  PEOPLE_PER_ORDER_LABELS,
  PeoplePerOrderRange,
  REGISTRATION_SOLUTION_LABELS,
  RegistrationSolution,
} from "@/domain/types";
import { parsePhone, parseRif, RIF_ERROR_MESSAGES } from "@/shared/utils";
import {
  AtButton,
  AtCheckbox,
  AtInput,
  AtInputProps,
  AtSelect,
  AtTextarea,
  AtTextLink,
} from "@/ui/atomic/atoms";
import {
  MlAuthHeader,
  MlChoiceChips,
  MlForm,
  MlFormAlert,
  MlPhoneInput,
  MlPhoneInputCountry,
  MlStepIndicator,
} from "@/ui/atomic/molecules";

import {
  EMPLOYEE_RANGES,
  ORDER_FREQUENCY_OPTIONS,
  PEOPLE_PER_ORDER_OPTIONS,
  RIF_PREFIXES,
  SOLUTION_OPTIONS,
} from "./or-company-request-wizard.constants";
import {
  CompanyRequestField,
  OrCompanyRequestWizardProps,
  OrCompanyRequestWizardSubmitError,
} from "./or-company-request-wizard.types";

/** Nombres de los pasos (solo para lectores de pantalla; el Figma muestra números). */
const STEP_NAMES = ["Empresa", "Contacto", "Lo que necesitan", "Confirma y envía"];

/**
 * Copy literal del Figma (3244:12471 · 3346:1839 · 3346:1952), salvo el paso 3, que no está en
 * el Figma (T-12), y el "Cuatro pasos" del paso 1 (el Figma dice "Tres").
 */
const STEP_COPY = [
  {
    title: "Solicita acceso para tu empresa",
    subtitle: "Completa la solicitud en pocos minutos y te responderemos en menos de 24 horas hábiles.",
  },
  {
    title: "¿Con quién hablaremos?",
    subtitle: "Usamos estos datos para confirmar el acceso. Si se aprueba, podrás invitar a tu equipo.",
  },
  {
    title: "Cuéntanos qué necesitan",
    subtitle: "Estas respuestas nos ayudan a evaluar la solicitud y a conocer lo que necesitan.",
  },
  {
    title: "Revisa antes de enviar",
    subtitle: "Si algo no está bien, puedes corregirlo sin perder lo que ya escribiste.",
  },
];

const LAST_STEP = STEP_COPY.length - 1;

const SUBMIT_ERROR_MESSAGE = "No pudimos enviar la solicitud. Tus respuestas siguen aquí: inténtalo de nuevo.";
const TERMS_URL = "/terminos";
const PRIVACY_URL = "/privacidad";

type ErrorKey = CompanyRequestField | "terms";

const STEP_FIELDS: ErrorKey[][] = [
  ["legalName", "taxId", "employeeCount"],
  ["contactName", "position", "contactEmail", "contactPhone"],
  ["generalNeed", "interestedSolutions", "orderFrequency", "peoplePerOrder", "additionalComments"],
  ["terms"],
];

/** Nombre del control en el DOM, para llevarle el foco. */
const CONTROL_NAME: Record<ErrorKey, string> = {
  legalName: "legalName",
  taxId: "taxIdNumber",
  employeeCount: "employeeRange",
  contactName: "contactName",
  position: "position",
  contactEmail: "contactEmail",
  contactPhone: "contactPhone",
  generalNeed: "generalNeed",
  interestedSolutions: "interestedSolutions",
  orderFrequency: "orderFrequency",
  peoplePerOrder: "peoplePerOrder",
  additionalComments: "additionalComments",
  terms: "acceptTerms",
};

/** Longitudes máximas del contrato `POST /company-requests`. */
const MAX_LENGTH = {
  legalName: 200,
  taxId: 50,
  contactName: 150,
  contactEmail: 150,
  contactPhone: 50,
  position: 100,
  generalNeed: 500,
  additionalComments: 1000,
} as const;

/** Parecido a `@IsEmail` del back: dominio con punto y TLD de al menos 2 letras (rechaza `a@b.c`). */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[A-Za-z]{2,}$/;
/** "J-123456789", "j 12345678-9", "J123…": letra de prefijo + separador opcional al inicio del número. */
const RIF_LEADING_PREFIX = /^\s*([A-Za-z])\s*[-.\s]?\s*/;
/** Un submit que llega antes de esto tras cambiar de paso es el segundo clic de un doble clic. */
const STEP_CHANGE_GUARD_MS = 400;

interface FormValues {
  legalName: string;
  taxIdPrefix: string;
  taxIdNumber: string;
  employeeRange: string | null;
  contactName: string;
  position: string;
  contactEmail: string;
  /** Lo que devuelve `MlPhoneInput` (`+584121234567`, o `""`), aún sin validar: el E.164 sale de `parsePhone`. */
  contactPhone: string;
  phoneCountry: MlPhoneInputCountry;
  generalNeed: string;
  interestedSolutions: RegistrationSolution[];
  orderFrequency: OrderFrequency | null;
  peoplePerOrder: PeoplePerOrderRange | null;
  additionalComments: string;
  acceptTerms: boolean;
}

const EMPTY_VALUES: FormValues = {
  legalName: "",
  taxIdPrefix: "J",
  taxIdNumber: "",
  employeeRange: null,
  contactName: "",
  position: "",
  contactEmail: "",
  contactPhone: "",
  phoneCountry: { code: "VE", name: "Venezuela", dialCode: "58" },
  generalNeed: "",
  interestedSolutions: [],
  orderFrequency: null,
  peoplePerOrder: null,
  additionalComments: "",
  acceptTerms: false,
};

type FieldErrors = Partial<Record<ErrorKey, string>>;

const collapseSpaces = (value: string) => value.trim().replace(/\s+/g, " ");

/**
 * RIF como lo muestra el Figma: `J-30123456-1` (8 dígitos, con ceros a la izquierda en V/E, y el
 * verificador). Solo se usa con el RIF ya validado; si no lo está, devuelve lo escrito.
 */
function formatTaxId(values: FormValues): string {
  const rif = parseRif(values.taxIdPrefix, values.taxIdNumber);
  return rif.ok ? rif.value : `${values.taxIdPrefix}-${values.taxIdNumber.trim()}`;
}

/** Teléfono en E.164 (`+584121234567`, sin el 0 nacional), como lo espera el contrato. */
function phoneE164(values: FormValues): string {
  const phone = parsePhone(values.contactPhone, values.phoneCountry.code);
  return phone.ok ? phone.e164 : values.contactPhone;
}

/** Teléfono legible para el resumen, p. ej. `+58 412 1234567`. */
function phoneInternational(values: FormValues): string {
  const phone = parsePhone(values.contactPhone, values.phoneCountry.code);
  return phone.ok ? phone.international : values.contactPhone;
}

function validateField(key: ErrorKey, values: FormValues): string | undefined {
  switch (key) {
    case "legalName": {
      const value = values.legalName.trim();
      if (!value) return "Escribe el nombre de la empresa.";
      if (value.length > MAX_LENGTH.legalName) return `Usa como máximo ${MAX_LENGTH.legalName} caracteres.`;
      return undefined;
    }
    case "taxId": {
      const rif = parseRif(values.taxIdPrefix, values.taxIdNumber);
      return rif.ok ? undefined : RIF_ERROR_MESSAGES[rif.error];
    }
    case "employeeCount":
      return undefined;
    case "contactName": {
      const value = values.contactName.trim();
      if (!value) return "Escribe tu nombre y apellido.";
      if (value.length > MAX_LENGTH.contactName) return `Usa como máximo ${MAX_LENGTH.contactName} caracteres.`;
      return undefined;
    }
    case "position":
      return values.position.trim().length > MAX_LENGTH.position
        ? `Usa como máximo ${MAX_LENGTH.position} caracteres.`
        : undefined;
    case "contactEmail": {
      const value = values.contactEmail.trim();
      if (!value) return "Escribe el correo de la empresa.";
      if (value.length > MAX_LENGTH.contactEmail) return `Usa como máximo ${MAX_LENGTH.contactEmail} caracteres.`;
      if (!EMAIL_PATTERN.test(value)) return "Revisa el correo: parece que falta algo.";
      return undefined;
    }
    case "contactPhone": {
      if (!values.contactPhone) return "Escribe el número de teléfono.";
      if (!parsePhone(values.contactPhone, values.phoneCountry.code).ok) {
        return "Revisa el número de teléfono.";
      }
      return undefined;
    }
    case "generalNeed": {
      const value = collapseSpaces(values.generalNeed);
      if (!value) return "Cuéntanos en una frase qué necesitan.";
      if (value.length > MAX_LENGTH.generalNeed) return `Usa como máximo ${MAX_LENGTH.generalNeed} caracteres.`;
      return undefined;
    }
    case "interestedSolutions":
      return values.interestedSolutions.length > 0 ? undefined : "Elige al menos una opción.";
    case "orderFrequency":
      return values.orderFrequency ? undefined : "Elige cada cuánto harían pedidos.";
    case "peoplePerOrder":
      return values.peoplePerOrder ? undefined : "Elige para cuántas personas sería cada pedido.";
    case "additionalComments":
      return values.additionalComments.trim().length > MAX_LENGTH.additionalComments
        ? `Usa como máximo ${MAX_LENGTH.additionalComments} caracteres.`
        : undefined;
    case "terms":
      return values.acceptTerms
        ? undefined
        : "Acepta los términos y la política de privacidad para enviar la solicitud.";
  }
}

function validateStep(step: number, values: FormValues): FieldErrors {
  const errors: FieldErrors = {};
  for (const key of STEP_FIELDS[step]) {
    const error = validateField(key, values);
    if (error) errors[key] = error;
  }
  return errors;
}

/**
 * Payload según el contrato. La casilla de términos es solo del front y no se envía.
 * Solo se llama tras validar todos los pasos: frecuencia y personas ya no son `null`.
 */
function toPayload(values: FormValues): CreateCompanyRequest {
  const position = collapseSpaces(values.position);
  // Se conservan los saltos de línea de los comentarios; el back hace `trim`.
  const additionalComments = values.additionalComments.trim();
  return {
    legalName: collapseSpaces(values.legalName),
    taxId: formatTaxId(values),
    contactName: collapseSpaces(values.contactName),
    contactEmail: values.contactEmail.trim(),
    contactPhone: phoneE164(values),
    ...(position && { position }),
    ...(values.employeeRange && { employeeCount: Number(values.employeeRange) }),
    generalNeed: collapseSpaces(values.generalNeed),
    interestedSolutions: values.interestedSolutions,
    orderFrequency: values.orderFrequency as OrderFrequency,
    peoplePerOrder: values.peoplePerOrder as PeoplePerOrderRange,
    ...(additionalComments && { additionalComments }),
  };
}

function isSubmitError(error: unknown): error is OrCompanyRequestWizardSubmitError {
  return (
    typeof error === "object" &&
    error !== null &&
    typeof (error as { message?: unknown }).message === "string"
  );
}

interface SummaryBlockProps {
  title: string;
  /** `isLong`: texto libre (necesidad, comentarios): va bajo la etiqueta y alineado a la izquierda. */
  rows: { label: string; value: string; isLong?: boolean }[];
  onEdit: () => void;
  isDisabled?: boolean;
}

/** Bloque del resumen (Figma 3346:1952, "Bloque"): título `brand`, "Editar" y filas etiqueta/valor. */
function SummaryBlock({ title, rows, onEdit, isDisabled }: SummaryBlockProps) {
  return (
    <section aria-label={title} className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[13px] font-bold leading-4 text-brand">{title}</h2>
        <AtButton
          size="xs"
          variant="light"
          color="default"
          aria-label={`Editar ${title.toLowerCase()}`}
          className="-my-1.5 -mr-2 h-7 px-2 text-[13px] font-semibold text-accent data-[hover=true]:bg-surface-sand/60"
          onPress={onEdit}
          isDisabled={isDisabled}
        >
          Editar
        </AtButton>
      </div>
      <dl className="flex flex-col gap-2.5">
        {rows.map((row) =>
          row.isLong ? (
            <div key={row.label} className="flex flex-col gap-1 text-[13px] font-semibold leading-4">
              <dt className="text-placeholder">{row.label}</dt>
              <dd className="min-w-0 whitespace-pre-line break-words leading-[19px] text-foreground">{row.value}</dd>
            </div>
          ) : (
            <div key={row.label} className="flex items-baseline justify-between gap-3 text-[13px] font-semibold leading-4">
              <dt className="shrink-0 text-placeholder">{row.label}</dt>
              <dd className="min-w-0 break-words text-right text-foreground">{row.value}</dd>
            </div>
          ),
        )}
      </dl>
    </section>
  );
}

/**
 * Asistente de la solicitud de ingreso (Figma 3244:12471 · 3346:1839 · 3346:1952).
 * Valida cada paso antes de avanzar, lleva el foco al título del paso nuevo y protege contra
 * el doble clic (el botón submit cambia de función en el mismo sitio).
 */
export function OrCompanyRequestWizard({
  onSubmit,
  isSubmitting = false,
  footer,
}: OrCompanyRequestWizardProps) {
  const id = useId();
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<FormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  // Se entra a un paso desde "Editar" (o por un error del servidor): su botón vuelve al resumen.
  const [isEditingFromSummary, setIsEditingFromSummary] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const formErrorRef = useRef<HTMLDivElement>(null);
  const pendingFocus = useRef<ErrorKey | null>(null);
  const hasMounted = useRef(false);
  const stepChangedAt = useRef(0);
  const submittingRef = useRef(false);

  /**
   * Lleva `element` a la vista moviendo solo la zona de campos: `scrollIntoView` y `focus()` sin
   * `preventScroll` desplazan también la ventana y la pantalla (alto fijo) queda corrida.
   */
  const revealInScrollArea = (element: HTMLElement) => {
    const area = scrollAreaRef.current;
    if (!area) return;
    const areaRect = area.getBoundingClientRect();
    const rect = element.getBoundingClientRect();
    const margin = 32; // alto de la sombra del ScrollShadow
    if (rect.bottom > areaRect.bottom - margin) {
      area.scrollBy({ top: rect.bottom - areaRect.bottom + margin });
    } else if (rect.top < areaRect.top + margin) {
      area.scrollBy({ top: rect.top - areaRect.top - margin });
    }
  };

  const focusControl = (key: ErrorKey) => {
    const name = CONTROL_NAME[key];
    const control =
      containerRef.current?.querySelector<HTMLElement>(`[name="${name}"]:checked`) ??
      containerRef.current?.querySelector<HTMLElement>(`[name="${name}"]`);
    if (!control) return;
    control.focus({ preventScroll: true });
    revealInScrollArea(control);
    // El foco solo muestra el control; con scroll interno el mensaje de error (debajo) puede quedar
    // fuera. Tras pintar el error, se lleva a la vista el más bajo de los textos de `aria-describedby`.
    requestAnimationFrame(() => {
      // HeroUI `Checkbox` deja `aria-describedby` en su `<label>`, no en el input.
      const describedBy =
        control.getAttribute("aria-describedby") ?? control.closest("label")?.getAttribute("aria-describedby");
      const ids = describedBy?.split(/\s+/) ?? [];
      const described = ids
        .map((describedId) => document.getElementById(describedId))
        .filter((element): element is HTMLElement => element !== null);
      const bottomOf = (element: HTMLElement) => element.getBoundingClientRect().bottom;
      const lowest = described.sort((a, b) => bottomOf(b) - bottomOf(a))[0];
      if (lowest) revealInScrollArea(lowest);
    });
  };

  // Al cambiar de paso, el foco va al título del paso nuevo (o al campo con el error).
  useEffect(() => {
    if (!hasMounted.current) {
      hasMounted.current = true;
      return;
    }
    const key = pendingFocus.current;
    pendingFocus.current = null;
    // La zona de campos es el mismo elemento en todos los pasos: el paso nuevo empieza arriba.
    scrollAreaRef.current?.scrollTo({ top: 0 });
    if (key) {
      focusControl(key);
      return;
    }
    titleRef.current?.focus({ preventScroll: true });
  }, [step]);

  // El error del envío sale al final del resumen: si la zona de campos tiene scroll, se lleva a la vista.
  useEffect(() => {
    if (formError && formErrorRef.current) revealInScrollArea(formErrorRef.current);
  }, [formError]);

  const patchValues = (patch: Partial<FormValues>, errorKey: ErrorKey) => {
    const next = { ...values, ...patch };
    setValues(next);
    // Si el campo ya mostraba un error, se revalida al escribir para quitarlo en cuanto sea válido.
    if (errors[errorKey]) setErrors((prev) => ({ ...prev, [errorKey]: validateField(errorKey, next) }));
  };

  const update = <K extends keyof FormValues>(field: K, value: FormValues[K], errorKey: ErrorKey) =>
    patchValues({ [field]: value } as Partial<FormValues>, errorKey);

  /**
   * La ayuda del Figma pide "por ejemplo J-123456789": si el número empieza por una letra de
   * prefijo válida, la letra pasa al selector y se quita del número.
   */
  const updateTaxIdNumber = (value: string) => {
    const match = RIF_LEADING_PREFIX.exec(value);
    const prefix = match?.[1].toUpperCase();
    if (match && prefix && RIF_PREFIXES.some((item) => item.key === prefix)) {
      patchValues({ taxIdPrefix: prefix, taxIdNumber: value.slice(match[0].length) }, "taxId");
      return;
    }
    update("taxIdNumber", value, "taxId");
  };

  /**
   * El 2.º clic de un doble clic cae sobre lo que ocupa el sitio del botón en el paso nuevo
   * ("Enviar", "Atrás", "Editar", la casilla de términos, los chips): se ignora durante unos 400 ms.
   */
  const isJustAfterStepChange = () => Date.now() - stepChangedAt.current < STEP_CHANGE_GUARD_MS;

  const goToStep = (next: number) => {
    stepChangedAt.current = Date.now();
    setFormError(null);
    if (next === LAST_STEP) setIsEditingFromSummary(false);
    setStep(next);
  };

  const editFromSummary = (target: number, focusKey?: ErrorKey) => {
    pendingFocus.current = focusKey ?? null;
    setIsEditingFromSummary(true);
    goToStep(target);
  };

  /** Paso siguiente; si se viene del resumen, el primer paso posterior con errores o el resumen. */
  const nextStepAfter = (from: number) => {
    if (!isEditingFromSummary) return from + 1;
    for (let index = from + 1; index < LAST_STEP; index += 1) {
      if (Object.keys(validateStep(index, values)).length > 0) return index;
    }
    return LAST_STEP;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting || submittingRef.current) return;
    if (isJustAfterStepChange()) return;

    const stepErrors = validateStep(step, values);
    setErrors((prev) => ({ ...prev, ...stepErrors }));
    const firstInvalid = STEP_FIELDS[step].find((key) => stepErrors[key]);
    if (firstInvalid) {
      focusControl(firstInvalid);
      return;
    }

    if (step < LAST_STEP) {
      goToStep(nextStepAfter(step));
      return;
    }

    // Último paso (resumen): se revalidan los pasos anteriores por si se editó algo.
    for (let index = 0; index < LAST_STEP; index += 1) {
      const previousErrors = validateStep(index, values);
      const key = STEP_FIELDS[index].find((field) => previousErrors[field]);
      if (key) {
        setErrors((prev) => ({ ...prev, ...previousErrors }));
        editFromSummary(index, key);
        return;
      }
    }

    setFormError(null);
    submittingRef.current = true;
    try {
      await onSubmit(toPayload(values));
    } catch (error) {
      const submitError: OrCompanyRequestWizardSubmitError = isSubmitError(error)
        ? error
        : { message: SUBMIT_ERROR_MESSAGE };
      const field = submitError.field;
      if (field) {
        setErrors((prev) => ({ ...prev, [field]: submitError.message }));
        editFromSummary(STEP_FIELDS.findIndex((fields) => fields.includes(field)), field);
        return;
      }
      setFormError(submitError.message);
    } finally {
      submittingRef.current = false;
    }
  };

  const inputProps = (
    key: "legalName" | "contactName" | "position" | "contactEmail" | "generalNeed",
    label: string,
  ): Partial<AtInputProps> => ({
    name: CONTROL_NAME[key],
    label,
    labelPlacement: "inside",
    value: values[key],
    onValueChange: (value: string) => update(key, value, key),
    isInvalid: Boolean(errors[key]),
    errorMessage: errors[key],
    maxLength: MAX_LENGTH[key],
    // Etiqueta interna: con `h-12` (alto del AtInput) no caben la etiqueta subida y el texto escrito
    // y se pegan; HeroUI la calcula para `h-14`.
    classNames: {
      label: "text-base font-semibold text-placeholder",
      inputWrapper: "h-14",
    },
  });

  const employeeLabel = EMPLOYEE_RANGES.find((range) => range.value === values.employeeRange)?.label;
  const taxIdHelpId = `${id}-rif-help`;
  const phoneHelpId = `${id}-phone-help`;
  const needHelpId = `${id}-need-help`;
  const solutionsLabel = values.interestedSolutions
    .map((solution) => REGISTRATION_SOLUTION_LABELS[solution])
    .join(", ");
  const additionalComments = values.additionalComments.trim();
  const termsErrorId = `${id}-terms-error`;
  const primaryLabel =
    step === LAST_STEP
      ? isSubmitting
        ? "Enviando la solicitud…"
        : "Enviar solicitud"
      : isEditingFromSummary ? "Volver al resumen" : "Continuar";

  return (
    <div ref={containerRef} className="flex min-h-0 flex-col gap-12 fit-viewport:gap-8">
      <MlStepIndicator steps={STEP_NAMES} currentStep={step} label="Solicitud de ingreso" className="shrink-0" />

      <div className="flex min-h-0 flex-col gap-[25px] fit-viewport:gap-5">
        <MlAuthHeader
          title={STEP_COPY[step].title}
          subtitle={STEP_COPY[step].subtitle}
          className="shrink-0"
          titleRef={titleRef}
        />

        <MlForm
          validationBehavior="aria"
          onSubmit={handleSubmit}
          className="mx-auto min-h-0 w-full max-w-[578px] flex-nowrap gap-[33px] fit-viewport:gap-6"
        >
          {/*
            Zona de campos: con TmAuthLayout `fitViewport` es lo único que hace scroll (el stepper, el
            título y los botones quedan fijos). El padding con margen negativo evita que el overflow
            recorte los anillos de foco; la sombra (máscara) avisa de que hay más contenido arriba o abajo.
          */}
          <ScrollShadow
            ref={scrollAreaRef}
            size={32}
            className="scrollbar-ofi -mx-2 min-h-0 w-[calc(100%+1rem)] scroll-py-8 overscroll-contain px-2 py-1.5"
          >
            {step === 0 && (
              <div className="flex w-full flex-col gap-[15px]">
                <AtInput {...inputProps("legalName", "Nombre de la empresa")} autoComplete="organization" aria-required="true" />

                <div className="flex flex-col gap-[15px]">
                  <div className="flex items-start gap-3">
                    <AtSelect
                      aria-label="Tipo de RIF"
                      name="taxIdPrefix"
                      className="w-[88px] shrink-0"
                      classNames={{ popoverContent: "min-w-[220px]" }}
                      selectedKeys={[values.taxIdPrefix]}
                      disallowEmptySelection
                      renderValue={(items) => items.map((item) => item.key)}
                      onSelectionChange={(keys) => {
                        const [key] = Array.from(keys);
                        if (key) update("taxIdPrefix", String(key), "taxId");
                      }}
                    >
                      {RIF_PREFIXES.map((prefix) => (
                        <SelectItem key={prefix.key} textValue={prefix.label}>
                          {prefix.label}
                        </SelectItem>
                      ))}
                    </AtSelect>
                    <AtInput
                      name="taxIdNumber"
                      aria-label="Número de RIF"
                      placeholder="000000000-0"
                      inputMode="numeric"
                      autoComplete="off"
                      aria-required="true"
                      aria-describedby={taxIdHelpId}
                      value={values.taxIdNumber}
                      onValueChange={updateTaxIdNumber}
                      isInvalid={Boolean(errors.taxId)}
                      errorMessage={errors.taxId}
                      maxLength={20}
                    />
                  </div>
                  <p id={taxIdHelpId} className="text-pretty text-xs font-semibold leading-4 text-accent">
                    Escríbelo como aparece en el registro fiscal. Ejemplo: J-123456789.
                  </p>
                </div>

                <MlChoiceChips
                  name="employeeRange"
                  label="¿Cuántas personas trabajan en la empresa?"
                  options={[...EMPLOYEE_RANGES]}
                  value={values.employeeRange}
                  onChange={(value) => !isJustAfterStepChange() && update("employeeRange", value, "employeeCount")}
                  isInvalid={Boolean(errors.employeeCount)}
                  errorMessage={errors.employeeCount}
                />
              </div>
            )}

            {step === 1 && (
              <div className="flex w-full flex-col gap-4">
                <div className="flex flex-col gap-4 sm:flex-row">
                  <AtInput {...inputProps("contactName", "Nombre y apellido")} autoComplete="name" aria-required="true" />
                  <AtInput {...inputProps("position", "Cargo en la empresa")} autoComplete="organization-title" />
                </div>
                <AtInput
                  {...inputProps("contactEmail", "Correo corporativo")}
                  type="email"
                  autoComplete="email"
                  aria-required="true"
                />
                <div className="flex flex-col gap-4">
                  <MlPhoneInput
                    name={CONTROL_NAME.contactPhone}
                    defaultCountry={values.phoneCountry.code}
                    label={`Teléfono de contacto, sin el código +${values.phoneCountry.dialCode}`}
                    placeholder="412 000 0000"
                    isRequired
                    aria-describedby={phoneHelpId}
                    value={values.contactPhone}
                    onChange={(contactPhone, phoneCountry) => patchValues({ contactPhone, phoneCountry }, "contactPhone")}
                    isInvalid={Boolean(errors.contactPhone)}
                    errorMessage={errors.contactPhone}
                  />
                  <p id={phoneHelpId} className="text-pretty px-[19px] text-xs font-semibold leading-4 text-placeholder">
                    Si el número no es de Venezuela, busca el código del país en la lista.
                  </p>
                </div>
              </div>
            )}

            {step === 2 && (
              // `pb-8`: el último campo, al llegar al final del scroll, queda libre de la sombra inferior.
              <div className="flex w-full flex-col gap-[25px] pb-8">
                <div className="flex flex-col gap-2">
                  <AtInput
                    {...inputProps("generalNeed", "En una frase, ¿qué necesitan?")}
                    autoComplete="off"
                    aria-required="true"
                    aria-describedby={needHelpId}
                  />
                  <p id={needHelpId} className="text-pretty px-[19px] text-xs font-semibold leading-4 text-placeholder">
                    Por ejemplo: Almuerzos para las reuniones de los lunes.
                  </p>
                </div>

                <MlChoiceChips
                  selectionMode="multiple"
                  name={CONTROL_NAME.interestedSolutions}
                  label="¿Qué les gustaría pedir?"
                  description="Elige todas las opciones que apliquen."
                  options={SOLUTION_OPTIONS}
                  columns={3}
                  value={values.interestedSolutions}
                  onChange={(value) =>
                    !isJustAfterStepChange() && update("interestedSolutions", value as RegistrationSolution[], "interestedSolutions")
                  }
                  isInvalid={Boolean(errors.interestedSolutions)}
                  errorMessage={errors.interestedSolutions}
                />

                <MlChoiceChips
                  name={CONTROL_NAME.orderFrequency}
                  label="¿Cada cuánto harían pedidos?"
                  options={ORDER_FREQUENCY_OPTIONS}
                  columns={3}
                  value={values.orderFrequency}
                  onChange={(value) => !isJustAfterStepChange() && update("orderFrequency", value as OrderFrequency, "orderFrequency")}
                  isInvalid={Boolean(errors.orderFrequency)}
                  errorMessage={errors.orderFrequency}
                />

                <MlChoiceChips
                  name={CONTROL_NAME.peoplePerOrder}
                  label="¿Para cuántas personas sería cada pedido?"
                  description="Un aproximado está bien."
                  options={PEOPLE_PER_ORDER_OPTIONS}
                  value={values.peoplePerOrder}
                  onChange={(value) => !isJustAfterStepChange() && update("peoplePerOrder", value as PeoplePerOrderRange, "peoplePerOrder")}
                  isInvalid={Boolean(errors.peoplePerOrder)}
                  errorMessage={errors.peoplePerOrder}
                />

                <AtTextarea
                  name={CONTROL_NAME.additionalComments}
                  label="¿Algo más que debamos saber? (opcional)"
                  labelPlacement="outside-top"
                  placeholder="Alergias, horarios de entrega o cualquier otro detalle importante."
                  minRows={3}
                  maxRows={8}
                  value={values.additionalComments}
                  onValueChange={(value) => update("additionalComments", value, "additionalComments")}
                  isInvalid={Boolean(errors.additionalComments)}
                  errorMessage={errors.additionalComments}
                  maxLength={MAX_LENGTH.additionalComments}
                  classNames={{ label: "text-[17px] font-semibold leading-[21px] text-primary pb-2.5" }}
                />
              </div>
            )}

            {step === LAST_STEP && (
              <div className="flex w-full flex-col gap-[18px]">
                <div className="flex flex-col gap-[18px] rounded-2xl bg-content1 px-[22px] py-5">
                  <SummaryBlock
                    title="Empresa"
                    onEdit={() => !isJustAfterStepChange() && editFromSummary(0)}
                    isDisabled={isSubmitting}
                    rows={[
                      { label: "Nombre", value: collapseSpaces(values.legalName) },
                      { label: "RIF", value: formatTaxId(values) },
                      { label: "Personas en la empresa", value: employeeLabel ?? "Sin indicar" },
                    ]}
                  />
                  <hr className="border-surface-sand" />
                  <SummaryBlock
                    title="Contacto"
                    onEdit={() => !isJustAfterStepChange() && editFromSummary(1)}
                    isDisabled={isSubmitting}
                    rows={[
                      { label: "Nombre", value: collapseSpaces(values.contactName) },
                      { label: "Cargo", value: collapseSpaces(values.position) || "Sin indicar" },
                      { label: "Correo", value: values.contactEmail.trim() },
                      { label: "Teléfono", value: phoneInternational(values) },
                    ]}
                  />
                  <hr className="border-surface-sand" />
                  <SummaryBlock
                    title="Lo que necesitan"
                    onEdit={() => !isJustAfterStepChange() && editFromSummary(2)}
                    isDisabled={isSubmitting}
                    rows={[
                      { label: "Necesidad", value: collapseSpaces(values.generalNeed), isLong: true },
                      { label: "Qué quieren pedir", value: solutionsLabel },
                      {
                        label: "Frecuencia",
                        value: values.orderFrequency ? ORDER_FREQUENCY_LABELS[values.orderFrequency] : "Sin indicar",
                      },
                      {
                        label: "Personas por pedido",
                        value: values.peoplePerOrder ? PEOPLE_PER_ORDER_LABELS[values.peoplePerOrder] : "Sin indicar",
                      },
                      { label: "Comentarios", value: additionalComments || "Sin comentarios", isLong: Boolean(additionalComments) },
                    ]}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <AtCheckbox
                    name="acceptTerms"
                    isSelected={values.acceptTerms}
                    onValueChange={(checked) => {
                      // El consentimiento tiene que ser deliberado, no el 2.º clic de un doble clic.
                      if (isJustAfterStepChange()) return;
                      update("acceptTerms", checked, "terms");
                    }}
                    isInvalid={Boolean(errors.terms)}
                    aria-describedby={errors.terms ? termsErrorId : undefined}
                    isDisabled={isSubmitting}
                  >
                    Acepto los{" "}
                    <AtTextLink href={TERMS_URL} target="_blank">
                      términos de servicio
                    </AtTextLink>{" "}
                    y la{" "}
                    <AtTextLink href={PRIVACY_URL} target="_blank">
                      política de privacidad
                    </AtTextLink>
                    .
                  </AtCheckbox>
                  {errors.terms && (
                    <p
                      id={termsErrorId}
                      className="flex items-center gap-2 text-[13px] font-semibold text-accent before:size-[7px] before:shrink-0 before:rounded-full before:bg-accent before:content-['']"
                    >
                      {errors.terms}
                    </p>
                  )}
                </div>

                {formError && (
                  <div ref={formErrorRef}>
                    <MlFormAlert>{formError}</MlFormAlert>
                  </div>
                )}
              </div>
            )}
          </ScrollShadow>

          <div className="flex w-full shrink-0 gap-4">
            {step > 0 && (
              <AtButton
                type="button"
                size="lg"
                variant="bordered"
                className="h-[61px] shrink-0 border-1 border-primary px-[30px] text-primary"
                onPress={() => !isJustAfterStepChange() && goToStep(step - 1)}
                isDisabled={isSubmitting}
              >
                Atrás
              </AtButton>
            )}
            <AtButton type="submit" size="lg" className="min-w-0 flex-1" isLoading={isSubmitting}>
              {primaryLabel}
            </AtButton>
          </div>
        </MlForm>
      </div>

      {step === 0 && footer}
    </div>
  );
}
