import { describe, expect, it } from 'vitest';
import type { GameOutcome, MatchContext } from '../game.js';
import { FakeScheduler } from '../fake-scheduler.js';
import { ConquestGame, type ConquestState } from './conquest-game.js';
import { NEIGHBORS, TERRITORIES } from './world.js';

const players = [
  { id: 'a', username: 'Ana' },
  { id: 'b', username: 'Beto' },
];
let outcome: GameOutcome | null = null;
const ctx = (random = Math.random): MatchContext => ({
  isOnline: () => true,
  scheduler: new FakeScheduler(),
  speed: 1,
  onChange: () => {},
  onFinished: (o) => (outcome = o),
  random,
});

describe('conquista', () => {
  it('el mapa tiene 42 territorios y fronteras en ambos sentidos', () => {
    expect(TERRITORIES).toHaveLength(42);
    for (const t of TERRITORIES) for (const n of NEIGHBORS[t]!) expect(NEIGHBORS[n]).toContain(t);
  });

  it('reparte todo el mapa y solo deja jugar a quien tiene el turno', () => {
    const game = new ConquestGame(players, ctx());
    game.start();
    const view = game.view('a');
    expect(Object.keys(view.owner)).toHaveLength(42);
    expect(view.players.map((p) => p.armies)).toEqual([40, 40]);
    const other = players.find((p) => p.id !== view.turnId)!.id;
    expect(() => game.action(other, { type: 'endTurn' })).toThrow('turno');
  });

  it('una partida guardada se retoma igual y termina al conquistar el último territorio', () => {
    const first = new ConquestGame(players, ctx());
    first.start();
    const state: ConquestState = first.serialize();
    // Casi ganada: todo es de Ana menos Alaska, que tiene 1 ejército.
    for (const t of TERRITORIES) state.owner[t] = 0;
    state.owner.alaska = 1;
    state.armies.alaska = 1;
    state.armies.kamchatka = 5;
    state.turn = 0;
    state.phase = 'attack';

    const rolls = [0.99, 0.99, 0.99, 0]; // tres seises contra un uno
    const game = new ConquestGame(players, ctx(() => rolls.shift() ?? 0), state);
    game.start();
    expect(game.view('a').armies.kamchatka).toBe(5);
    game.action('a', { type: 'attack', from: 'kamchatka', to: 'alaska' });
    expect(game.isFinished()).toBe(true);
    expect(outcome?.results.map((r) => [r.userId, r.place])).toEqual([['a', 1], ['b', 2]]);
  });
});
