import { type CountryCode, isSupportedCountry, parsePhoneNumberFromString } from "libphonenumber-js";

/**
 * Teléfono validado por país con `libphonenumber-js` (metadatos `min`, los de por defecto).
 * `national` es el número sin el código de país; en Venezuela acepta el 0 inicial (0412…).
 */
export type PhoneResult = { ok: true; e164: string; international: string } | { ok: false };

export function parsePhone(national: string, country: string): PhoneResult {
  if (!isSupportedCountry(country)) return { ok: false };
  const phone = parsePhoneNumberFromString(national, country as CountryCode);
  // `country` comprueba que no se haya colado otro país (p. ej. un "+34…" con Venezuela elegida).
  if (!phone || !phone.isValid() || phone.country !== country) return { ok: false };
  return { ok: true, e164: phone.number, international: phone.formatInternational() };
}
