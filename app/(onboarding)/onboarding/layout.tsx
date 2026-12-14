"use client";

import { ReactNode } from "react";

import { useLogout, useRequireSession } from "@/domain/hooks/auth";
import { CLIENT_ROLES } from "@/domain/models/auth.model";
import { TmAuthLayout } from "@/ui/atomic";

/**
 * Onboarding de la empresa (T-34): grupo propio, sin el `TmAppLayout` del cliente. Guarda de sesión `CLIENT`
 * (sin sesión → `/login`); a quién le toca el onboarding lo decide la página (solo `COMPANY_ADMIN` pendiente).
 * Abajo, «Cerrar sesión» discreto: el onboarding es obligatorio y sin él no habría salida (cuenta equivocada, o el
 * admin de una empresa que también es comprador de otra).
 */
export default function OnboardingLayout({ children }: { children: ReactNode }) {
  const status = useRequireSession({ roles: CLIENT_ROLES });
  const { mutate: logout, isPending: isLoggingOut } = useLogout();

  if (status !== "allowed") {
    return (
      <div className="h-dvh bg-background" aria-busy="true">
        <span className="sr-only">Comprobando tu sesión…</span>
      </div>
    );
  }

  return (
    // `fitViewport` (como /register): en escritorio la página no hace scroll; cada paso deja fijos el stepper, el
    // título y sus botones, y solo su zona de contenido hace scroll interno.
    <TmAuthLayout
      variant="centered"
      backgroundSrc="/images/auth/onboarding-bg.png"
      contentClassName="justify-start pt-12 fit-viewport:pt-14 lg:pt-[72px] lg:fit-viewport:pt-16"
      fitViewport
    >
      {children}
      {/* Pegado al botón del paso: anula parte del gap del panel (48 / 28 con `fitViewport`) y deja 16 px. */}
      <p className="-mt-8 fit-viewport:-mt-3 shrink-0 text-center text-[13px] font-semibold text-placeholder">
        <button
          type="button"
          onClick={() => {
            if (!isLoggingOut) logout();
          }}
          aria-disabled={isLoggingOut || undefined}
          className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus aria-disabled:opacity-60"
        >
          {isLoggingOut ? "Cerrando sesión…" : "Cerrar sesión"}
        </button>
      </p>
    </TmAuthLayout>
  );
}
