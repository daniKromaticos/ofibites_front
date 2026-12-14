import { CompanyRole } from "@/domain/types";
import { MlPhoneInputCountry } from "@/ui/atomic/molecules";

export interface OrIntegranteOnboardingModalValues {
  /** «Nombre y apellido» en un solo campo (el back recibe `name`). */
  name: string;
  email: string;
  /** Lo que devuelve `MlPhoneInput`: `+584121234567`, o `""`. Sin validar. */
  phone: string;
  phoneCountry: MlPhoneInputCountry;
  position: string;
  role: CompanyRole | "";
  /** `""` = sin departamento. */
  departmentId: string;
  /** `""` = todas las sedes (sin sede asignada). */
  branchId: string;
}

export type OrIntegranteOnboardingModalField = keyof OrIntegranteOnboardingModalValues;

export type OrIntegranteOnboardingModalErrors = Partial<
  Record<"name" | "email" | "phone" | "position" | "role", string>
>;

export interface OrIntegranteOnboardingModalProps {
  isOpen: boolean;
  values: OrIntegranteOnboardingModalValues;
  errors?: OrIntegranteOnboardingModalErrors;
  onChange: <F extends OrIntegranteOnboardingModalField>(
    field: F,
    value: OrIntegranteOnboardingModalValues[F],
  ) => void;
  roleOptions: { value: CompanyRole; label: string }[];
  /** Todos los departamentos de la empresa. */
  departmentOptions: { id: string; name: string }[];
  isLoadingDepartments?: boolean;
  /** Sedes de la empresa para «Sede asignada»; sin elegir ninguna, el integrante ve todas. */
  branchOptions: { id: string; name: string }[];
  isLoadingBranches?: boolean;
  /** Error del servidor, en una alerta sobre los campos. */
  formError?: string | null;
  isSubmitting?: boolean;
  /** La validación vive en quien usa el modal. */
  onSubmit: () => void;
  onClose: () => void;
}
