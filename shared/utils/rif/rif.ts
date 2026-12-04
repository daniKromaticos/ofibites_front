/**
 * RIF venezolano (SENIAT): letra + 8 dígitos + dígito verificador (módulo 11), p. ej. `J-30123456-1`.
 * El back valida lo mismo en `POST /company-requests` (contrato "validación de RIF y teléfono (T-50)" en
 * gestion/CONTRATOS-API.md): si cambia allí, cambia aquí. El back es la autoridad.
 */

/** Valor de cada letra en el cálculo del verificador. La C (comuna) no tiene valor confirmado: solo formato. */
const RIF_LETTER_VALUES: Readonly<Record<string, number>> = { V: 1, E: 2, J: 3, P: 4, G: 5 };
/** Pesos de los 8 dígitos del número; la letra pesa 4. */
const RIF_WEIGHTS = [3, 2, 7, 6, 5, 4, 3, 2] as const;
const RIF_LETTER_WEIGHT = 4;
export const RIF_NUMBER_DIGITS = 8;
/** Letras de cédula: si el número tiene menos de 8 dígitos, se rellena con ceros a la izquierda. */
const RIF_PADDED_LETTERS = new Set(["V", "E"]);
/** Cédula más corta que se acepta para V/E (más el verificador); igual que el back, de 1 a 8 dígitos. */
const RIF_MIN_CEDULA_DIGITS = 1;
/** Solo dígitos y los separadores que la gente suele escribir: espacios, puntos y guiones. */
const RIF_ALLOWED = /^[\d\s.-]+$/;

export type RifError = "empty" | "invalidChars" | "tooShort" | "tooLong" | "checkDigit" | "unknownPrefix";

export type RifResult = { ok: true; value: string } | { ok: false; error: RifError };

/**
 * Verificador de un RIF de 8 dígitos, o `null` si la letra no tiene valor (C) o el número no
 * tiene 8 dígitos.
 */
export function rifCheckDigit(letter: string, number: string): number | null {
  const letterValue = RIF_LETTER_VALUES[letter.toUpperCase()];
  if (letterValue === undefined || !/^\d{8}$/.test(number)) return null;
  const sum = RIF_WEIGHTS.reduce(
    (acc, weight, index) => acc + Number(number[index]) * weight,
    letterValue * RIF_LETTER_WEIGHT,
  );
  const digit = 11 - (sum % 11);
  return digit >= 10 ? 0 : digit;
}

/**
 * Valida y normaliza el número de RIF que escribe el usuario (sin la letra, que va en su selector).
 * Acepta guiones, puntos y espacios. En V/E la cédula corta se rellena con ceros. Devuelve el RIF
 * normalizado (`J-30123456-1`) o el motivo del error.
 */
export function parseRif(letter: string, raw: string): RifResult {
  const prefix = letter.trim().toUpperCase();
  const value = raw.trim();
  if (!value) return { ok: false, error: "empty" };
  if (!RIF_ALLOWED.test(value)) return { ok: false, error: "invalidChars" };
  if (!/^[VEJPGC]$/.test(prefix)) return { ok: false, error: "unknownPrefix" };

  const digits = value.replace(/\D/g, "");
  const total = RIF_NUMBER_DIGITS + 1;
  const min = RIF_PADDED_LETTERS.has(prefix) ? RIF_MIN_CEDULA_DIGITS + 1 : total;
  if (digits.length < min) return { ok: false, error: "tooShort" };
  if (digits.length > total) return { ok: false, error: "tooLong" };

  const number = digits.slice(0, -1).padStart(RIF_NUMBER_DIGITS, "0");
  const check = Number(digits.slice(-1));
  const expected = rifCheckDigit(prefix, number);
  if (expected !== null && expected !== check) return { ok: false, error: "checkDigit" };
  return { ok: true, value: `${prefix}-${number}-${check}` };
}

/** Mensajes del asistente de solicitud para cada error de `parseRif`. */
export const RIF_ERROR_MESSAGES: Readonly<Record<RifError, string>> = {
  empty: "Escribe el RIF de la empresa.",
  invalidChars: "Usa solo números y guiones, por ejemplo 30123456-1.",
  tooShort: "Faltan dígitos: el RIF lleva 8 números y el dígito verificador, por ejemplo 30123456-1.",
  tooLong: "Sobran dígitos: el RIF lleva 8 números y el dígito verificador, por ejemplo 30123456-1.",
  checkDigit: "El dígito verificador no coincide. Revisa el número y el último dígito.",
  unknownPrefix: "Elige el tipo de RIF (J, G, V, E, P o C).",
};
