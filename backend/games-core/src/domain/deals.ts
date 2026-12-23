/** Ofertas: cada día (UTC) un combo distinto tiene un descuento mayor. */
export const DAY_MS = 86_400_000;
export const COMBO_DISCOUNT = 0.35;
export const DAILY_DISCOUNT = 0.5;
export const PACK_DAILY_DISCOUNT = 0.4;

export const dealIndex = (now: number, count: number) => Math.floor(now / DAY_MS) % count;
export const dealEndsAt = (now: number) => (Math.floor(now / DAY_MS) + 1) * DAY_MS;
export const discounted = (regular: number, discount: number) => Math.round(regular * (1 - discount));
