import { getApiErrorMessage, isApiError } from "@/shared/utils";

/** Mensajes del back que el front reemplaza por el texto de producto. */
const MENSAJES_BACK: Record<string, string> = {
  "Esta persona ya forma parte del equipo.": "Ya existe un usuario con este correo.",
  "Ya existe una cuenta de Ofibites con este correo.": "Este correo ya está registrado en otra cuenta. Usa uno distinto.",
  "No puedes desactivar tu propia cuenta.": "No puedes desactivar tu propio usuario.",
};

/**
 * Mensaje de un error de `company-members` (invitar/editar/reenviar/restablecer). Un 404 con el texto de
 * Nest para una ruta inexistente ("Cannot POST ...") significa que el back todavía no sirve el endpoint
 * (p. ej. `reset-password`, T-29a en paralelo): se traduce a un mensaje propio en vez de mostrar inglés.
 */
export function mensajeErrorMiembro(error: unknown, fallback: string): string {
  if (isApiError(error) && error.statusCode === 404 && typeof error.message === "string" && error.message.startsWith("Cannot ")) {
    return "Esta función todavía no está disponible. Inténtalo de nuevo más tarde.";
  }
  const mensaje = getApiErrorMessage(error, fallback);
  return MENSAJES_BACK[mensaje] ?? mensaje;
}
