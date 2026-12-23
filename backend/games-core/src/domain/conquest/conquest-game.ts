import type { GameAction, GameMatch, MatchContext } from '../game.js';
import { DomainError, type Player } from '../shared.js';
import { CONTINENTS, NEIGHBORS, TERRITORIES } from './world.js';

type Phase = 'reinforce' | 'attack' | 'occupy' | 'fortify' | 'ended';

interface Seat {
  id: string;
  username: string;
  out: boolean;
  cards: number;
}

export interface LogEntry {
  kind: 'turn' | 'conquer' | 'eliminated' | 'trade' | 'skip' | 'win';
  by: string;
  territory?: string;
  target?: string;
  amount?: number;
}

/** Todo el estado de la partida: es lo que se guarda al pausar. */
export interface ConquestState {
  seats: Seat[];
  turn: number;
  round: number;
  phase: Phase;
  owner: Record<string, number>;
  armies: Record<string, number>;
  reinforcements: number;
  conquered: boolean;
  occupy: { from: string; to: string; min: number } | null;
  trades: number;
  fallen: string[];
  dice: { from: string; to: string; attacker: number[]; defender: number[] } | null;
  log: LogEntry[];
}

const START_ARMIES: Record<number, number> = { 2: 40, 3: 35, 4: 30, 5: 25, 6: 20 };
const TRADE_VALUES = [4, 6, 8, 10, 12, 15];
const tradeValue = (trades: number) => TRADE_VALUES[trades] ?? 15 + (trades - 5) * 5;

export class ConquestGame implements GameMatch {
  private s: ConquestState;
  private away = new Set<string>();
  private random: () => number;

  constructor(
    players: Player[],
    private ctx: MatchContext,
    saved?: ConquestState,
  ) {
    this.random = ctx.random ?? Math.random;
    this.s = saved
      ? structuredClone(saved)
      : {
          seats: players.map((p) => ({ id: p.id, username: p.username, out: false, cards: 0 })),
          turn: 0,
          round: 1,
          phase: 'reinforce',
          owner: {},
          armies: {},
          reinforcements: 0,
          conquered: false,
          occupy: null,
          trades: 0,
          fallen: [],
          dice: null,
          log: [],
        };
  }

  private roll(n: number) {
    return Array.from({ length: n }, () => 1 + Math.floor(this.random() * 6)).sort((a, b) => b - a);
  }

  private pick<T>(list: T[]): T {
    return list[Math.floor(this.random() * list.length)] as T;
  }

  private owned(seat: number) {
    return TERRITORIES.filter((t) => this.s.owner[t] === seat);
  }

  private note(entry: Omit<LogEntry, 'by'>, by = this.s.seats[this.s.turn]!.id) {
    this.s.log = [...this.s.log, { ...entry, by }].slice(-20);
  }

