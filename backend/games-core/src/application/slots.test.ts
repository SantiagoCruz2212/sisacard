import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { multiplierOf, WEIGHTS, type SlotSymbol } from '../domain/slots.js';
import { SqliteWalletRepository } from '../infrastructure/sqlite-wallet-repository.js';
import { SpinSlots } from './use-cases.js';

const wallet = () => new SqliteWalletRepository(join(mkdtempSync(join(tmpdir(), 'slots-')), 'games.db'));

describe('tragaperras', () => {
  it('la casa gana a la larga, pero devuelve más del 90 %', () => {
    const symbols = Object.keys(WEIGHTS) as SlotSymbol[];
    const total = symbols.reduce((s, x) => s + WEIGHTS[x], 0);
    let back = 0;
    for (const a of symbols) for (const b of symbols) for (const c of symbols) back += (WEIGHTS[a] * WEIGHTS[b] * WEIGHTS[c] * multiplierOf([a, b, c])) / total ** 3;
    expect(back).toBeGreaterThan(0.9);
    expect(back).toBeLessThan(1);
  });

  it('cobra la apuesta, paga el premio y no deja apostar sin saldo', () => {
    const w = wallet();
    w.credit('a', 20);
    const mixed = [0, 0.5, 0.9]; // cereza, limón, siete: no paga
    expect(new SpinSlots(w, () => mixed.shift()!).execute('a', 10)).toMatchObject({ payout: 0, coins: 10 });
    expect(new SpinSlots(w, () => 0).execute('a', 10)).toMatchObject({ payout: 80, coins: 80 });
    expect(() => new SpinSlots(w).execute('a', 7)).toThrow('Apuesta');
    expect(() => new SpinSlots(w).execute('b', 5)).toThrow('ZorraCoins');
    expect(w.balance('a')).toBe(80);
  });
});
