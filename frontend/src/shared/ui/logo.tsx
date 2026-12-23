/** Logo de SisaCard; es el mismo archivo que el icono de la pestaña. */
export function Logo({ size = 28 }: { size?: number }) {
  return <img src="/favicon.svg" width={size} height={size} alt="" aria-hidden className="shrink-0" />;
}
