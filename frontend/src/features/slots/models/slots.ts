// Debe coincidir con backend/games-core/src/domain/slots.ts (el servidor decide los premios).
export type SlotSymbol = 'cherry' | 'lemon' | 'bell' | 'star' | 'seven' | 'fox';

export const SLOT_SYMBOLS: SlotSymbol[] = ['cherry', 'lemon', 'bell', 'star', 'seven', 'fox'];
export const SLOT_BETS = [5, 10, 25, 50];

const three = (s: SlotSymbol) => [s, s, s];
export const PAYTABLE: [SlotSymbol[], number][] = [
  [three('fox'), 1000],
  [three('seven'), 150],
  [three('star'), 40],
  [three('bell'), 20],
  [three('lemon'), 10],
  [three('cherry'), 8],
  [['cherry', 'cherry'], 1],
];
