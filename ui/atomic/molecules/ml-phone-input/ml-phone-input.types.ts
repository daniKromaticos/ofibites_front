import { ReactNode } from "react";

/** País elegido en el selector. */
export interface MlPhoneInputCountry {
  /** ISO 3166-1 alfa-2 en mayúsculas (`VE`), el que entiende `libphonenumber-js`. */
  code: string;
  /** Nombre en español (`Venezuela`). */
  name: string;
  /** Prefijo sin `+` (`58`). */
  dialCode: string;
}

export interface MlPhoneInputProps {
  /**
   * Prefijo + dígitos del número, sin el prefijo nacional (`+584121234567` aunque se escriba "0412…"),
   * aún sin validar: valídalo con `parsePhone` de `@/shared/utils`, que da el E.164. `""` si no hay número.
   */
  value: string;
  /** Cada cambio del número o del país. Al cambiar de país el número se vacía (`""`). */
  onChange: (value: string, country: MlPhoneInputCountry) => void;
  /** País inicial (ISO alfa-2). Por defecto, `VE`. */
  defaultCountry?: string;
  /** Países fijos arriba de la lista, separados del resto. Por defecto, `["VE"]`. */
  preferredCountries?: string[];
  /** Nombre accesible del número (no hay label visible). */
  label: string;
  /** Etiqueta visible encima del campo (estilo `labelPlacement="outside-top"`). Sin ella, `label` es solo accesible. */
  fieldLabel?: string;
  /** Alto y tipografía de los formularios densos (h-11, texto sm), en vez de los 48 px de las pantallas de acceso. */
  compact?: boolean;
  /** Nombre accesible del selector; se le añade el país elegido. Por defecto, "Código de país". */
  countryLabel?: string;
  /** `name` del input del número (para llevarle el foco con `querySelector`). */
  name?: string;
  placeholder?: string;
  isInvalid?: boolean;
  errorMessage?: ReactNode;
  /** Ids de textos de ayuda; el del error lo añade HeroUI. */
  "aria-describedby"?: string;
  isRequired?: boolean;
  isDisabled?: boolean;
  /** Fondo blanco (`content1`) en vez del crema, para usarlo sobre una card o modal blancos. */
  surface?: boolean;
  className?: string;
}
