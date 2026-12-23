import type { LootItem } from '../domain/loot.js';

export interface OwnedItem extends LootItem {
  listed: boolean;
}

export interface Listing {
  id: string;
  sellerId: string;
  seller: string;
  price: number;
  item: LootItem;
}

export interface TradeDraft {
  fromId: string;
  toId: string;
  giveItems: string[];
  getItems: string[];
  giveCoins: number;
  getCoins: number;
}

export interface TradeOffer {
  id: string;
  fromId: string;
  from: string;
  toId: string;
  to: string;
  give: LootItem[];
  get: LootItem[];
  giveCoins: number;
  getCoins: number;
}

export type TradeAction = 'accept' | 'reject' | 'cancel';
export type TradeResult = 'ok' | 'gone' | 'funds' | 'items' | 'forbidden';

/** Inventario, mercado e intercambios. Cada operación que mueve objetos o monedas es atómica. */
export interface LootRepository {
  remember(userId: string, username: string): void;
  players(): { id: string; username: string }[];
  holdings(userId: string): { keys: number; cases: Record<string, number> };
  /** Compra cajas y llaves de una vez: [cosa, cantidad]. */
  buySupplies(userId: string, supplies: [string, number][], cost: number): boolean;
  kitClaimed(userId: string): boolean;
  /** Entrega el kit inicial; false si esa cuenta ya lo reclamó. */
  claimKit(userId: string, item: LootItem, supplies: [string, number][]): boolean;
  openCase(userId: string, caseId: string, item: LootItem): boolean;
  items(userId: string): OwnedItem[];
  equip(userId: string, itemId: string | null): boolean;
  equipped(): Record<string, LootItem>;
  list(userId: string, itemId: string, price: number): boolean;
  unlist(userId: string, listingId: string): boolean;
  listings(): Listing[];
  buyListing(buyerId: string, listingId: string): 'ok' | 'gone' | 'funds';
  createTrade(draft: TradeDraft): boolean;
  trades(userId: string): TradeOffer[];
  respondTrade(userId: string, tradeId: string, action: TradeAction): TradeResult;
}
