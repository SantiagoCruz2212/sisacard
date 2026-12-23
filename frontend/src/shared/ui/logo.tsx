/** Logo de SisaCard: al aparecer se barajan las cartas y queda como el icono de la pestaña. */
export function Logo({ size = 28 }: { size?: number }) {
  return <img src="/logo-shuffle.svg" width={size} height={size} alt="" aria-hidden className="shrink-0" />;
}
