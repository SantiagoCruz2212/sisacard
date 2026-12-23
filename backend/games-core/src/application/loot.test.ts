import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { rollSkin, SKINS } from '../domain/loot.js';
import { SqliteLootRepository } from '../infrastructure/sqlite-loot-repository.js';
import { SqliteWalletRepository } from '../infrastructure/sqlite-wallet-repository.js';
import { LootService } from './loot-use-cases.js';

const ana = { id: 'a', username: 'Ana' };
const beto = { id: 'b', username: 'Beto' };

function setup() {
  const file = join(mkdtempSync(join(tmpdir(), 'loot-')), 'games.db');
  const wallet = new SqliteWalletRepository(file);
  const service = new LootService(new SqliteLootRepository(file), wallet);
  wallet.credit('a', 200);
  wallet.credit('b', 200);
  const openOne = (user: typeof ana) => {
    service.buy(user, { caseId: 'office' });
    service.buy(user, { key: true });
    return service.open(user, 'office').item;
  };
  return { service, wallet, openOne };
}

describe('cajas y mercado', () => {
  it('la rareza sale según el número aleatorio', () => {
    expect(rollSkin('office', () => 0).rarity).toBe('common');
    expect(rollSkin('office', () => 0.999).rarity).toBe('mythic');
    expect(SKINS.every((s) => rollSkin(s.caseId, Math.random).caseId === s.caseId)).toBe(true);
  });

  it('el kit inicial es gratis y solo se entrega una vez por cuenta', () => {
    const { service, wallet } = setup();
    const first = service.claimKit(ana);
    expect(first.state.kitClaimed).toBe(true);
    expect(first.state.items).toHaveLength(1);
    expect(first.state.holdings).toEqual({ keys: 1, cases: { office: 1 } });
    expect(() => service.claimKit(ana)).toThrow('Ya reclamaste');
    expect(service.state(ana).items).toHaveLength(1);
    expect(wallet.balance('a')).toBe(200);
  });

  it('abrir gasta caja y llave; sin ellas no se abre ni se cobra', () => {
    const { service, wallet, openOne } = setup();
    openOne(ana);
    expect(wallet.balance('a')).toBe(170);
    expect(() => service.open(ana, 'office')).toThrow();
    service.buy(ana, { caseId: 'office' });
    expect(() => service.open(ana, 'office')).toThrow();
    expect(service.state(ana).holdings.cases.office).toBe(1); // la caja no se pierde si falta la llave
  });

  it('vender mueve objeto y monedas una sola vez', () => {
    const { service, wallet, openOne } = setup();
    const item = openOne(ana);
    const listing = service.sell(ana, item.id, 50).listings[0]!;
    expect(() => service.sell(ana, item.id, 1)).toThrow();
    service.buyListing(beto, listing.id);
    expect(wallet.balance('a')).toBe(220);
    expect(wallet.balance('b')).toBe(150);
    expect(service.state(beto).items.map((i) => i.id)).toEqual([item.id]);
    expect(() => service.buyListing(beto, listing.id)).toThrow();
  });

  it('el intercambio es todo o nada y solo lo acepta quien lo recibe', () => {
    const { service, wallet, openOne } = setup();
    const mine = openOne(ana);
    const theirs = openOne(beto);
    const trade = service.offer(ana, { toId: 'b', giveItems: [mine.id], getItems: [theirs.id], giveCoins: 10, getCoins: 0 }).trades[0]!;
    expect(() => service.respond(ana, trade.id, 'accept')).toThrow();
    service.respond(beto, trade.id, 'accept');
    expect(service.state(ana).items.map((i) => i.id)).toEqual([theirs.id]);
    expect(wallet.balance('b')).toBe(180);

    const again = service.offer(ana, { toId: 'b', giveItems: [theirs.id], getItems: [], giveCoins: 9999, getCoins: 0 }).trades[0]!;
    expect(() => service.respond(beto, again.id, 'accept')).toThrow('ZorraCoins');
    expect(service.state(ana).items.map((i) => i.id)).toEqual([theirs.id]);
  });
});
