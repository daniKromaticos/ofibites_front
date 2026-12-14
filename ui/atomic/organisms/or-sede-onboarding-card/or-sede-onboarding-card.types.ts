export interface OrSedeOnboardingCardProps {
  /** Nombre de la sede ("Caracas Catering - Sede Altamira"). */
  label: string;
  /** Dirección en una línea ("Av. San Juan Bosco, Torre Altamira, Piso 4, Ofic. 4-B"). */
  addressLine: string;
  /** Teléfono de contacto; sin él no se pinta la línea. */
  phone?: string | null;
  /** Tipo de sede ya traducido ("Oficina"); sin chip si no hay. */
  typeLabel?: string | null;
  onEdit: () => void;
  onDelete: () => void;
  className?: string;
}
