import { randomUUID } from 'node:crypto';
import { dealEndsAt, dealIndex, discounted, PACK_DAILY_DISCOUNT } from '../domain/deals.js';
import { CASES, KEY_PRICE, KIT_SUPPLIES, MAX_PRICE, PACKS, packRegularPrice, rollKitSkin, rollSkin } from '../domain/loot.js';
import { DomainError, type Player } from '../domain/shared.js';
import type { LootRepository, TradeAction, TradeDraft } from './loot-ports.js';
import type { WalletRepository } from './ports.js';

const int = (value: unknown, min: number, max: number, label: string) => {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) throw new DomainError(`${label} inválido`);
  return value;
};

const ids = (value: unknown): string[] => {
  if (!Array.isArray(value) || value.length > 20 || !value.every((v) => typeof v === 'string')) throw new DomainError('Objetos inválidos');
  return [...new Set(value as string[])];
};

const caseById = (id: unknown) => {
  const found = CASES.find((c) => c.id === id);
  if (!found) throw new DomainError('Esa caja no existe');
  return found;
};

const packOffers = (now: number) => {
  const featured = dealIndex(now, PACKS.length);
  return PACKS.map((pack, i) => {
    const regular = packRegularPrice(pack);
    return { ...pack, regular, price: i === featured ? discounted(regular, PACK_DAILY_DISCOUNT) : pack.price, featured: i === featured };
  });
};

export class LootService {
  constructor(
    private loot: LootRepository,
    private wallet: WalletRepository,
    private random: () => number = Math.random,
  ) {}

  state(user: Player) {
    this.loot.remember(user.id, user.username);
    return {
      coins: this.wallet.balance(user.id),
      keyPrice: KEY_PRICE,
      cases: CASES,
      packs: packOffers(Date.now()),
      dealEndsAt: dealEndsAt(Date.now()),
      holdings: this.loot.holdings(user.id),
      kitClaimed: this.loot.kitClaimed(user.id),
      items: this.loot.items(user.id),
      equippedId: this.loot.equipped()[user.id]?.id ?? null,
    };
  }

  equipped() {
    return this.loot.equipped();
  }

  buy(user: Player, body: { caseId?: unknown; key?: unknown; qty?: unknown }) {
    const qty = int(body.qty ?? 1, 1, 20, 'Cantidad');
    const lootCase = body.key ? null : caseById(body.caseId);
    const thing = lootCase ? `case:${lootCase.id}` : 'key';
    if (!this.loot.buySupplies(user.id, [[thing, qty]], (lootCase?.price ?? KEY_PRICE) * qty)) throw new DomainError('No tienes suficientes ZorraCoins');
    return this.state(user);
  }

  buyPack(user: Player, packId: unknown) {
    const pack = packOffers(Date.now()).find((p) => p.id === packId);
    if (!pack) throw new DomainError('Ese combo no existe');
    const supplies: [string, number][] = [...Object.entries(pack.cases).map(([id, n]): [string, number] => [`case:${id}`, n]), ['key', pack.keys]];
    if (!this.loot.buySupplies(user.id, supplies, pack.price)) throw new DomainError('No tienes suficientes ZorraCoins');
    return this.state(user);
  }

  open(user: Player, caseId: unknown) {
    const lootCase = caseById(caseId);
    const item = {
      id: randomUUID(),
      skinId: rollSkin(lootCase.id, this.random).id,
      wear: Math.round(this.random() * 10000) / 10000,
      seed: Math.floor(this.random() * 1_000_000),
    };
    if (!this.loot.openCase(user.id, lootCase.id, item)) throw new DomainError('Necesitas una caja y una llave');
    return { item, state: this.state(user) };
  }

  claimKit(user: Player) {
    const item = {
      id: randomUUID(),
      skinId: rollKitSkin(this.random).id,
      wear: Math.round(this.random() * 10000) / 10000,
      seed: Math.floor(this.random() * 1_000_000),
    };
    if (!this.loot.claimKit(user.id, item, KIT_SUPPLIES)) throw new DomainError('Ya reclamaste tu kit inicial');
    return { item, state: this.state(user) };
  }

  equip(user: Player, itemId: unknown) {
    if (itemId !== null && typeof itemId !== 'string') throw new DomainError('Objeto inválido');
    if (!this.loot.equip(user.id, itemId)) throw new DomainError('Ese objeto no es tuyo');
    return this.state(user);
  }

  market() {
    return { listings: this.loot.listings() };
  }

  sell(user: Player, itemId: unknown, price: unknown) {
    this.loot.remember(user.id, user.username);
    if (!this.loot.list(user.id, String(itemId), int(price, 1, MAX_PRICE, 'Precio'))) throw new DomainError('No puedes vender ese objeto');
    return this.market();
  }

  cancelListing(user: Player, listingId: unknown) {
    if (!this.loot.unlist(user.id, String(listingId))) throw new DomainError('Esa publicación ya no existe');
    return this.market();
  }

  buyListing(user: Player, listingId: unknown) {
    this.loot.remember(user.id, user.username);
    const result = this.loot.buyListing(user.id, String(listingId));
    if (result === 'funds') throw new DomainError('No tienes suficientes ZorraCoins');
    if (result === 'gone') throw new DomainError('Ese objeto ya no está a la venta');
    return this.market();
  }

  tradeBoard(user: Player) {
    this.loot.remember(user.id, user.username);
    return { players: this.loot.players().filter((p) => p.id !== user.id), trades: this.loot.trades(user.id) };
  }

  inventoryOf(userId: string) {
    return { items: this.loot.items(userId) };
  }

  offer(user: Player, body: Record<string, unknown>) {
    this.loot.remember(user.id, user.username);
    const draft: TradeDraft = {
      fromId: user.id,
      toId: String(body.toId),
      giveItems: ids(body.giveItems),
      getItems: ids(body.getItems),
      giveCoins: int(body.giveCoins, 0, MAX_PRICE, 'Monedas'),
      getCoins: int(body.getCoins, 0, MAX_PRICE, 'Monedas'),
    };
    if (draft.toId === user.id) throw new DomainError('No puedes intercambiar contigo');
    if (!draft.giveItems.length && !draft.getItems.length) throw new DomainError('Elige al menos un objeto');
    if (!this.loot.createTrade(draft)) throw new DomainError('Algún objeto ya no está disponible');
    return this.tradeBoard(user);
  }

  respond(user: Player, tradeId: string, action: unknown) {
    if (action !== 'accept' && action !== 'reject' && action !== 'cancel') throw new DomainError('Acción inválida');
    const result = this.loot.respondTrade(user.id, tradeId, action as TradeAction);
    if (result === 'funds') throw new DomainError('No hay ZorraCoins suficientes para completar el intercambio');
    if (result === 'items') throw new DomainError('Algún objeto ya no está disponible');
    if (result !== 'ok') throw new DomainError('Ese intercambio ya no está disponible');
    return this.tradeBoard(user);
  }
}
