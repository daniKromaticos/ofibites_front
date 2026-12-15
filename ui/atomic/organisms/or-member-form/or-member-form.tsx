"use client";

import { useId } from "react";

import { cn, SelectItem, Tooltip } from "@heroui/react";

import { CompanyRole } from "@/domain/types";
import {
  AtAvatar,
  AtButton,
  AtInput,
  AtSelect,
  AtStatusChip,
  AtSwitch,
} from "@/ui/atomic/atoms";
import { MlFormAlert, MlPhoneInput } from "@/ui/atomic/molecules";

import { OrMemberFormProps } from "./or-member-form.types";

const CLASES_CAMPO = {
  label: "pb-1.5 text-xs font-semibold text-foreground",
  inputWrapper: "h-11 bg-content1",
  input: "text-sm font-normal",
};

const CLASES_SELECT = {
  label: "pb-1.5 text-xs font-semibold text-foreground",
  trigger: "h-11 min-h-11 bg-content1 data-[hover=true]:bg-content1",
  value: "text-sm font-normal !text-foreground",
};

/**
 * "Datos de la persona" (Figma "Añadir usuario" `3463:2225` y "Editar usuario" `3511:9089`). Nombre, Apellido
 * y Teléfono son editables en los dos modos (T-29c: `PATCH /members/:id` acepta `name`/`phone` opcionales).
 * El correo **nunca** se edita (ni se pide en `edit`, ni se envía en el `PATCH`): la cabecera ya lo muestra
 * de solo lectura, y la nota de abajo explica por qué (decisión de diseño del Figma, no un hueco).
 */
