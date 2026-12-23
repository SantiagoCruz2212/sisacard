/** Logo de la ZorraCoin: moneda dorada con una zorra. */
export function ZorraCoin({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className="shrink-0" role="img" aria-label="ZorraCoins">
      <circle cx="12" cy="12" r="11.5" fill="#c98a0c" />
      <circle cx="12" cy="11.6" r="10.4" fill="#f7c53d" />
      <circle cx="12" cy="11.8" r="8.6" fill="#ffd86b" />
      {/* zorra */}
      <path d="M5 4.6 L10 8.2 L14 8.2 L19 4.6 L18.4 12.4 L12 19.6 L5.6 12.4 Z" fill="#e8630f" />
      <path d="M6 6.4 L8.9 8.6 L6.4 10.4 Z M18 6.4 L15.1 8.6 L17.6 10.4 Z" fill="#5b2306" />
      <path d="M5.6 12.4 L10.2 13 L12 19.6 Z M18.4 12.4 L13.8 13 L12 19.6 Z" fill="#fff6e8" />
      <circle cx="9.4" cy="11.6" r="1.05" fill="#2a1206" />
      <circle cx="14.6" cy="11.6" r="1.05" fill="#2a1206" />
      <path d="M10.6 17.6 L13.4 17.6 L12 19.6 Z" fill="#2a1206" />
    </svg>
  );
}

/** Cantidad de ZorraCoins con su logo. */
export function Coins({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-1 tabular-nums">
      <ZorraCoin />
      <span key={value} className="pop inline-block">
        {value}
      </span>
    </span>
  );
}
