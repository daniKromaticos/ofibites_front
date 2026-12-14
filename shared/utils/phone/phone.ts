import {
  type CountryCode,
  getCountryCallingCode,
  isSupportedCountry,
  parsePhoneNumberFromString,
} from "libphonenumber-js";

/**
 * Teléfono validado por país con `libphonenumber-js` (metadatos `min`, los de por defecto).
 * `value` puede ir con prefijo (`+584121234567`, lo que da `MlPhoneInput`) o sin él (`04121234567`);
 * en Venezuela acepta el 0 inicial y lo quita del E.164.
 */
export type PhoneResult = { ok: true; e164: string; international: string } | { ok: false };

export function parsePhone(value: string, country: string): PhoneResult {
  if (!isSupportedCountry(country)) return { ok: false };
  const phone = parsePhoneNumberFromString(value, country as CountryCode);
  // Mismo prefijo que el país elegido (rechaza un "+34…" con Venezuela). Se compara el prefijo y no
  // el país: con prefijos compartidos (+1, +7, +44) el selector puede quedarse en otro país del mismo prefijo.
  if (!phone || !phone.isValid() || phone.countryCallingCode !== getCountryCallingCode(country)) {
    return { ok: false };
  }
  return { ok: true, e164: phone.number, international: phone.formatInternational() };
}

/**
 * Teléfono internacional ya con prefijo (`+584121234567`, lo que da `MlPhoneInput`) en formularios que no
 * guardan el país elegido: valida con el prefijo que trae el número. Sin prefijo, usa `fallbackCountry`.
 */
export function parseInternationalPhone(value: string, fallbackCountry = "VE"): PhoneResult {
  const phone = parsePhoneNumberFromString(value, fallbackCountry as CountryCode);
  if (!phone || !phone.isValid()) return { ok: false };
  return { ok: true, e164: phone.number, international: phone.formatInternational() };
}

/** Mensaje común de los formularios cuando el teléfono no es válido. */
export const PHONE_ERROR_MESSAGE = "Revisa el teléfono: no parece un número válido.";
