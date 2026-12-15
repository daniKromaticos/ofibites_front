"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";

import { useCreateCompanyRequest } from "@/domain/hooks/company-requests";
import { CompanyRequestResponse, CreateCompanyRequest } from "@/domain/types";
import { getApiErrorMessage, getApiErrorMessages, isApiError, RIF_ERROR_MESSAGES } from "@/shared/utils";
import {
  AtButton,
  AtTextLink,
  CompanyRequestField,
  MlAuthHeader,
  OrCompanyRequestWizard,
  OrCompanyRequestWizardSubmitError,
  TmAuthLayout,
} from "@/ui/atomic";

const LINK_CLASSES =
  "rounded-sm underline underline-offset-4 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/** 409 por RIF ya registrado: el texto nuevo (T-39) y el anterior, por si el back aún no se ha desplegado. */
const RIF_CONFLICT_PREFIXES = ["Ya existe una cuenta con este RIF", "Ya existe una empresa registrada con el RIF"];

const RIF_EXISTING_ACCOUNT_MESSAGE =
  "Ya existe una cuenta con este RIF. Inicia sesión o escríbenos si necesitas ayuda.";
const SUBMIT_ERROR_MESSAGE = "No pudimos enviar la solicitud. Tus respuestas siguen aquí: inténtalo de nuevo.";

/**
 * Mensajes del front para los 400 de class-validator, que empiezan por el nombre de la propiedad
 * ("contactEmail must be an email", "taxId tiene un dígito verificador inválido"). No se muestran tal
 * cual: algunos siguen en inglés y otros, sin el nombre del campo, quedan como frase a medias.
 * El orden es el de los pasos.
 */
const FIELD_400_MESSAGES: Record<CompanyRequestField, string> = {
  legalName: "Revisa el nombre de la empresa: es obligatorio y admite hasta 200 caracteres.",
  taxId: "Revisa el RIF: lleva la letra, 8 números y el dígito verificador, por ejemplo J-30123456-1.",
  employeeCount: "Elige uno de los rangos de empleados.",
  contactName: "Revisa el nombre: es obligatorio y admite hasta 150 caracteres.",
  contactEmail: "Escribe un correo válido, por ejemplo nombre@empresa.com.",
  contactPhone: "Revisa el teléfono: debe ser un número válido del país que elegiste.",
  position: "Revisa el cargo: admite hasta 100 caracteres.",
  generalNeed: "Revisa la necesidad general: es obligatoria y admite hasta 500 caracteres.",
  interestedSolutions: "Elige al menos una de las soluciones de la lista.",
  orderFrequency: "Elige una de las frecuencias de pedido.",
  peoplePerOrder: "Elige uno de los rangos de personas por pedido.",
  additionalComments: "Revisa los comentarios: admiten hasta 1000 caracteres.",
};

/**
 * ¿El mensaje de class-validator es de esta propiedad? Casi todos empiezan por el nombre
 * ("generalNeed should not be empty"), pero los de arrays no: "each value in interestedSolutions
 * must be one of…" o "All interestedSolutions's elements must be unique".
 */
function mentionsField(text: string, field: CompanyRequestField): boolean {
  return new RegExp(`(^|\\s)${field}('s)?(\\s|$)`).test(text);
}

/**
 * Traduce el error de `POST /company-requests` al formato del asistente (contrato en
 * gestion/CONTRATOS-API.md):
 * - 409 por RIF: tal cual, en el campo RIF del paso 1.
 * - 400 de class-validator: en español, en el primer campo afectado (el asistente vuelve a su paso).
 * - Resto (409 de solicitud aprobada, red, 5xx): alerta en el paso 4 (resumen), con `getApiErrorMessage`.
 */
