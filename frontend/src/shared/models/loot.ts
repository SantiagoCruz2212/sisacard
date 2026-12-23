// Los ids y rarezas deben coincidir con backend/games-core/src/domain/loot.ts.
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';
export type Weapon = 'revolver' | 'knife';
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

const look = (weapon: Weapon, rarity: Rarity, pattern: Pattern, a: string, b: string): SkinLook => ({ weapon, rarity, pattern, colors: [a, b] });

export const SKIN_LOOKS = {
  'revolver-coffee': look('revolver', 'common', 'solid', '#7a5233', '#4a2f1b'),
  'revolver-paper': look('revolver', 'common', 'stripes', '#e8e4d8', '#9aa6b8'),
  'knife-stapler': look('knife', 'common', 'solid', '#8d949c', '#4b5058'),
  'revolver-monday': look('revolver', 'rare', 'stripes', '#3b5b8c', '#1d2a44'),
  'knife-postit': look('knife', 'rare', 'fade', '#ffe45c', '#ff8a3d'),
  'revolver-neon': look('revolver', 'epic', 'fade', '#19f0c8', '#c13cff'),
  'knife-tiger': look('knife', 'legendary', 'tiger', '#f59a23', '#1d1410'),
  'knife-galaxy': look('knife', 'mythic', 'stars', '#2a1d6e', '#d24bd0'),
  'revolver-sand': look('revolver', 'common', 'camo', '#c9a86a', '#8a6d3b'),
  'knife-steel': look('knife', 'common', 'solid', '#c3cad3', '#6d7682'),
  'revolver-forest': look('revolver', 'rare', 'camo', '#4f7a3a', '#243b1d'),
  'knife-ocean': look('knife', 'rare', 'fade', '#3fc1e0', '#123a7a'),
  'revolver-lava': look('revolver', 'epic', 'tiger', '#ff4d1c', '#2b0d08'),
  'knife-violet': look('knife', 'epic', 'fade', '#b57bff', '#4a1686'),
  'revolver-gold': look('revolver', 'legendary', 'fade', '#ffe27a', '#b8860b'),
  'knife-ruby': look('knife', 'mythic', 'stars', '#d3123f', '#4a0414'),
} satisfies Record<string, SkinLook>;

export type SkinId = keyof typeof SKIN_LOOKS;

export const RARITY_COLOR: Record<Rarity, string> = {
  common: '#8ea3c2',
  rare: '#4b69ff',
  epic: '#8847ff',
  legendary: '#eb4b4b',
  mythic: '#ffd700',
};

export const skinLook = (skinId: string): SkinLook => SKIN_LOOKS[skinId as SkinId] ?? SKIN_LOOKS['revolver-coffee'];

export type WearTier = 'factory' | 'minimal' | 'field' | 'worn' | 'scarred';

/** Mismos cortes que CS:GO. */
export function wearTier(wear: number): WearTier {
  if (wear < 0.07) return 'factory';
  if (wear < 0.15) return 'minimal';
  if (wear < 0.38) return 'field';
  if (wear < 0.45) return 'worn';
  return 'scarred';
}
