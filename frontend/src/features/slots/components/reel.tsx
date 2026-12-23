import { SlotIcon } from '@/features/slots/components/slot-icon';
import { SLOT_SYMBOLS, type SlotSymbol } from '@/features/slots/models/slots';

const CELL = 80;
const TURNS = 3;

interface ReelProps {
  symbol: SlotSymbol;
  spinning: boolean;
  spinId: number;
  index: number;
}

/** Rodillo: una tira que sube y frena sobre el símbolo decidido; cada uno tarda un poco más. */
export function Reel({ symbol, spinning, spinId, index }: ReelProps) {
  const strip = Array.from({ length: TURNS + index }, () => SLOT_SYMBOLS).flat().concat(symbol);
  return (
    <div className="h-20 w-20 overflow-hidden rounded-xl border border-line bg-bg">
      <div
        key={spinId}
        className={spinning ? 'reel-spin' : ''}
        style={{
          ['--stop' as string]: `-${(strip.length - 1) * CELL}px`,
          animationDuration: `${900 + index * 300}ms`,
          transform: `translateY(-${(strip.length - 1) * CELL}px)`,
        }}
      >
        {strip.map((s, i) => (
          <div key={i} className="grid h-20 place-items-center">
            <SlotIcon symbol={s} size={44} />
          </div>
        ))}
      </div>
    </div>
  );
}
