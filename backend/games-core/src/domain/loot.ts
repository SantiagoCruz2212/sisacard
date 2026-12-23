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
  { id: 'neon', price: 15 },
  { id: 'armory', price: 25 },
  { id: 'royal', price: 40 },
];

/**
 * Kit inicial "Malparido Inicial": gratis y una sola vez por cuenta. Da una skin sencilla
 * (común o rara) y, de regalo, una caja Oficina con su llave.
 */
export const KIT_SUPPLIES: [string, number][] = [
  ['case:office', 1],
  ['key', 1],
];

export function rollKitSkin(random: () => number = Math.random): Skin {
  const pool = SKINS.filter((s) => s.rarity === (random() < 0.8 ? 'common' : 'rare'));
  return pool[Math.floor(random() * pool.length)] as Skin;
}

export interface LootPack {
  id: string;
  cases: Record<string, number>;
  keys: number;
  /** Precio en combo, más barato que comprar por separado. */
  price: number;
}

export const PACKS: readonly LootPack[] = [
  { id: 'starter', cases: { office: 2 }, keys: 2, price: 45 },
  { id: 'arsenal', cases: { armory: 3 }, keys: 3, price: 99 },
  { id: 'tour', cases: { office: 1, neon: 1, armory: 1, royal: 1 }, keys: 4, price: 125 },
  { id: 'mega', cases: { office: 5, neon: 5 }, keys: 10, price: 230 },
];

/** Lo que costaría el combo comprando cada cosa suelta. */
export const packRegularPrice = (pack: LootPack) =>
  Object.entries(pack.cases).reduce((sum, [id, n]) => sum + (CASES.find((c) => c.id === id)?.price ?? 0) * n, pack.keys * KEY_PRICE);

/** Probabilidad (%) de cada rareza al abrir una caja. */
export const RARITY_WEIGHTS: Record<Rarity, number> = { common: 60, rare: 25, epic: 10, legendary: 4, mythic: 1 };

export const WEAPONS = ['revolver', 'knife', 'rifle', 'axe', 'katana', 'blaster', 'hammer', 'bat', 'pan', 'chancla', 'guitar', 'wand'] as const;

const FINISHES: [string, Rarity, string][] = [
  ['coffee', 'common', 'office'],
  ['paper', 'common', 'office'],
  ['stapler', 'common', 'office'],
  ['monday', 'rare', 'office'],
  ['postit', 'rare', 'office'],
  ['neon', 'epic', 'office'],
  ['tiger', 'legendary', 'office'],
  ['galaxy', 'mythic', 'office'],
  ['sand', 'common', 'armory'],
  ['steel', 'common', 'armory'],
  ['forest', 'rare', 'armory'],
  ['ocean', 'rare', 'armory'],
  ['lava', 'epic', 'armory'],
  ['violet', 'epic', 'armory'],
  ['gold', 'legendary', 'armory'],
  ['ruby', 'mythic', 'armory'],
  ['bubblegum', 'common', 'neon'],
  ['marble', 'common', 'neon'],
  ['toxic', 'rare', 'neon'],
  ['sunset', 'rare', 'neon'],
  ['circuit', 'epic', 'neon'],
  ['emerald', 'epic', 'neon'],
  ['rainbow', 'legendary', 'neon'],
  ['phantom', 'mythic', 'neon'],
  ['ice', 'common', 'royal'],
  ['carbon', 'common', 'royal'],
  ['copper', 'common', 'royal'],
  ['midnight', 'rare', 'royal'],
  ['zebra', 'rare', 'royal'],
  ['confetti', 'epic', 'royal'],
  ['dragon', 'legendary', 'royal'],
  ['sakura', 'mythic', 'royal'],
];

/** Cada acabado existe en cada arma. */
export const SKINS: readonly Skin[] = FINISHES.flatMap(([finish, rarity, caseId]) =>
  WEAPONS.map((weapon) => ({ id: `${weapon}-${finish}`, rarity, caseId })),
);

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