  /** Reparte territorios y ejércitos al azar. Una partida restaurada no reparte nada. */
  start() {
    if (Object.keys(this.s.owner).length) return;
    const shuffled = [...TERRITORIES];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
    }
    const n = this.s.seats.length;
    shuffled.forEach((t, i) => {
      this.s.owner[t] = i % n;
      this.s.armies[t] = 1;
    });
    for (let seat = 0; seat < n; seat++) {
      const mine = this.owned(seat);
      for (let i = mine.length; i < (START_ARMIES[n] ?? 20); i++) this.s.armies[this.pick(mine)]!++;
    }
    this.s.turn = Math.floor(this.random() * n);
    this.beginTurn();
  }

  private beginTurn() {
    const mine = this.owned(this.s.turn);
    const continents = Object.values(CONTINENTS).filter((c) => c.territories.every((t) => this.s.owner[t] === this.s.turn));
    this.s.reinforcements = Math.max(3, Math.floor(mine.length / 3)) + continents.reduce((sum, c) => sum + c.bonus, 0);
    this.s.phase = 'reinforce';
    this.s.conquered = false;
    this.s.dice = null;
    this.note({ kind: 'turn', amount: this.s.reinforcements });
  }

  private endTurn() {
    const seat = this.s.seats[this.s.turn]!;
    if (this.s.conquered) seat.cards++;
    const before = this.s.turn;
    do this.s.turn = (this.s.turn + 1) % this.s.seats.length;
    while (this.s.seats[this.s.turn]!.out);
    if (this.s.turn <= before) this.s.round++;
    this.beginTurn();
  }

  private territory(value: unknown) {
    if (typeof value !== 'string' || !TERRITORIES.includes(value)) throw new DomainError('Ese territorio no existe');
    return value;
  }

  private mine(value: unknown) {
    const t = this.territory(value);
    if (this.s.owner[t] !== this.s.turn) throw new DomainError('Ese territorio no es tuyo');
    return t;
  }

  private amount(value: unknown, min: number, max: number) {
    if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) throw new DomainError('Cantidad no válida');
    return value;
  }

  private need(...phases: Phase[]) {
    if (!phases.includes(this.s.phase)) throw new DomainError('Ahora no puedes hacer eso');
  }

  action(userId: string, a: GameAction) {
    if (this.s.phase === 'ended') throw new DomainError('La partida ya terminó');
    const current = this.s.seats[this.s.turn]!;
    if (a.type === 'skip') return this.skip(userId);
    if (current.id !== userId) throw new DomainError('No es tu turno');

    switch (a.type) {
      case 'trade': {
        this.need('reinforce');
        if (current.cards < 3) throw new DomainError('Necesitas 3 cartas');
        const value = tradeValue(this.s.trades++);
        current.cards -= 3;
        this.s.reinforcements += value;
        this.note({ kind: 'trade', amount: value });
        return;
      }
      case 'place': {
        this.need('reinforce');
        const t = this.mine(a.to);
        const n = this.amount(a.number, 1, this.s.reinforcements);
        this.s.armies[t]! += n;
        this.s.reinforcements -= n;
        if (!this.s.reinforcements) this.s.phase = 'attack';
        return;
      }
      case 'attack':
        this.need('attack');
        return this.attack(a);
      case 'occupy': {
        this.need('occupy');
        const { from, to, min } = this.s.occupy!;
        this.move(from, to, this.amount(a.number, min, this.s.armies[from]! - 1));
        this.s.occupy = null;
        this.s.phase = 'attack';
        return;
      }
      case 'endAttack':
        this.need('attack');
        this.s.phase = 'fortify';
        return;
      case 'fortify': {
        this.need('attack', 'fortify');
        const from = this.mine(a.from);
        const to = this.mine(a.to);
        if (from === to || !this.connected(from, to)) throw new DomainError('No hay camino entre esos territorios');
        this.move(from, to, this.amount(a.number, 1, this.s.armies[from]! - 1));
        return this.endTurn();
      }
      case 'endTurn':
        this.need('attack', 'fortify');
        return this.endTurn();
      default:
        throw new DomainError('Jugada no válida');
    }
  }

  private move(from: string, to: string, n: number) {
    this.s.armies[from]! -= n;
    this.s.armies[to]! += n;
  }

  private attack(a: GameAction) {
    const from = this.mine(a.from);
    const to = this.territory(a.to);
    if (this.s.owner[to] === this.s.turn || !NEIGHBORS[from]!.includes(to)) throw new DomainError('No puedes atacar ese territorio');
    if (this.s.armies[from]! < 2) throw new DomainError('Necesitas al menos 2 ejércitos para atacar');

    let dice = 0;
    do {
      dice = Math.min(3, this.s.armies[from]! - 1);
      const attacker = this.roll(dice);
      const defender = this.roll(Math.min(2, this.s.armies[to]!));
      for (let i = 0; i < Math.min(attacker.length, defender.length); i++) this.s.armies[attacker[i]! > defender[i]! ? to : from]!--;
      this.s.dice = { from, to, attacker, defender };
    } while (a.all === true && this.s.armies[to]! > 0 && this.s.armies[from]! > 1);

    if (this.s.armies[to]! > 0) return;
    this.conquer(from, to, dice);
  }

  private conquer(from: string, to: string, dice: number) {
    const loser = this.s.owner[to]!;
    this.s.owner[to] = this.s.turn;
    this.s.conquered = true;
    this.note({ kind: 'conquer', territory: to, target: this.s.seats[loser]!.id });
    const max = this.s.armies[from]! - 1;
    const min = Math.min(dice, max);
    this.move(from, to, min);
    // Si queda margen, el atacante decide cuántos más avanzan.
    if (max > min) {
      this.s.occupy = { from, to, min: 0 };
      this.s.phase = 'occupy';
    }
    if (!this.owned(loser).length) this.eliminate(loser);
  }

  private eliminate(loser: number) {
    const seat = this.s.seats[loser]!;
    seat.out = true;
    this.s.seats[this.s.turn]!.cards += seat.cards;
    seat.cards = 0;
    this.s.fallen.push(seat.id);
    this.note({ kind: 'eliminated', target: seat.id });
    const alive = this.s.seats.filter((x) => !x.out);
    if (alive.length > 1) return;

    this.s.phase = 'ended';
    this.s.occupy = null;
    this.note({ kind: 'win' });
    const order = [alive[0]!.id, ...[...this.s.fallen].reverse()];
    this.ctx.onFinished({ results: order.map((userId, i) => ({ userId, place: i + 1, extraStats: [] })) });
  }

  private connected(from: string, to: string) {
    const seen = new Set([from]);
    const queue = [from];
    while (queue.length) {
      for (const next of NEIGHBORS[queue.pop()!]!) {
        if (seen.has(next) || this.s.owner[next] !== this.s.turn) continue;
        seen.add(next);
        queue.push(next);
      }
    }
    return seen.has(to);
  }

  /** Si quien juega no está, otro participante puede pasar su turno (sus refuerzos se colocan solos). */
  private skip(userId: string) {
    const current = this.s.seats[this.s.turn]!;
    if (!this.s.seats.some((x) => x.id === userId && !x.out) || current.id === userId) throw new DomainError('No puedes saltar este turno');
    if (this.ctx.isOnline(current.id) && !this.away.has(current.id)) throw new DomainError('Ese jugador está conectado');
    const mine = this.owned(this.s.turn);
    while (this.s.reinforcements > 0) {
      this.s.armies[this.pick(mine)]!++;
      this.s.reinforcements--;
    }
    this.s.occupy = null;
    this.note({ kind: 'skip' });
    this.endTurn();
  }

  presenceChanged() {
    for (const seat of this.s.seats) if (this.ctx.isOnline(seat.id)) this.away.delete(seat.id);
  }

  // Irse de la sala no elimina a nadie: sus territorios se quedan y la partida puede retomarse.
  playerLeft(userId: string) {
    this.away.add(userId);
  }

  isFinished() {
    return this.s.phase === 'ended';
  }

  destroy() {}

  serialize(): ConquestState {
    return structuredClone(this.s);
  }

  view(userId: string) {
    const s = this.s;
    const current = s.seats[s.turn]!;
    return {
      type: 'conquest' as const,
      phase: s.phase,
      round: s.round,
      turnId: s.phase === 'ended' ? null : current.id,
      canSkip: current.id !== userId && (!this.ctx.isOnline(current.id) || this.away.has(current.id)),
      players: s.seats.map((seat, i) => ({
        id: seat.id,
        username: seat.username,
        out: seat.out,
        cards: seat.cards,
        territories: this.owned(i).length,
        armies: this.owned(i).reduce((sum, t) => sum + s.armies[t]!, 0),
        connected: this.ctx.isOnline(seat.id),
      })),
      owner: s.owner,
      armies: s.armies,
      reinforcements: s.reinforcements,
      occupy: s.occupy && { ...s.occupy, max: s.armies[s.occupy.from]! - 1 },
      tradeValue: tradeValue(s.trades),
      dice: s.dice,
      log: s.log,
      neighbors: NEIGHBORS,
      winnerId: s.phase === 'ended' ? (s.seats.find((x) => !x.out)?.id ?? null) : null,
    };
  }
}
