export interface MlModifierPickerOption {
  id: string;
  /** "Mango". */
  name: string;
  /** Ajuste ya formateado ("+ $1"), según el tamaño elegido. Sin recargo, sin etiqueta. */
  priceLabel?: string;
}

export interface MlModifierPickerGroup {
  id: string;
  /** "Sabor": nombra el grupo. */
  name: string;
  description?: string | null;
  /** 0 = opcional. */
  minSelect: number;
  /** 1 = elección única (radios); más, casillas con ese tope. */
  maxSelect: number;
  options: MlModifierPickerOption[];
}

export interface MlModifierPickerProps {
  groups: MlModifierPickerGroup[];
  /** Elegidas: id del grupo → ids de sus opciones (componente controlado). */
  value: Record<string, string[]>;
  onChange: (value: Record<string, string[]>) => void;
  /** Error visible por grupo (id del grupo → mensaje), p. ej. tras intentar añadir sin elegir. */
  errors?: Record<string, string>;
  isDisabled?: boolean;
  className?: string;
}
