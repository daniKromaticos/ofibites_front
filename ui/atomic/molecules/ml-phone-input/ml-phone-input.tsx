"use client";

import {
  CSSProperties,
  KeyboardEvent,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import {
  CountryIso2,
  CountrySelectorDropdown,
  CustomFlagImage,
  FlagImage,
  ParsedCountry,
  usePhoneInput,
} from "react-international-phone";

import { cn } from "@heroui/react";
import { AsYouType, type CountryCode } from "libphonenumber-js";
import { ChevronDown } from "lucide-react";

import { useCamposCrema } from "@/shared/context/campos-crema";
import { parsePhone } from "@/shared/utils";
import { AtInput } from "@/ui/atomic/atoms";

import { PHONE_COUNTRIES } from "./ml-phone-input.countries";
import { MlPhoneInputCountry, MlPhoneInputProps } from "./ml-phone-input.types";

/** Banderas SVG servidas desde `public/flags` (country-flag-icons, MIT): nada de emojis ni CDN. */
const FLAGS: CustomFlagImage[] = PHONE_COUNTRIES.map(([, iso2]) => ({
  iso2,
  src: `/flags/${iso2}.svg`,
}));

const LIST_MAX_HEIGHT = 288;
const LIST_MIN_HEIGHT = 160;
const LIST_WIDTH = 300;
const LIST_GAP = 6;
const VIEWPORT_MARGIN = 8;

const toCountry = (country: ParsedCountry): MlPhoneInputCountry => ({
  code: country.iso2.toUpperCase(),
  name: country.name,
  dialCode: country.dialCode,
});

/**
 * Dígitos del número sin el prefijo nacional del país, según `libphonenumber-js`: el 0 de "0412…" en
 * Venezuela se quita y el input se reformatea ("412 123 4567"); en Italia el 0 es del número y se queda.
 * Con solo el prefijo escrito ("0") aún no lo reconoce y se deja: desaparece con el siguiente dígito.
 */
function withoutNationalPrefix(national: string, iso2: string): string {
  const digits = national.replace(/\D/g, "");
  if (!digits) return "";
  const formatter = new AsYouType(iso2.toUpperCase() as CountryCode);
  formatter.input(digits);
  return formatter.getNationalNumber() || digits;
}

/**
 * Un valor guardado sin prefijo ("0412 1234567", como se escribía antes de existir el selector de
 * país) se convierte a E.164 con el país por defecto; el que ya trae "+" o no se reconoce, se deja.
 */
function withDialPrefix(value: string, country: string): string {
  if (!value || value.trim().startsWith("+")) return value;
  const phone = parsePhone(value, country.toUpperCase());
  return phone.ok ? phone.e164 : value;
}

/** Posición fija de la lista bajo el botón, o encima si abajo no cabe (zona con scroll del asistente). */
function placeList(trigger: HTMLElement): CSSProperties {
  const rect = trigger.getBoundingClientRect();
  const below = window.innerHeight - rect.bottom - LIST_GAP - VIEWPORT_MARGIN;
  const above = rect.top - LIST_GAP - VIEWPORT_MARGIN;
  const width = Math.min(LIST_WIDTH, window.innerWidth - VIEWPORT_MARGIN * 2);
  const maxLeft = window.innerWidth - width - VIEWPORT_MARGIN;
  const left = Math.min(Math.max(rect.left, VIEWPORT_MARGIN), maxLeft);
  const openBelow = below >= LIST_MIN_HEIGHT || below >= above;
  return openBelow
    ? {
        top: rect.bottom + LIST_GAP,
        left,
        width,
        maxHeight: Math.min(LIST_MAX_HEIGHT, below),
      }
    : {
        bottom: window.innerHeight - rect.top + LIST_GAP,
        left,
        width,
        maxHeight: Math.min(LIST_MAX_HEIGHT, above),
      };
}

/**
 * Teléfono internacional: botón con bandera y prefijo + número (`AtInput`), sobre
 * react-international-phone (`usePhoneInput`, `CountrySelectorDropdown` y `FlagImage`).
 * La lista (banderas, búsqueda tecleando el nombre, flechas, Enter y Esc) va en un portal con
 * posición fija para que no la recorte un contenedor con scroll; Esc devuelve el foco al botón.
 * La validación no es de la librería: se hace con `libphonenumber-js` (`parsePhone`).
 */
export function MlPhoneInput({
  value,
  onChange,
  defaultCountry = "VE",
  preferredCountries = ["VE"],
  label,
  fieldLabel,
  compact = false,
  countryLabel = "Código de país",
  name,
  placeholder,
  isInvalid,
  errorMessage,
  "aria-describedby": ariaDescribedBy,
  isRequired,
  isDisabled,
  surface,
  className,
}: MlPhoneInputProps) {
  const crema = useCamposCrema();
  const listId = useId();
  const errorId = useId();
  const showError = Boolean(isInvalid && errorMessage);
  const describedBy =
    [showError && errorId, ariaDescribedBy].filter(Boolean).join(" ") ||
    undefined;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listWrapperRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [listStyle, setListStyle] = useState<CSSProperties>({});

  const { inputValue, country, setCountry, handlePhoneValueChange } =
    usePhoneInput({
      defaultCountry: defaultCountry.toLowerCase(),
      value: withDialPrefix(value, defaultCountry),
      countries: PHONE_COUNTRIES,
      // El prefijo va en el botón; el input lleva solo el número nacional (como en el Figma).
      disableDialCodeAndPrefix: true,
      // Sin tope de la máscara: si la máscara de un país se queda corta, valida `libphonenumber-js`.
      allowMaskOverflow: true,
      inputRef,
      onChange: ({ inputValue: national, country: next }) => {
        const digits = withoutNationalPrefix(national, next.iso2);
        onChange(digits ? `+${next.dialCode}${digits}` : "", toCountry(next));
      },
    });

  const close = useCallback((focus?: "trigger" | "input") => {
    setIsOpen(false);
    if (focus === "trigger") triggerRef.current?.focus();
    if (focus === "input") inputRef.current?.focus();
  }, []);

  const open = () => {
    if (!triggerRef.current) return;
    setListStyle(placeList(triggerRef.current));
    setIsOpen(true);
  };

  // Abierta, sigue al botón si se desplaza la página o la zona con scroll, y cambia de lado si hace falta.
  useEffect(() => {
    if (!isOpen) return;
    const update = () =>
      triggerRef.current && setListStyle(placeList(triggerRef.current));
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [isOpen]);

  // La librería no deja nombrar la lista: id (para `aria-controls`) y nombre accesible a mano.
  useLayoutEffect(() => {
    const list = listWrapperRef.current?.querySelector("ul");
    if (!list) return;
    list.id = listId;
    list.setAttribute("aria-label", "Países");
  }, [isOpen, listId]);

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!isOpen) open();
    }
  };

  // En captura: la lista corta la propagación de sus teclas.
  const handleListKeyDownCapture = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      close("trigger");
    } else if (event.key === "Tab") {
      // La lista está al final del `body`: Tab volvería al principio de la página.
      event.preventDefault();
      close(event.shiftKey ? "trigger" : "input");
    }
  };

  const selectCountry = (next: ParsedCountry) => {
    setIsOpen(false);
    setCountry(next.iso2 as CountryIso2, { focusOnInput: true });
  };

  const labelId = useId();

  const row = (
    <div
      className={cn("flex items-start", compact ? "gap-3" : "gap-4", className)}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label={`${countryLabel}: ${country.name} +${country.dialCode}`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listId : undefined}
        disabled={isDisabled}
        // Abierta, la lista tiene el foco: sin esto, el `mousedown` la cerraría por `blur` y el clic la reabriría.
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => (isOpen ? close("trigger") : open())}
        onKeyDown={handleTriggerKeyDown}
        data-open={isOpen}
        className={cn(
          "flex min-w-[129px] shrink-0 items-center gap-2 rounded-full border-small pl-[18px] pr-3.5",
          compact ? "h-11 text-sm" : "h-12 text-base",
          crema
            ? "border-border-input bg-background"
            : "border-surface-sand bg-content1",
          "font-semibold text-foreground outline-none transition-colors duration-(--duration-instant)",
          "data-[open=true]:border-primary",
          "focus-visible:ring-2 focus-visible:ring-focus",
          "disabled:cursor-not-allowed disabled:opacity-disabled",
        )}
      >
        <FlagImage
          iso2={country.iso2}
          src={`/flags/${country.iso2}.svg`}
          alt=""
          disableLazyLoading
          className="h-4 w-6 shrink-0 rounded-[3px] object-cover ring-1 ring-black/10"
        />
        <span className="tabular-nums">+{country.dialCode}</span>
        <ChevronDown
          aria-hidden
          className={cn(
            "ml-auto size-5 shrink-0 transition-transform duration-(--duration-fast) ease-out",
            isOpen && "rotate-180",
          )}
        />
      </button>

      <div className="flex min-w-0 flex-1 flex-col">
        <AtInput
          ref={inputRef}
          name={name}
          aria-label={label}
          placeholder={placeholder}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          aria-required={isRequired ? "true" : undefined}
          aria-describedby={describedBy}
          value={inputValue}
          onChange={handlePhoneValueChange}
          isInvalid={isInvalid}
          isDisabled={isDisabled}
          classNames={{
            inputWrapper: cn(compact && "h-11", surface && "bg-content1"),
            input: cn(
              surface && !compact && "placeholder:font-semibold",
              compact && "text-sm font-normal",
            ),
          }}
        />
        {showError && (
          // El mensaje va aquí y no en `errorMessage` de HeroUI: con un `aria-describedby` propio, HeroUI
          // deja fuera el id de su mensaje y el lector no lo anunciaba. Mismo estilo que el de `AtInput`.
          <div className="px-[18px] py-1">
            <p
              id={errorId}
              className="flex items-center gap-2 text-[13px] font-semibold text-accent before:size-[7px] before:shrink-0 before:rounded-full before:bg-accent before:content-['']"
            >
              {errorMessage}
            </p>
          </div>
        )}
      </div>

      {isOpen &&
        createPortal(
          <div
            ref={listWrapperRef}
            className="fixed z-50"
            style={{
              top: listStyle.top,
              bottom: listStyle.bottom,
              left: listStyle.left,
              width: listStyle.width,
            }}
            onKeyDownCapture={handleListKeyDownCapture}
          >
            <CountrySelectorDropdown
              show
              selectedCountry={country.iso2}
              countries={PHONE_COUNTRIES}
              preferredCountries={preferredCountries.map((code) =>
                code.toLowerCase(),
              )}
              flags={FLAGS}
              onSelect={selectCountry}
              onClose={() => setIsOpen(false)}
              style={{ maxHeight: listStyle.maxHeight }}
              className="w-full overflow-y-auto overscroll-contain rounded-large bg-content1 p-1 shadow-medium outline-none"
              listItemClassName="flex min-h-9 shrink-0 cursor-pointer items-center gap-2.5 rounded-medium px-2.5 text-sm font-semibold text-foreground hover:bg-background"
              listItemFocusedClassName="bg-background"
              listItemSelectedClassName="text-primary"
              listItemFlagClassName="h-4 w-6 shrink-0 rounded-[3px] object-cover ring-1 ring-black/10"
              listItemCountryNameClassName="min-w-0 truncate"
              listItemDialCodeClassName="ml-auto shrink-0 tabular-nums text-muted"
              preferredListDividerClassName="mx-2.5 my-1 h-px shrink-0 border-0 bg-divider"
            />
          </div>,
          document.body,
        )}
    </div>
  );

  if (!fieldLabel) return row;
  // Etiqueta visible arriba, como la de los demás campos (`labelPlacement="outside-top"`).
  return (
    <div
      role="group"
      aria-labelledby={labelId}
      className="flex flex-col gap-1.5"
    >
      <span id={labelId} className="text-xs font-semibold text-foreground">
        {fieldLabel}
      </span>
      {row}
    </div>
  );
}
