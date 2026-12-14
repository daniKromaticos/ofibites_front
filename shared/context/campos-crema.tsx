"use client";

import { createContext, ReactNode, useContext } from "react";

const CamposCremaContext = createContext(false);

/**
 * Los campos de su interior usan la superficie crema (fondo `background` y borde `border-input`), como en login,
 * registro y onboarding. Fuera de este bloque los campos son blancos (`content1`, borde `surface-sand`).
 */
export function CamposCrema({ children }: { children: ReactNode }) {
  return (
    <CamposCremaContext.Provider value>{children}</CamposCremaContext.Provider>
  );
}

export function useCamposCrema(): boolean {
  return useContext(CamposCremaContext);
}
