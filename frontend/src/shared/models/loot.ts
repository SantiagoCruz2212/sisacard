// Los ids y rarezas deben coincidir con backend/games-core/src/domain/loot.ts.
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';
export type Weapon = 'revolver' | 'knife' | 'rifle' | 'axe' | 'katana' | 'blaster' | 'hammer' | 'bat' | 'pan' | 'chancla' | 'guitar' | 'wand';
export type Pattern = 'solid' | 'stripes' | 'camo' | 'fade' | 'tiger' | 'stars';

export interface LootItem {
  id: string;
  skinId: string;
  wear: number;
  seed: number;
}

interface SkinLook {
  weapon: Weapon;
  rarity: Rarity;
  pattern: Pattern;
  colors: [string, string];
}

export const WEAPONS: Weapon[] = ['revolver', 'knife', 'rifle', 'axe', 'katana', 'blaster', 'hammer', 'bat', 'pan', 'chancla', 'guitar', 'wand'];

const FINISHES = {
  coffee: ['common', 'solid', '#7a5233', '#4a2f1b'],
  paper: ['common', 'stripes', '#e8e4d8', '#9aa6b8'],
  stapler: ['common', 'solid', '#8d949c', '#4b5058'],
  monday: ['rare', 'stripes', '#3b5b8c', '#1d2a44'],
  postit: ['rare', 'fade', '#ffe45c', '#ff8a3d'],
  neon: ['epic', 'fade', '#19f0c8', '#c13cff'],
  tiger: ['legendary', 'tiger', '#f59a23', '#1d1410'],
  galaxy: ['mythic', 'stars', '#2a1d6e', '#d24bd0'],
  sand: ['common', 'camo', '#c9a86a', '#8a6d3b'],
  steel: ['common', 'solid', '#c3cad3', '#6d7682'],
  forest: ['rare', 'camo', '#4f7a3a', '#243b1d'],
  ocean: ['rare', 'fade', '#3fc1e0', '#123a7a'],
  lava: ['epic', 'tiger', '#ff4d1c', '#2b0d08'],
  violet: ['epic', 'fade', '#b57bff', '#4a1686'],
  gold: ['legendary', 'fade', '#ffe27a', '#b8860b'],
  ruby: ['mythic', 'stars', '#d3123f', '#4a0414'],
  bubblegum: ['common', 'solid', '#ff8ac4', '#c2457f'],
  marble: ['common', 'camo', '#eceae6', '#a7a39c'],
  toxic: ['rare', 'camo', '#b6ff1a', '#1f3b00'],
  sunset: ['rare', 'fade', '#ff9d3d', '#7b2a8f'],
  circuit: ['epic', 'stripes', '#0d3b2e', '#3dffb0'],
  emerald: ['epic', 'fade', '#3ee08f', '#04603a'],
  rainbow: ['legendary', 'stripes', '#ff3d6e', '#3dd5ff'],
  phantom: ['mythic', 'stars', '#0b0b12', '#6de0ff'],
  ice: ['common', 'fade', '#e8fbff', '#8cc9e8'],
  carbon: ['common', 'stripes', '#33363b', '#17181b'],
  copper: ['common', 'solid', '#c97a48', '#7c3f1e'],
  midnight: ['rare', 'stars', '#101a44', '#3854c9'],
  zebra: ['rare', 'tiger', '#f4f4f2', '#141414'],
  confetti: ['epic', 'stars', '#ff5fa2', '#ffd23f'],
  dragon: ['legendary', 'tiger', '#c3122f', '#f2b705'],
  sakura: ['mythic', 'stars', '#f7a8c4', '#8e2f5b'],
} satisfies Record<string, [Rarity, Pattern, string, string]>;

export type Finish = keyof typeof FINISHES;

export const SKIN_LOOKS: Record<string, SkinLook> = Object.fromEntries(
  Object.entries(FINISHES as Record<string, [Rarity, Pattern, string, string]>).flatMap(([finish, [rarity, pattern, a, b]]) =>
    WEAPONS.map((weapon): [string, SkinLook] => [`${weapon}-${finish}`, { weapon, rarity, pattern, colors: [a, b] }]),
  ),
);

/** "knife-neon" → arma y acabado, para mostrar su nombre. */
export const skinParts = (skinId: string) => {
  const [weapon, finish] = skinId.split('-') as [Weapon, Finish];
  return { weapon, finish };
};

export const RARITY_COLOR: Record<Rarity, string> = {
  common: '#8ea3c2',
  rare: '#4b69ff',
  epic: '#8847ff',
  legendary: '#eb4b4b',
  mythic: '#ffd700',
};

export const skinLook = (skinId: string): SkinLook => SKIN_LOOKS[skinId] ?? (SKIN_LOOKS['revolver-coffee'] as SkinLook);

export type WearTier = 'factory' | 'minimal' | 'field' | 'worn' | 'scarred';

/** Mismos cortes que CS:GO. */
export function wearTier(wear: number): WearTier {
  if (wear < 0.07) return 'factory';
  if (wear < 0.15) return 'minimal';
  if (wear < 0.38) return 'field';
  if (wear < 0.45) return 'worn';
  return 'scarred';
}
