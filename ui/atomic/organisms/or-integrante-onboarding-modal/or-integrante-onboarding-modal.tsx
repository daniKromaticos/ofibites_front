"use client";

import { ModalBody, ModalContent, ModalHeader, SelectItem } from "@heroui/react";
import { Plus } from "lucide-react";

import { CompanyRole } from "@/domain/types";
import { AtButton, AtInput, AtModal, AtSelect } from "@/ui/atomic/atoms";
import { MlFormAlert, MlPhoneInput } from "@/ui/atomic/molecules";

import { OrIntegranteOnboardingModalProps } from "./or-integrante-onboarding-modal.types";

// Figma `3394:2455`: campos en píldora sobre blanco, sin etiquetas visibles (el texto es el placeholder, semibold).
const CAMPO = {
  inputWrapper: "bg-content1",
  input: "text-base font-semibold placeholder:font-semibold",
};

/** Clave de la opción «Todas las sedes» (sin sede asignada). */
const TODAS_LAS_SEDES = "todas";

const SELECT = {
  trigger: "bg-content1",
  value: "!text-placeholder",
};

/**
 * "Invitar integrante" del onboarding (Figma `3394:2455`): nombre y apellido, correo, teléfono con código de país,
 * cargo, rol de acceso y departamento (todos los de la empresa). Quien lo usa valida y llama a la invitación.
 * En Administración se sigue usando `OrMemberForm`.
 */
export function OrIntegranteOnboardingModal({
  isOpen,
  values,
  errors = {},
  onChange,
  roleOptions,
  departmentOptions,
  isLoadingDepartments,
  branchOptions,
  isLoadingBranches,
  formError,
  isSubmitting = false,
  onSubmit,
  onClose,
}: OrIntegranteOnboardingModalProps) {
  const rolActual = roleOptions.find((option) => option.value === values.role);
  const departamentoActual = departmentOptions.find((option) => option.id === values.departmentId);
  const sedeActual = branchOptions.find((option) => option.id === values.branchId);

  return (
    <AtModal
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open && !isSubmitting) onClose();
      }}
      placement="center"
      scrollBehavior="outside"
      isDismissable={!isSubmitting}
      isKeyboardDismissDisabled={isSubmitting}
      hideCloseButton
      classNames={{
        wrapper: "px-4",
        base: "mx-0 my-8 max-w-[564px] rounded-card bg-content1 shadow-popover",
        backdrop: "bg-primary/25 backdrop-blur-[2px]",
      }}
    >
      <ModalContent>
        <ModalHeader className="px-6 pb-0 pt-8 sm:px-8">
          <h2 className="font-display text-[28px] font-bold leading-9 text-foreground">Invitar a una persona al equipo</h2>
        </ModalHeader>
        <ModalBody className="gap-[18px] px-6 pb-8 pt-8 sm:px-8">
          {formError && <MlFormAlert title="No pudimos enviar la invitación.">{formError}</MlFormAlert>}

          <AtInput
            name="name"
            aria-label="Nombre y apellido"
            placeholder="Nombre y apellido"
            aria-required="true"
            autoComplete="off"
            maxLength={150}
            value={values.name}
            onValueChange={(value) => onChange("name", value)}
            isInvalid={Boolean(errors.name)}
            errorMessage={errors.name}
            isReadOnly={isSubmitting}
            classNames={CAMPO}
          />
          <AtInput
            name="email"
            type="email"
            aria-label="Correo electrónico"
            placeholder="Correo electrónico"
            aria-required="true"
            autoComplete="off"
            value={values.email}
            onValueChange={(value) => onChange("email", value)}
            isInvalid={Boolean(errors.email)}
            errorMessage={errors.email}
            isReadOnly={isSubmitting}
            classNames={CAMPO}
          />
          <MlPhoneInput
            surface
            name="phone"
            defaultCountry={values.phoneCountry.code}
            label="Número de teléfono"
            placeholder="Número de teléfono"
            className="gap-3"
            value={values.phone}
            onChange={(phone, phoneCountry) => {
              onChange("phone", phone);
              onChange("phoneCountry", phoneCountry);
            }}
            isInvalid={Boolean(errors.phone)}
            errorMessage={errors.phone}
            isDisabled={isSubmitting}
          />
          <AtSelect
            name="departmentId"
            aria-label="Departamento"
            placeholder={departmentOptions.length === 0 ? "Departamento  ·  Sin departamentos" : "Departamento  ·  Ej: Recursos humanos"}
            selectedKeys={values.departmentId ? [values.departmentId] : []}
            onChange={(event) => onChange("departmentId", event.target.value)}
            renderValue={() => (departamentoActual ? `Departamento  ·  ${departamentoActual.name}` : "Departamento  ·  Ej: Recursos humanos")}
            isLoading={isLoadingDepartments}
            isDisabled={isSubmitting || departmentOptions.length === 0}
            classNames={SELECT}
          >
            {departmentOptions.map((option) => (
              <SelectItem key={option.id}>{option.name}</SelectItem>
            ))}
          </AtSelect>

          <AtInput
            name="position"
            aria-label="Cargo"
            placeholder="Cargo  ·  Ej: Office Manager"
            maxLength={150}
            value={values.position}
            onValueChange={(value) => onChange("position", value)}
            isInvalid={Boolean(errors.position)}
            errorMessage={errors.position}
            isReadOnly={isSubmitting}
            classNames={CAMPO}
          />
          <AtSelect
            name="role"
            aria-label="Rol de acceso"
            placeholder="Rol de acceso"
            aria-required="true"
            disallowEmptySelection
            selectedKeys={values.role ? [values.role] : []}
            onChange={(event) => onChange("role", event.target.value as CompanyRole)}
            renderValue={() => `Rol de acceso  ·  ${rolActual?.label ?? ""}`}
            isInvalid={Boolean(errors.role)}
            errorMessage={errors.role}
            isDisabled={isSubmitting}
            classNames={SELECT}
          >
            {roleOptions.map((option) => (
              <SelectItem key={option.value}>{option.label}</SelectItem>
            ))}
          </AtSelect>
          <AtSelect
            name="branchId"
            aria-label="Sede asignada"
            placeholder="Sede asignada  ·  Todas las sedes"
            disallowEmptySelection
            selectedKeys={[values.branchId || TODAS_LAS_SEDES]}
            onChange={(event) => onChange("branchId", event.target.value === TODAS_LAS_SEDES ? "" : event.target.value)}
            renderValue={() => `Sede asignada  ·  ${sedeActual?.name ?? "Todas las sedes"}`}
            isLoading={isLoadingBranches}
            isDisabled={isSubmitting}
            classNames={SELECT}
          >
            {[
              <SelectItem key={TODAS_LAS_SEDES}>Todas las sedes</SelectItem>,
              ...branchOptions.map((option) => <SelectItem key={option.id}>{option.name}</SelectItem>),
            ]}
          </AtSelect>
          <div className="flex flex-col items-center gap-4">
            <AtButton
              size="lg"
              fullWidth
              isLoading={isSubmitting}
              onPress={onSubmit}
              startContent={<Plus aria-hidden="true" className="size-5" />}
            >
              Enviar invitación
            </AtButton>
            <AtButton
              variant="light"
              className="px-4 text-base font-semibold text-primary aria-disabled:opacity-50"
              aria-disabled={isSubmitting || undefined}
              onPress={() => {
                if (!isSubmitting) onClose();
              }}
            >
              Cancelar
            </AtButton>
          </div>
        </ModalBody>
      </ModalContent>
    </AtModal>
  );
}
