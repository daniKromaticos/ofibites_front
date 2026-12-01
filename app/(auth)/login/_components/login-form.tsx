"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { useLogin } from "@/domain/hooks/auth";
import { getPostLoginPath } from "@/domain/models/auth.model";
import { useAuthHydrated, useAuthStore } from "@/domain/stores";
import {
  AtButton,
  AtInput,
  AtPasswordToggle,
  AtTextLink,
  MlAuthHeader,
  MlForm,
  MlFormAlert,
} from "@/ui/atomic";

import { getErrorLogin } from "../_data/errores-login";

import { LoginVariant } from "./login-variant";

const ERROR_ID = "login-error";
const PASSWORD_HINT = "Revisa las mayúsculas y minúsculas.";
const SIN_EMPRESA_MESSAGE =
  "Ya no tienes acceso a ninguna empresa activa. Contacta al administrador de tu empresa.";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface FieldErrors {
  email?: string;
  password?: string;
}

function validate(email: string, password: string): FieldErrors {
  const errors: FieldErrors = {};
  if (!email) errors.email = "Escribe tu correo.";
  else if (!EMAIL_PATTERN.test(email))
    errors.email = "Revisa tu correo: Parece que falta algo.";
  if (!password) errors.password = "Escribe tu contraseña.";
  return errors;
}

interface LoginFormProps {
  /**
   * `v1`: login del Figma 3236:11719. `v2`: igual, con el título animado.
   */
  variant?: LoginVariant;
}

/** Formulario de login compartido por las dos variantes: mismo comportamiento, copy y errores. */
export function LoginForm({ variant = "v1" }: LoginFormProps) {
  const router = useRouter();
  const isV2 = variant === "v2";
  const { mutate: login, isPending, error, reset, submittedAt } = useLogin();
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  // Con una sesión de cliente ya abierta (p. ej. al volver a /login), directo al dashboard.
  const hasHydrated = useAuthHydrated();
  const hasClientSession = useAuthStore(
    (state) => state.isAuthenticated && state.user?.role === "CLIENT",
  );
  const shouldRedirect = hasHydrated && hasClientSession;
  // T-34: si la empresa activa tiene el onboarding pendiente y la persona es su admin, al onboarding.
  const redirectPath = useAuthStore((state) => getPostLoginPath("CLIENT", state.memberships, state.activeCompanyId));
  // La guarda cerró la sesión porque el cliente ya no tiene empresa operativa (motivo en memoria, no en la URL).
  const signOutReason = useAuthStore((state) => state.signOutReason);
  const clearSignOutReason = useAuthStore((state) => state.clearSignOutReason);

  useEffect(() => {
    if (shouldRedirect) router.replace(redirectPath);
  }, [shouldRedirect, redirectPath, router]);

  // Solo un error de credenciales marca los campos; bloqueo, red, 5xx o "cuenta no activada" van solo en la alerta.
  // Los minutos del bloqueo se cuentan desde el envío (`submittedAt`), no en cada render.
  const loginError = error ? getErrorLogin(error, submittedAt) : null;
  const credentialsInvalid = loginError?.marcaCampos ?? false;

  const clearErrors = (field: keyof FieldErrors) => {
    if (error) reset();
    if (fieldErrors[field])
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const email = (formData.get("email") ?? "").toString().trim();
    const password = (formData.get("password") ?? "").toString();

    if (signOutReason) clearSignOutReason();
    const errors = validate(email, password);
    setFieldErrors(errors);
    const firstInvalid = errors.email
      ? "email"
      : errors.password
        ? "password"
        : null;
    if (firstInvalid) {
      event.currentTarget
        .querySelector<HTMLInputElement>(`[name="${firstInvalid}"]`)
        ?.focus();
      return;
    }
    // CLIENT → /dashboard (o /onboarding si su empresa aún no está configurada, T-34); el resto → /.
    login(
      { email, password },
      { onSuccess: (me) => router.replace(getPostLoginPath(me.user.role, me.memberships)) },
    );
  };

  return (
    <div className="flex flex-col gap-5 w-full">
      <MlAuthHeader
        title="Iniciar sesión"
        subtitle="Aquí empieza la pausa que estabas esperando"
        animateTitle={isV2}
      />

      {/*
        Validación propia con validationBehavior="aria": en "native", isInvalid hace setCustomValidity
        y el navegador bloquea el siguiente submit sin avisar (no se podía reintentar el login).
      */}
      <MlForm
        className="gap-[33px]"
        validationBehavior="aria"
        onSubmit={handleSubmit}
      >
        <div className="flex flex-col gap-[19px] w-full">
          {/*
            Figma 3388:2250 con el contador de intentos y el bloqueo de T-49. La alerta se monta de nuevo en cada
            envío (la mutación limpia el error al empezar), así que `role="alert"` anuncia cada intento.
          */}
          {!loginError && signOutReason === "sin-empresa" && (
            <MlFormAlert title="Cerramos tu sesión.">
              {SIN_EMPRESA_MESSAGE}
            </MlFormAlert>
          )}
          {loginError && (
            <MlFormAlert id={ERROR_ID} title={loginError.title}>
              {loginError.detail}
            </MlFormAlert>
          )}

          <AtInput
            aria-label="Correo electrónico"
            name="email"
            type="email"
            placeholder="Correo Electrónico"
            autoComplete="email"
            aria-required="true"
            isInvalid={Boolean(fieldErrors.email) || credentialsInvalid}
            errorMessage={fieldErrors.email}
            aria-describedby={credentialsInvalid ? ERROR_ID : undefined}
            onValueChange={() => clearErrors("email")}
          />

          <AtInput
            aria-label="Contraseña"
            name="password"
            type={isPasswordVisible ? "text" : "password"}
            placeholder="Contraseña"
            autoComplete="current-password"
            aria-required="true"
            isInvalid={Boolean(fieldErrors.password) || credentialsInvalid}
            errorMessage={
              fieldErrors.password ??
              (credentialsInvalid ? PASSWORD_HINT : undefined)
            }
            aria-describedby={credentialsInvalid ? ERROR_ID : undefined}
            onValueChange={() => clearErrors("password")}
            classNames={{ inputWrapper: "pr-2" }}
            endContent={
              <AtPasswordToggle
                aria-label="Mostrar contraseña"
                isVisible={isPasswordVisible}
                onPress={() => setIsPasswordVisible((visible) => !visible)}
              />
            }
          />
        </div>

        {/* También mientras se redirige (tras el login o con una sesión de cliente ya abierta). */}
        <AtButton
          type="submit"
          size="lg"
          fullWidth
          isLoading={isPending || shouldRedirect}
        >
          Iniciar sesión
        </AtButton>
      </MlForm>

      {/* Texto de T-39 (Figma 3236:11719 decía "Olvidé la contraseña"). La solicitud de acceso no está en el login. */}
      <p className="mt-3 font-semibold text-placeholder text-base text-center">
        <AtTextLink href="/forgot-password">¿Olvidaste tu contraseña?</AtTextLink>
      </p>
    </div>
  );
}
