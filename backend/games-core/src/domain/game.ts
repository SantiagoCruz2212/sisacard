import type { Player, Scheduler } from './shared.js';

export type GameId = 'impostor' | 'uno' | 'blackjack' | 'roulette' | 'amongus' | 'conquest';

/** Posición final de un jugador. Los empates comparten posición (1, 1, 3…). */
export interface PlayerResult {
  userId: string;
  place: number;
  /** Contadores específicos del juego que se suman a las estadísticas (p. ej. impostor_wins). */
  extraStats: string[];
}

export interface GameOutcome {
  results: PlayerResult[];
}

export interface GameAction {
  type?: unknown;
  text?: unknown;
  target?: unknown;
  cardId?: unknown;
  color?: unknown;
  uno?: unknown;
  /** UNO: número elegido para la carta #. */
  number?: unknown;
  /** UNO: cartas elegidas para descartar (/2 y -1). */
  cardIds?: unknown;
  /** Conquista: territorios de origen y destino, y atacar hasta ganar o quedarse sin tropas. */
  from?: unknown;
  to?: unknown;
  all?: unknown;
  /** Dirección de movimiento (-1..1) para los juegos en tiempo real. */
  dx?: unknown;
  dy?: unknown;
}

export interface MatchContext {
  isOnline: (userId: string) => boolean;
  scheduler: Scheduler;
  /** 1 = tiempos normales; menor = más rápido (pruebas). */
  speed: number;
  /** El estado cambió (acción o temporizador): hay que notificar a los jugadores. */
  onChange: () => void;
  onFinished: (outcome: GameOutcome) => void;
  random?: () => number;
}

/** Contrato que cumple cada juego. La sala solo conoce esta interfaz. */
export interface GameMatch {
  start(): void;
  destroy(): void;
  action(userId: string, action: GameAction): void;
  presenceChanged(): void;
  playerLeft(userId: string): void;
  isFinished(): boolean;
  view(userId: string): { type: GameId };
  /** Solo los juegos que se pueden pausar y retomar. */
  serialize?(): unknown;
}

export interface GameDefinition {
  id: GameId;
  minPlayers: number;
  maxPlayers: number;
  /** Opciones que el anfitrión puede cambiar antes de empezar (reglas de la casa, etc.). */
  defaultSettings?: () => GameSettings;
  /** Valida y normaliza lo que manda el cliente. */
  parseSettings?: (raw: unknown) => GameSettings;
  create(players: Player[], ctx: MatchContext, settings?: GameSettings): GameMatch;
  /** Reconstruye una partida guardada. */
  restore?(players: Player[], ctx: MatchContext, state: unknown): GameMatch;
}

export type GameSettings = Record<string, unknown>;
