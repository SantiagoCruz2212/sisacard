/** Tragaperras con ZorraCoins (solo monedas del juego). El premio lo decide siempre el servidor. */
export type SlotSymbol = 'cherry' | 'lemon' | 'bell' | 'star' | 'seven' | 'fox';

export const SLOT_BETS = [5, 10, 25, 50] as const;

/** Frecuencia de cada símbolo en un rodillo (sobre 40). */
export const WEIGHTS: Record<SlotSymbol, number> = { cherry: 12, lemon: 10, bell: 8, star: 6, seven: 3, fox: 1 };

/** Multiplicador de la apuesta que se devuelve con tres iguales. */
export const TRIPLE: Record<SlotSymbol, number> = { cherry: 8, lemon: 10, bell: 20, star: 40, seven: 150, fox: 1000 };

/** Dos cerezas devuelven la apuesta. Con estos números la máquina devuelve ~93 % a la larga. */
export const CHERRY_PAIR = 1;

export function multiplierOf(reels: readonly SlotSymbol[]): number {
  const [a, b, c] = reels as [SlotSymbol, SlotSymbol, SlotSymbol];
  if (a === b && b === c) return TRIPLE[a];
  return reels.filter((s) => s === 'cherry').length === 2 ? CHERRY_PAIR : 0;
}

export function spinReels(random: () => number = Math.random): [SlotSymbol, SlotSymbol, SlotSymbol] {
  const symbols = Object.keys(WEIGHTS) as SlotSymbol[];
  const total = symbols.reduce((sum, s) => sum + WEIGHTS[s], 0);
  const one = () => {
    let ticket = random() * total;
    return symbols.find((s) => (ticket -= WEIGHTS[s]) < 0) ?? 'cherry';
  };
  return [one(), one(), one()];
}