function toWizardError(error: unknown): OrCompanyRequestWizardSubmitError {
  const message = getApiErrorMessage(error, SUBMIT_ERROR_MESSAGE);
  if (!isApiError(error)) return { message };

  if (error.statusCode === 409 && RIF_CONFLICT_PREFIXES.some((prefix) => message.startsWith(prefix))) {
    return { message: RIF_EXISTING_ACCOUNT_MESSAGE, field: "taxId" };
  }
  if (error.statusCode === 400) {
    const raw = getApiErrorMessages(error);
    const fields = Object.keys(FIELD_400_MESSAGES) as CompanyRequestField[];
    const field = fields.find((name) => raw.some((text) => mentionsField(text, name)));
    // T-50: el back distingue el verificador del formato ("taxId tiene un dígito verificador inválido").
    if (field === "taxId" && raw.some((text) => mentionsField(text, field) && /verificador/i.test(text))) {
      return { message: RIF_ERROR_MESSAGES.checkDigit, field };
    }
    if (field) return { message: FIELD_400_MESSAGES[field], field };
    return { message: "Algún dato no es válido. Revisa la solicitud e inténtalo de nuevo." };
  }
  return { message };
}

function RequestSent({ request }: { request: CompanyRequestResponse }) {
  const titleRef = useRef<HTMLHeadingElement>(null);

  // El asistente desaparece al enviar: el foco pasa al título del mensaje de éxito.
  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  const nextSteps = [
    "Revisamos el RIF y los datos de la empresa. Tardamos menos de 24 horas hábiles.",
    `Te escribimos a ${request.contactEmail} con la respuesta.`,
    "Si la solicitud se aprueba, creas tu contraseña, invitas al equipo y haces el primer pedido.",
  ];

  return (
    <div className="-mx-2 flex min-h-0 flex-col items-center overflow-y-auto overscroll-contain px-2 py-1.5">
      <div className="mx-auto flex w-full max-w-[578px] flex-col items-center">
        <MlAuthHeader
          title="¡Solicitud enviada!"
          titleRef={titleRef}
          className="gap-2.5"
          icon={
            <Image
              src="/images/auth/tarta-chocolate.webp"
              alt=""
              aria-hidden="true"
              width={66}
              height={66}
              className="mb-2.5"
            />
          }
          subtitle={
            <>
              Gracias por tu interés en Ofibites. El número de la solicitud de{" "}
              <span className="font-bold text-accent">{request.legalName}</span> es{" "}
              <span className="font-bold tabular-nums">{request.folio}</span>.
            </>
          }
        />

        <section aria-labelledby="que-sigue" className="mt-7 flex w-full flex-col gap-[22px]">
          <h2 id="que-sigue" className="text-center text-base font-semibold leading-[22px] text-foreground">
            ¿Qué sigue?
          </h2>
          <ol className="flex flex-col gap-[7px]">
            {nextSteps.map((text, index) => (
              <li key={text} className="flex items-start gap-3 rounded-2xl bg-content1 px-[22px] py-5">
                <span
                  aria-hidden="true"
                  className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-primary"
                >
                  {index + 1}
                </span>
                <p className="min-w-0 text-pretty break-words pt-0.5 text-[13px] font-semibold leading-[19px] text-foreground">
                  {text}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <p className="mt-[42px] text-balance text-center text-[13px] font-semibold text-placeholder">
          ¿Algo no quedó claro? Escríbenos a{" "}
          <a href="mailto:hola@ofibites.com" className={LINK_CLASSES}>
            hola@ofibites.com
          </a>{" "}
          y te ayudamos.
        </p>

        <AtButton as={Link} href="/login" size="lg" className="mt-6 w-full">
          Volver al inicio
        </AtButton>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  const { mutateAsync, isPending, data } = useCreateCompanyRequest();

  const handleSubmit = async (payload: CreateCompanyRequest) => {
    try {
      await mutateAsync(payload);
    } catch (error) {
      throw toWizardError(error);
    }
  };

  return (
    <TmAuthLayout
      variant="centered"
      backgroundSrc="/images/auth/solicitud-ingreso-bg.png"
      showLogo={!data}
      fitViewport
    >
      {data ? (
        <RequestSent request={data} />
      ) : (
        <OrCompanyRequestWizard
          onSubmit={handleSubmit}
          isSubmitting={isPending}
          footer={
            <p className="text-center text-[13px] font-semibold text-foreground">
              ¿Ya tienes cuenta? <AtTextLink href="/login">Inicia sesión</AtTextLink>
            </p>
          }
        />
      )}
    </TmAuthLayout>
  );
}
