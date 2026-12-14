"use client";

import { ModalBody, ModalContent, ModalHeader } from "@heroui/react";
import { Plus } from "lucide-react";

import { CompanyAddressType } from "@/domain/types";
import { AtButton, AtInput, AtModal, AtTextarea } from "@/ui/atomic/atoms";
import { MlChoiceChips, MlFormAlert, MlPhoneInput } from "@/ui/atomic/molecules";

import { OrSedeOnboardingModalProps, OrSedeOnboardingModalTextField } from "./or-sede-onboarding-modal.types";

/** Límites de `CreateCompanyAddressDto`. */
const MAXIMOS: Record<Exclude<OrSedeOnboardingModalTextField, "phone">, number> = {
  line1: 255,
  line2: 255,
  reference: 500,
  label: 150,
};

// Figma `3392:2924`: campos en píldora sobre blanco, sin etiquetas visibles (el texto es el placeholder, semibold).
const CAMPO = {
  inputWrapper: "bg-content1",
  input: "text-base font-semibold placeholder:font-semibold",
};

/**
 * "Agregar sede" del onboarding (Figma `3392:2924`): dirección, edificio/apartamento, referencias, teléfono con
 * código de país, nombre de la sede y tipo. Ciudad y «quién recibe» no están en el Figma: los completa quien usa el
 * modal al guardar. En Mi perfil se sigue usando `OrAddressFormModal`.
 */
export function OrSedeOnboardingModal({
  isOpen,
  mode,
  values,
  errors = {},
  onChange,
  typeOptions,
  formError,
  isSubmitting = false,
  onSubmit,
  onClose,
}: OrSedeOnboardingModalProps) {
  const campo = (field: Exclude<OrSedeOnboardingModalTextField, "phone">) => ({
    name: field,
    value: values[field],
    onValueChange: (value: string) => onChange(field, value),
    isInvalid: Boolean(errors[field]),
    errorMessage: errors[field],
    isReadOnly: isSubmitting,
    maxLength: MAXIMOS[field],
  });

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
          <h2 className="font-display text-[28px] font-bold leading-9 text-foreground">
            {mode === "edit" ? "Editar sede" : "Agregar sede"}
          </h2>
        </ModalHeader>
        <ModalBody className="gap-[18px] px-6 pb-8 pt-8 sm:px-8">
          {formError && <MlFormAlert title="No pudimos guardar la sede.">{formError}</MlFormAlert>}

          <AtInput
            {...campo("line1")}
            aria-label="Dirección"
            placeholder="Dirección*"
            aria-required="true"
            autoComplete="street-address"
            classNames={CAMPO}
          />
          <AtInput
            {...campo("line2")}
            aria-label="Nombre de edificio, apartamento o quinta"
            placeholder="Nombre de edificio / Apartamento / Quinta"
            classNames={CAMPO}
          />
          <AtTextarea
            {...campo("reference")}
            aria-label="Referencias o indicaciones para la entrega"
            placeholder="Referencias / Indicaciones para la entrega*"
            aria-required="true"
            minRows={2}
            radius="lg"
            classNames={{ inputWrapper: "bg-content1 rounded-[24px] px-[18px]", input: CAMPO.input }}
          />
          <MlPhoneInput
            surface
            name="phone"
            defaultCountry={values.phoneCountry.code}
            label="Número de teléfono de la sede"
            placeholder="Número de teléfono"
            isRequired
            className="gap-3"
            value={values.phone}
            onChange={(phone, phoneCountry) => {
              onChange("phone", phone);
              onChange("phoneCountry", phoneCountry);
            }}
            isInvalid={Boolean(errors.phone)}
            errorMessage={errors.phone}
          />
          <AtInput
            {...campo("label")}
            aria-label="Nombre de la sede"
            placeholder="Nombre de la sede  ·  Ej: Caracas Catering - Sede Altamira"
            aria-required="true"
            classNames={CAMPO}
          />

          <MlChoiceChips
            name="type"
            label="¿Qué tipo de sede es?"
            size="sm"
            options={typeOptions}
            value={values.type}
            onChange={(value) => onChange("type", value as CompanyAddressType)}
            isDisabled={isSubmitting}
          />

          <div className="flex flex-col items-center gap-4">
            <AtButton
              size="lg"
              fullWidth
              isLoading={isSubmitting}
              onPress={onSubmit}
              startContent={<Plus aria-hidden="true" className="size-5" />}
            >
              {mode === "edit" ? "Guardar cambios" : "Guardar sede"}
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