export function OrMemberForm({
  mode,
  values,
  errors = {},
  onChange,
  departmentOptions,
  branchOptions,
  roleOptions,
  isLoadingDepartments,
  isLoadingBranches,
  header,
  isActive,
  onActiveChange,
  deactivateBlockedReason,
  formError,
  onSubmit,
  onCancel,
  isSubmitting = false,
  submitLabel,
  cancelLabel = "Cancelar",
  title = "Datos de la persona",
  hideDepartment = false,
  hideBranch = false,
  onDeactivateClick,
  deactivateLabel,
  className,
}: OrMemberFormProps) {
  const isCreate = mode === "create";
  const motivoBloqueo =
    !isCreate && isActive && deactivateBlockedReason
      ? deactivateBlockedReason
      : null;
  const motivoBloqueoId = useId();

  return (
    <div
      className={cn(
        "flex flex-col gap-6 bg-content1 p-6 rounded-card",
        className,
      )}
    >
      {header && (
        <div className="flex sm:flex-row flex-col sm:justify-between sm:items-center gap-4 pb-5 border-border-subtle border-b">
          <div className="flex items-center gap-3">
            <AtAvatar
              name={header.name}
              size="md"
              className="size-12 text-base"
            />
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold text-[17px] text-foreground leading-6">
                  {header.name}
                </p>
                <AtStatusChip tone={header.statusTone}>
                  {header.statusLabel}
                </AtStatusChip>
              </div>
              {header.email && (
                <p className="text-subtle text-xs leading-4">{header.email}</p>
              )}
              <p className="font-medium text-subtle text-xs leading-4">
                Última conexión: {header.lastSeenLabel}
              </p>
            </div>
          </div>
          {header.createdLabel && (
            <p className="text-subtle text-xs leading-4">
              {header.createdLabel}
            </p>
          )}
        </div>
      )}

      {formError && <MlFormAlert>{formError}</MlFormAlert>}

      <div className="flex flex-col gap-4">
        {title !== null && (
          <h2 className="font-display font-bold text-foreground text-xl leading-7">
            {title}
          </h2>
        )}

        <div className="gap-4 grid sm:grid-cols-2">
          <AtInput
            label="Nombre"
            labelPlacement="outside-top"
            placeholder="Ej.: Andrea"
            value={values.firstName}
            onValueChange={(value) => onChange("firstName", value)}
            isInvalid={Boolean(errors.firstName)}
            errorMessage={errors.firstName}
            isRequired
            classNames={CLASES_CAMPO}
          />
          <AtInput
            label="Apellido"
            labelPlacement="outside-top"
            placeholder="Ej.: Silva"
            value={values.lastName}
            onValueChange={(value) => onChange("lastName", value)}
            isInvalid={Boolean(errors.lastName)}
            errorMessage={errors.lastName}
            isRequired={isCreate}
            classNames={CLASES_CAMPO}
          />

          {isCreate && (
            <AtInput
              type="email"
              label="Correo corporativo"
              labelPlacement="outside-top"
              placeholder="nombre@empresa.com"
              value={values.email}
              onValueChange={(value) => onChange("email", value)}
              isInvalid={Boolean(errors.email)}
              errorMessage={errors.email}
              isRequired
              classNames={CLASES_CAMPO}
            />
          )}

          <MlPhoneInput
            name="phone"
            fieldLabel="Teléfono"
            label="Teléfono"
            placeholder="412 000 0000"
            compact
          surface
            value={values.phone}
            onChange={(phone) => onChange("phone", phone)}
            isInvalid={Boolean(errors.phone)}
            errorMessage={errors.phone}
          />

          <AtInput
            label="Cargo en la empresa"
            labelPlacement="outside-top"
            placeholder="Ej.: Coordinadora de RRHH"
            value={values.position}
            onValueChange={(value) => onChange("position", value)}
            isInvalid={Boolean(errors.position)}
            errorMessage={errors.position}
            classNames={CLASES_CAMPO}
          />

          {!hideDepartment && (
            <AtSelect
              label="Departamento"
              labelPlacement="outside-top"
              placeholder="Elige un departamento"
              selectedKeys={values.departmentId ? [values.departmentId] : []}
              onChange={(event) => onChange("departmentId", event.target.value)}
              isLoading={isLoadingDepartments}
              isInvalid={Boolean(errors.departmentId)}
              errorMessage={errors.departmentId}
              classNames={CLASES_SELECT}
            >
              {departmentOptions.map((option) => (
                <SelectItem key={option.id}>{option.name}</SelectItem>
              ))}
            </AtSelect>
          )}

          {!hideBranch && (
            <AtSelect
              label="Sede a la que pertenece"
              labelPlacement="outside-top"
              placeholder="Elige una sede"
              selectedKeys={values.branchId ? [values.branchId] : []}
              onChange={(event) => onChange("branchId", event.target.value)}
              isLoading={isLoadingBranches}
              isInvalid={Boolean(errors.branchId)}
              errorMessage={errors.branchId}
              classNames={CLASES_SELECT}
            >
              {branchOptions.map((option) => (
                <SelectItem key={option.id}>{option.name}</SelectItem>
              ))}
            </AtSelect>
          )}

          <AtSelect
            label="Rol de usuario"
            labelPlacement="outside-top"
            placeholder="Elige un rol"
            selectedKeys={values.role ? [values.role] : []}
            onChange={(event) =>
              onChange("role", event.target.value as CompanyRole)
            }
            isInvalid={Boolean(errors.role)}
            errorMessage={errors.role}
            isRequired
            classNames={CLASES_SELECT}
          >
            {roleOptions.map((option) => (
              <SelectItem key={option.value}>{option.label}</SelectItem>
            ))}
          </AtSelect>
        </div>

        {!isCreate && (
          <div className="flex flex-col gap-1.5 bg-background px-4 py-3 rounded-control sm:w-fit">
            <Tooltip content="Si lo desactivas, pierde el acceso al guardar." isDisabled={!isActive} placement="top-start">
              <div className="w-fit">
                <AtSwitch
                  isSelected={isActive}
                  onValueChange={onActiveChange}
                  isDisabled={Boolean(motivoBloqueo)}
                  aria-label="Estado del usuario"
                  aria-describedby={motivoBloqueo ? motivoBloqueoId : undefined}
                >
                  {isActive ? "Activo" : "Inactivo"}
                </AtSwitch>
              </div>
            </Tooltip>
            {motivoBloqueo && (
              <p
                id={motivoBloqueoId}
                className="text-muted text-xs leading-[18px]"
              >
                {motivoBloqueo}
              </p>
            )}
          </div>
        )}

        {!isCreate && (
          <p className="bg-background px-4 py-3 rounded-control text-muted text-xs leading-[18px]">
            El correo no se puede cambiar. Si la persona cambió de correo,
            desactiva este usuario e invítala con el nuevo.
          </p>
        )}
      </div>

      <div className="flex flex-wrap justify-between items-center gap-3 pt-2">
        {onDeactivateClick && !motivoBloqueo ? (
          <AtButton
            size="md"
            variant="bordered"
            color="danger"
            className="border-danger-500 text-danger-600"
            onPress={onDeactivateClick}
          >
            {deactivateLabel}
          </AtButton>
        ) : (
          <span aria-hidden="true" />
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <AtButton
            size="md"
            variant="bordered"
            color="default"
            className="border-1 border-primary text-primary"
            onPress={onCancel}
          >
            {cancelLabel}
          </AtButton>
          <AtButton size="md" onPress={onSubmit} isLoading={isSubmitting}>
            {submitLabel}
          </AtButton>
        </div>
      </div>
    </div>
  );
}
