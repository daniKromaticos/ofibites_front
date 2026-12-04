import {
  ORDER_FREQUENCIES,
  ORDER_FREQUENCY_LABELS,
  PEOPLE_PER_ORDER_LABELS,
  PEOPLE_PER_ORDER_RANGES,
  REGISTRATION_SOLUTION_LABELS,
  REGISTRATION_SOLUTIONS,
} from "@/domain/types";

/** Prefijos del RIF venezolano (Figma 3244:12471: selector "J"). */
export const RIF_PREFIXES = [
  { key: "J", label: "J — Persona jurídica" },
  { key: "G", label: "G — Gobierno" },
  { key: "V", label: "V — Venezolano" },
  { key: "E", label: "E — Extranjero" },
  { key: "P", label: "P — Pasaporte" },
  { key: "C", label: "C — Comuna" },
] as const;

/**
 * Rangos de empleados del Figma. Decisión del usuario (T-03): se envía el límite inferior
 * como `employeeCount`; en el resumen se muestra el rango.
 */
export const EMPLOYEE_RANGES = [
  { value: "1", label: "1 a 10" },
  { value: "11", label: "11 a 50" },
  { value: "51", label: "51 a 200" },
  { value: "201", label: "201 a 500" },
  { value: "501", label: "Más de 500" },
] as const;

/** Paso 3 (T-12): opciones de los chips con los textos en español de `domain/types`. */
export const SOLUTION_OPTIONS = REGISTRATION_SOLUTIONS.map((value) => ({
  value,
  label: REGISTRATION_SOLUTION_LABELS[value],
}));

export const ORDER_FREQUENCY_OPTIONS = ORDER_FREQUENCIES.map((value) => ({
  value,
  label: ORDER_FREQUENCY_LABELS[value],
}));

export const PEOPLE_PER_ORDER_OPTIONS = PEOPLE_PER_ORDER_RANGES.map((value) => ({
  value,
  label: PEOPLE_PER_ORDER_LABELS[value],
}));
