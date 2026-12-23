/** Cajas, llaves y skins coleccionables. Todo se paga con monedas del juego; no hay dinero real. */
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';

export interface Skin {
  id: string;
  rarity: Rarity;
  caseId: string;
}

export interface LootCase {
  id: string;
  price: number;
}

/** Una copia concreta de una skin: su desgaste (0 = nueva, 1 = destrozada) y su semilla de rayones. */
export interface LootItem {
  id: string;
  skinId: string;
  wear: number;
  seed: number;
}

export const KEY_PRICE = 20;
export const MAX_PRICE = 1_000_000;

export const CASES: readonly LootCase[] = [
  { id: 'office', price: 10 },
  { id: 'armory', price: 25 },
];

/** Probabilidad (%) de cada rareza al abrir una caja. */
export const RARITY_WEIGHTS: Record<Rarity, number> = { common: 60, rare: 25, epic: 10, legendary: 4, mythic: 1 };

const skin = (id: string, rarity: Rarity, caseId: string): Skin => ({ id, rarity, caseId });

export const SKINS: readonly Skin[] = [
  skin('revolver-coffee', 'common', 'office'),
  skin('revolver-paper', 'common', 'office'),
  skin('knife-stapler', 'common', 'office'),
  skin('revolver-monday', 'rare', 'office'),
  skin('knife-postit', 'rare', 'office'),
  skin('revolver-neon', 'epic', 'office'),
  skin('knife-tiger', 'legendary', 'office'),
  skin('knife-galaxy', 'mythic', 'office'),
  skin('revolver-sand', 'common', 'armory'),
  skin('knife-steel', 'common', 'armory'),
  skin('revolver-forest', 'rare', 'armory'),
  skin('knife-ocean', 'rare', 'armory'),
  skin('revolver-lava', 'epic', 'armory'),
  skin('knife-violet', 'epic', 'armory'),
  skin('revolver-gold', 'legendary', 'armory'),
  skin('knife-ruby', 'mythic', 'armory'),
];

/** Elige la rareza según los pesos y luego una skin de esa rareza. */
export function rollSkin(caseId: string, random: () => number = Math.random): Skin {
  const pool = SKINS.filter((s) => s.caseId === caseId);
  const rarities = (Object.keys(RARITY_WEIGHTS) as Rarity[]).filter((r) => pool.some((s) => s.rarity === r));
  const total = rarities.reduce((sum, r) => sum + RARITY_WEIGHTS[r], 0);
  let ticket = random() * total;
  const rarity = rarities.find((r) => (ticket -= RARITY_WEIGHTS[r]) < 0) ?? rarities[rarities.length - 1];
  const options = pool.filter((s) => s.rarity === rarity);
  return options[Math.floor(random() * options.length)] as Skin;
}
