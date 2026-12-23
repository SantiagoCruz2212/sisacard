import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { Listing, LootRepository, TradeAction, TradeDraft, TradeOffer, TradeResult } from '../application/loot-ports.js';
import type { LootItem } from '../domain/loot.js';

interface ItemRow {
  id: string;
  skin_id: string;
  wear: number;
  seed: number;
}
interface TradeRow {
  id: string;
  from_id: string;
  to_id: string;
  give_items: string;
  get_items: string;
  give_coins: number;
  get_coins: number;
  from_name: string | null;
  to_name: string | null;
}

const toItem = (r: ItemRow): LootItem => ({ id: r.id, skinId: r.skin_id, wear: r.wear, seed: r.seed });

/** Inventario y mercado en games_db (comparte base con las monedas para que cada compra sea atómica). */
export class SqliteLootRepository implements LootRepository {
  private db: DatabaseSync;

  constructor(file: string) {
    mkdirSync(dirname(file), { recursive: true });
    this.db = new DatabaseSync(file);
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS wallets (user_id TEXT PRIMARY KEY, coins INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE IF NOT EXISTS loot_players (user_id TEXT PRIMARY KEY, username TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS loot_supplies (user_id TEXT NOT NULL, thing TEXT NOT NULL, qty INTEGER NOT NULL, PRIMARY KEY (user_id, thing));
      CREATE TABLE IF NOT EXISTS loot_items (id TEXT PRIMARY KEY, owner_id TEXT NOT NULL, skin_id TEXT NOT NULL, wear REAL NOT NULL, seed INTEGER NOT NULL, created_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS loot_kits (user_id TEXT PRIMARY KEY, claimed_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS loot_equipped (user_id TEXT PRIMARY KEY, item_id TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS loot_listings (id TEXT PRIMARY KEY, item_id TEXT NOT NULL UNIQUE, seller_id TEXT NOT NULL, price INTEGER NOT NULL, created_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS loot_trades (id TEXT PRIMARY KEY, from_id TEXT NOT NULL, to_id TEXT NOT NULL, give_items TEXT NOT NULL, get_items TEXT NOT NULL, give_coins INTEGER NOT NULL, get_coins INTEGER NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL);
    `);
  }

  /** Ejecuta en una transacción; si el resultado no es el esperado, no queda ningún cambio a medias. */
  private atomic<T>(work: () => T, ok: (result: T) => boolean): T {
    this.db.exec('BEGIN');
    try {
      const result = work();
      this.db.exec(ok(result) ? 'COMMIT' : 'ROLLBACK');
      return result;
    } catch (e) {
      this.db.exec('ROLLBACK');
      throw e;
    }
  }

  private pay(userId: string, amount: number) {
    if (amount === 0) return true;
    return Number(this.db.prepare('UPDATE wallets SET coins = coins - ? WHERE user_id = ? AND coins >= ?').run(amount, userId, amount).changes) > 0;
  }

  private credit(userId: string, amount: number) {
    if (amount === 0) return;
    this.db.prepare('INSERT INTO wallets (user_id, coins) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET coins = coins + excluded.coins').run(userId, amount);
  }

  private consume(userId: string, thing: string) {
    return Number(this.db.prepare('UPDATE loot_supplies SET qty = qty - 1 WHERE user_id = ? AND thing = ? AND qty > 0').run(userId, thing).changes) > 0;
  }

  /** Objeto del dueño que no está publicado en el mercado. */
  private isFree(userId: string, itemId: string) {
    return Boolean(
      this.db
        .prepare('SELECT 1 FROM loot_items i WHERE i.id = ? AND i.owner_id = ? AND NOT EXISTS (SELECT 1 FROM loot_listings l WHERE l.item_id = i.id)')
        .get(itemId, userId),
    );
  }

  private move(itemId: string, toId: string) {
    this.db.prepare('UPDATE loot_items SET owner_id = ? WHERE id = ?').run(toId, itemId);
    this.db.prepare('DELETE FROM loot_equipped WHERE item_id = ?').run(itemId);
    this.db.prepare('DELETE FROM loot_listings WHERE item_id = ?').run(itemId);
  }

  remember(userId: string, username: string) {
    this.db.prepare('INSERT INTO loot_players (user_id, username) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET username = excluded.username').run(userId, username);
  }

  players() {
    const rows = this.db.prepare('SELECT user_id, username FROM loot_players ORDER BY username').all() as { user_id: string; username: string }[];
    return rows.map((r) => ({ id: r.user_id, username: r.username }));
  }

  holdings(userId: string) {
    const rows = this.db.prepare('SELECT thing, qty FROM loot_supplies WHERE user_id = ?').all(userId) as { thing: string; qty: number }[];
    const cases: Record<string, number> = {};
    let keys = 0;
    for (const r of rows) {
      if (r.thing === 'key') keys = r.qty;
      else cases[r.thing.replace('case:', '')] = r.qty;
    }
    return { keys, cases };
  }

  buySupplies(userId: string, supplies: [string, number][], cost: number) {
    return this.atomic(
      () => {
        if (!this.pay(userId, cost)) return false;
        this.addSupplies(userId, supplies);
        return true;
      },
      (done) => done,
    );
  }

  private addItem(userId: string, item: LootItem) {
    this.db
      .prepare('INSERT INTO loot_items (id, owner_id, skin_id, wear, seed, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(item.id, userId, item.skinId, item.wear, item.seed, new Date().toISOString());
  }

  private addSupplies(userId: string, supplies: [string, number][]) {
    const add = this.db.prepare('INSERT INTO loot_supplies (user_id, thing, qty) VALUES (?, ?, ?) ON CONFLICT(user_id, thing) DO UPDATE SET qty = qty + excluded.qty');
    for (const [thing, qty] of supplies) add.run(userId, thing, qty);
  }

  kitClaimed(userId: string) {
    return Boolean(this.db.prepare('SELECT 1 FROM loot_kits WHERE user_id = ?').get(userId));
  }

  claimKit(userId: string, item: LootItem, supplies: [string, number][]) {
    return this.atomic(
      () => {
        const claim = this.db.prepare('INSERT OR IGNORE INTO loot_kits (user_id, claimed_at) VALUES (?, ?)').run(userId, new Date().toISOString());
        if (!Number(claim.changes)) return false;
        this.addItem(userId, item);
        this.addSupplies(userId, supplies);
        return true;
      },
      (done) => done,
    );
  }

  openCase(userId: string, caseId: string, item: LootItem) {
    return this.atomic(
      () => {
        if (!this.consume(userId, `case:${caseId}`) || !this.consume(userId, 'key')) return false;
        this.addItem(userId, item);
        return true;
      },
      (done) => done,
    );
  }

  items(userId: string) {
    const rows = this.db
      .prepare('SELECT i.*, EXISTS (SELECT 1 FROM loot_listings l WHERE l.item_id = i.id) AS listed FROM loot_items i WHERE owner_id = ? ORDER BY created_at DESC')
      .all(userId) as unknown as (ItemRow & { listed: number })[];
    return rows.map((r) => ({ ...toItem(r), listed: r.listed === 1 }));
  }

  equip(userId: string, itemId: string | null) {
    if (itemId === null) {
      this.db.prepare('DELETE FROM loot_equipped WHERE user_id = ?').run(userId);
      return true;
    }
    if (!this.db.prepare('SELECT 1 FROM loot_items WHERE id = ? AND owner_id = ?').get(itemId, userId)) return false;
    this.db.prepare('INSERT INTO loot_equipped (user_id, item_id) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET item_id = excluded.item_id').run(userId, itemId);
    return true;
  }

  equipped() {
    const rows = this.db.prepare('SELECT e.user_id, i.* FROM loot_equipped e JOIN loot_items i ON i.id = e.item_id').all() as unknown as (ItemRow & { user_id: string })[];
    return Object.fromEntries(rows.map((r) => [r.user_id, toItem(r)]));
  }

  list(userId: string, itemId: string, price: number) {
    if (!this.isFree(userId, itemId)) return false;
    this.db.prepare('INSERT INTO loot_listings (id, item_id, seller_id, price, created_at) VALUES (?, ?, ?, ?, ?)').run(randomUUID(), itemId, userId, price, new Date().toISOString());
    return true;
  }

  unlist(userId: string, listingId: string) {
    return Number(this.db.prepare('DELETE FROM loot_listings WHERE id = ? AND seller_id = ?').run(listingId, userId).changes) > 0;
  }

  listings(): Listing[] {
    const rows = this.db
      .prepare(
        `SELECT l.id AS listing_id, l.seller_id, l.price, p.username, i.id, i.skin_id, i.wear, i.seed
         FROM loot_listings l JOIN loot_items i ON i.id = l.item_id LEFT JOIN loot_players p ON p.user_id = l.seller_id
         ORDER BY l.created_at DESC`,
      )
      .all() as unknown as (ItemRow & { listing_id: string; seller_id: string; price: number; username: string | null })[];
    return rows.map((r) => ({ id: r.listing_id, sellerId: r.seller_id, seller: r.username ?? '?', price: r.price, item: toItem(r) }));
  }

  buyListing(buyerId: string, listingId: string) {
    return this.atomic<'ok' | 'gone' | 'funds'>(
      () => {
        const l = this.db.prepare('SELECT item_id, seller_id, price FROM loot_listings WHERE id = ?').get(listingId) as
          | { item_id: string; seller_id: string; price: number }
          | undefined;
        if (!l || l.seller_id === buyerId) return 'gone';
        if (!this.pay(buyerId, l.price)) return 'funds';
        this.credit(l.seller_id, l.price);
        this.move(l.item_id, buyerId);
        return 'ok';
      },
      (r) => r === 'ok',
    );
  }

  createTrade(d: TradeDraft) {
    const known = this.db.prepare('SELECT 1 FROM loot_players WHERE user_id = ?').get(d.toId);
    if (!known || !d.giveItems.every((i) => this.isFree(d.fromId, i)) || !d.getItems.every((i) => this.isFree(d.toId, i))) return false;
    this.db
      .prepare("INSERT INTO loot_trades (id, from_id, to_id, give_items, get_items, give_coins, get_coins, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?)")
      .run(randomUUID(), d.fromId, d.toId, JSON.stringify(d.giveItems), JSON.stringify(d.getItems), d.giveCoins, d.getCoins, new Date().toISOString());
    return true;
  }

  trades(userId: string): TradeOffer[] {
    const rows = this.db
      .prepare(
        `SELECT t.*, a.username AS from_name, b.username AS to_name FROM loot_trades t
         LEFT JOIN loot_players a ON a.user_id = t.from_id LEFT JOIN loot_players b ON b.user_id = t.to_id
         WHERE t.status = 'open' AND (t.from_id = ? OR t.to_id = ?) ORDER BY t.created_at DESC`,
      )
      .all(userId, userId) as unknown as TradeRow[];
    const item = this.db.prepare('SELECT * FROM loot_items WHERE id = ?');
    const load = (json: string) => (JSON.parse(json) as string[]).map((id) => item.get(id) as ItemRow | undefined).filter((r) => r !== undefined).map(toItem);
    return rows.map((t) => ({
      id: t.id,
      fromId: t.from_id,
      from: t.from_name ?? '?',
      toId: t.to_id,
      to: t.to_name ?? '?',
      give: load(t.give_items),
      get: load(t.get_items),
      giveCoins: t.give_coins,
      getCoins: t.get_coins,
    }));
  }

  respondTrade(userId: string, tradeId: string, action: TradeAction) {
    return this.atomic<TradeResult>(
      () => {
        const t = this.db.prepare("SELECT * FROM loot_trades WHERE id = ? AND status = 'open'").get(tradeId) as TradeRow | undefined;
        if (!t) return 'gone';
        // Quien propone solo puede cancelar; quien recibe, aceptar o rechazar.
        if (action === 'cancel' ? t.from_id !== userId : t.to_id !== userId) return 'forbidden';
        if (action === 'accept') {
          const give = JSON.parse(t.give_items) as string[];
          const get = JSON.parse(t.get_items) as string[];
          if (!give.every((i) => this.isFree(t.from_id, i)) || !get.every((i) => this.isFree(t.to_id, i))) return 'items';
          if (!this.pay(t.from_id, t.give_coins) || !this.pay(t.to_id, t.get_coins)) return 'funds';
          this.credit(t.to_id, t.give_coins);
          this.credit(t.from_id, t.get_coins);
          for (const i of give) this.move(i, t.to_id);
          for (const i of get) this.move(i, t.from_id);
        }
        this.db.prepare('UPDATE loot_trades SET status = ? WHERE id = ?').run(action, tradeId);
        return 'ok';
      },
      (r) => r === 'ok',
    );
  }
}
