export interface MlScrollCueProps {
  /** Muestra la píldora (entra con `fadeRise`); con `false` sale con un fundido corto. */
  isVisible: boolean;
  /** Texto del botón ("3 recomendaciones para ti"). */
  label: string;
  /** Al pulsar: quien la usa hace el scroll y mueve el foco al destino. */
  onPress: () => void;
  /** Posición (fija o sticky) la pone el contenedor; esta clase va en la raíz animada. */
  className?: string;
}
