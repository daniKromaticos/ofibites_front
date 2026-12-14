import { CompanyAddressType } from "@/domain/types";
import { MlPhoneInputCountry } from "@/ui/atomic/molecules";

export interface OrSedeOnboardingModalValues {
  line1: string;
  /** «Nombre de edificio / Apartamento / Quinta» (opcional, `line2` de la API). */
  line2: string;
  reference: string;
  /** Lo que devuelve `MlPhoneInput`: `+584121234567`, o `""`. Sin validar. */
  phone: string;
  phoneCountry: MlPhoneInputCountry;
  label: string;
  type: CompanyAddressType | null;
}

export type OrSedeOnboardingModalTextField = "line1" | "line2" | "reference" | "phone" | "label";

export type OrSedeOnboardingModalErrors = Partial<Record<OrSedeOnboardingModalTextField, string>>;

export interface OrSedeOnboardingModalProps {
  isOpen: boolean;
  mode: "create" | "edit";
  values: OrSedeOnboardingModalValues;
  errors?: OrSedeOnboardingModalErrors;
  onChange: <F extends keyof OrSedeOnboardingModalValues>(
    field: F,
    value: OrSedeOnboardingModalValues[F],
  ) => void;
  typeOptions: { value: CompanyAddressType; label: string }[];
  /** Error del servidor, en una alerta sobre los campos. */
  formError?: string | null;
  isSubmitting?: boolean;
  /** La validación vive en quien usa el modal. */
  onSubmit: () => void;
  onClose: () => void;
}
