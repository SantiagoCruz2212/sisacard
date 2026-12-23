import { http } from '@/shared/lib/http';
import type { LootItem } from '@/shared/models/loot';

export interface LootState {
  coins: number;
  keyPrice: number;
  cases: { id: string; price: number }[];
  packs: { id: string; cases: Record<string, number>; keys: number; regular: number; price: number; featured: boolean }[];
  dealEndsAt: number;
  holdings: { keys: number; cases: Record<string, number> };
  kitClaimed: boolean;
  items: (LootItem & { listed: boolean })[];
  equippedId: string | null;
}

export interface Listing {
  id: string;
  sellerId: string;
  seller: string;
  price: number;
  item: LootItem;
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

export interface TradeBoard {
  players: { id: string; username: string }[];
  trades: TradeOffer[];
}

export interface TradeDraft {
  toId: string;
  giveItems: string[];
  getItems: string[];
  giveCoins: number;
  getCoins: number;
}

const post = <T>(path: string, body: unknown) => http<T>(`/api/games${path}`, { body });

export const lootApi = {
  state: () => http<LootState>('/api/games/loot/me'),
  buy: (body: { caseId: string } | { key: true }) => post<LootState>('/loot/buy', body),
  open: (caseId: string) => post<{ item: LootItem; state: LootState }>('/loot/open', { caseId }),
  buyPack: (packId: string) => post<LootState>('/loot/pack', { packId }),
  claimKit: () => post<{ item: LootItem; state: LootState }>('/loot/kit', {}),
  equip: (itemId: string | null) => post<LootState>('/loot/equip', { itemId }),
  market: () => http<{ listings: Listing[] }>('/api/games/market'),
  sell: (body: { itemId: string; price: number }) => post('/market/sell', body),
  cancelListing: (listingId: string) => post('/market/cancel', { listingId }),
  buyListing: (listingId: string) => post('/market/buy', { listingId }),
  trades: () => http<TradeBoard>('/api/games/trades'),
  inventoryOf: (userId: string) => http<{ items: (LootItem & { listed: boolean })[] }>(`/api/games/trades/inventory/${userId}`),
  offer: (draft: TradeDraft) => post<TradeBoard>('/trades', draft),
  respond: (input: { id: string; action: 'accept' | 'reject' | 'cancel' }) => post<TradeBoard>(`/trades/${input.id}`, { action: input.action }),
};
