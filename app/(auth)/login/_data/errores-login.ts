import { LoginAccountLockedError, LoginInvalidCredentialsError } from "@/domain/types";
import { getApiErrorMessage, isApiError } from "@/shared/utils";

/** Mensaje del login para la alerta: `title` es la frase destacada y `detail` lo que sigue. */
export interface ErrorLogin {
  title?: string;
  detail?: string;
  /** Solo las credenciales inválidas marcan los campos (con `aria-describedby` a la alerta). */
  marcaCampos: boolean;
}

const GENERICO = "¡Algo salió mal! Inténtalo de nuevo en un momento.";
const CREDENCIALES = "Ups, el correo o la contraseña no coinciden.";

/** El back responde 401 "Credenciales inválidas" cuando el correo o la contraseña no coinciden. */
function esCredencialesInvalidas(error: unknown): boolean {
  return isApiError(error) && error.statusCode === 401 && error.message === "Credenciales inválidas";
}

/** `remainingAttempts` del 401 (T-49), si el cuerpo lo trae como entero positivo. */
function intentosRestantes(body: unknown): number | null {
  if (typeof body !== "object" || body === null || !("remainingAttempts" in body)) return null;
  const n = (body as Partial<LoginInvalidCredentialsError>).remainingAttempts;
  return typeof n === "number" && Number.isInteger(n) && n > 0 ? n : null;
}

/** `lockedUntil` del 429 `ACCOUNT_LOCKED` (T-49) en ms, o `null` si no es ese caso. */
function bloqueadaHasta(error: unknown): number | null {
  if (!isApiError(error) || error.statusCode !== 429) return null;
  const { body } = error;
  if (typeof body !== "object" || body === null) return null;
  const { code, lockedUntil } = body as Partial<LoginAccountLockedError>;
  if (code !== "ACCOUNT_LOCKED") return null;
  const ms = typeof lockedUntil === "string" ? Date.parse(lockedUntil) : NaN;
  // Sin fecha válida sigue siendo un bloqueo: se muestran los 15 minutos completos.
  return Number.isNaN(ms) ? Number.POSITIVE_INFINITY : ms;
}

/** Minutos que faltan, redondeados hacia arriba, entre 1 y 15. */
function minutosRestantes(hasta: number, ahora: number): number {
  if (!Number.isFinite(hasta)) return 15;
  return Math.min(15, Math.max(1, Math.ceil((hasta - ahora) / 60_000)));
}

/**
 * Traduce el error de `POST /auth/login` a la alerta del formulario.
 * - 401 credenciales: frase fija + intentos restantes si el back los manda (T-49); marca los campos.
 * - 429 `ACCOUNT_LOCKED`: minutos restantes desde `lockedUntil` respecto a `ahora` (momento del envío).
 * - Resto de 401 ("cuenta no activada", "desactivada", "sin empresa"...): el mensaje del back tal cual.
 * - Red, 408, 5xx y 429 genérico del throttler: mensaje genérico de `getApiErrorMessage`.
 */
export function getErrorLogin(error: unknown, ahora: number): ErrorLogin {
  if (esCredencialesInvalidas(error)) {
    const n = intentosRestantes(isApiError(error) ? error.body : undefined);
    const detail =
      n === null
        ? undefined
        : `${n === 1 ? "Te queda 1 intento" : `Te quedan ${n} intentos`} antes de que bloqueemos la cuenta por 15 minutos.`;
    return { title: CREDENCIALES, detail, marcaCampos: true };
  }

  const hasta = bloqueadaHasta(error);
  if (hasta !== null) {
    const min = minutosRestantes(hasta, ahora);
    return {
      detail: `Bloqueamos tu cuenta por seguridad tras varios intentos fallidos. Vuelve a intentarlo en ${min} ${min === 1 ? "minuto" : "minutos"}.`,
      marcaCampos: false,
    };
  }

  // El 429 del throttler trae "ThrottlerException: Too Many Requests" en inglés: genérico.
  if (isApiError(error) && error.statusCode === 429) return { detail: GENERICO, marcaCampos: false };

  return { detail: getApiErrorMessage(error, GENERICO), marcaCampos: false };
}
