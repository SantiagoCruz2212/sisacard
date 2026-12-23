import { Coins as CoinsIcon } from 'lucide-react';

/** Cantidad de monedas del juego, con su ícono. */
export function Coins({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-1 tabular-nums">
      <CoinsIcon size={15} aria-hidden />
      <span key={value} className="pop inline-block">
        {value}
      </span>
    </span>
  );
}
