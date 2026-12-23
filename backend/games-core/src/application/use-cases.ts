import type { MatchContext } from '../domain/game.js';
import { multiplierOf, SLOT_BETS, spinReels } from '../domain/slots.js';
import { COMBO_DISCOUNT, DAILY_DISCOUNT, dealEndsAt, dealIndex, discounted } from '../domain/deals.js';
import { randomBytes, randomUUID } from 'node:crypto';
import type { GameAction } from '../domain/game.js';
import { GAMES, isGameId } from '../domain/games.js';
import { Room } from '../domain/room.js';
import { createChatMessage, DomainError, type Player, type Scheduler } from '../domain/shared.js';
import { parseAvatar } from '../domain/avatar.js';
import { COMBOS, findItem, premiumItemsIn, SHOP_ITEMS } from '../domain/shop.js';
import { levelOf, PASS_ID, PASS_PRICE, PASS_TIERS, passItemId, unlockedPassItems, XP_PER_LEVEL } from '../domain/battle-pass.js';
import type {
  AvatarDirectory,
  ChatHistory,
  EventBus,
  PresenceRegistry,
  RealtimeNotifier,
  RoomRepository,
  StatsRepository,
  WalletRepository,
  SavedMatchRepository,
} from './ports.js';
import { lobbyView, roomView } from './views.js';
import type { VotePublisher } from './vote-use-cases.js';

const OFFLINE_GRACE_MS = 15_000; // margen para refrescar la página sin perder el puesto
const DEAD_ROOM_MS = 120_000;

// ---------- servicios de apoyo ----------

export class RoomPublisher {
  constructor(
    private rooms: RoomRepository,
    private presence: PresenceRegistry,
    private notifier: RealtimeNotifier,
    private avatars: AvatarDirectory,
  ) {}

  room(room: Room) {
    for (const p of room.participants) {
      this.notifier.sendRoomState(p.id, roomView(room, p.id, this.presence.isOnline, (id) => this.avatars.get(id)));
    }
  }

  lobby() {
    this.notifier.broadcastLobby(lobbyView(this.rooms.list(), this.presence.onlineUsers()));
  }
}

export class RoomCloser {
  constructor(
    private rooms: RoomRepository,
    private notifier: RealtimeNotifier,
    private publisher: RoomPublisher,
  ) {}

  close(room: Room) {
    room.close();
    for (const p of room.participants) this.notifier.sendRoomState(p.id, null);
    this.rooms.delete(room.id);
    this.publisher.lobby();
  }
}

const requireRoom = (rooms: RoomRepository, userId: string) => {
  const room = rooms.findByUserId(userId);
  if (!room) throw new DomainError('No estás en una sala');
  return room;
};

// ---------- casos de uso ----------

export class CreateRoom {
  constructor(
    private rooms: RoomRepository,
    private publisher: RoomPublisher,
  ) {}

  execute(user: Player, gameId: unknown) {
    if (!isGameId(gameId)) throw new DomainError('Juego desconocido');
    if (this.rooms.findByUserId(user.id)) throw new DomainError('Ya estás en una sala');
    let id: string;
    do id = randomBytes(2).toString('hex').toUpperCase();
    while (this.rooms.findById(id));
    const room = new Room(id, user, GAMES[gameId]);
    this.rooms.save(room);
    this.publisher.room(room);
    this.publisher.lobby();
    return { roomId: id };
  }
}

export class JoinRoom {
  constructor(
    private rooms: RoomRepository,
    private publisher: RoomPublisher,
  ) {}

  execute(user: Player, roomId: unknown) {
    const room = this.rooms.findById(String(roomId));
    if (!room) throw new DomainError('La sala ya no existe', 404);
    if (this.rooms.findByUserId(user.id)) throw new DomainError('Ya estás en una sala');
    room.join(user);
    this.rooms.save(room);
    this.publisher.room(room);
    this.publisher.lobby();
  }
}

export class LeaveRoom {
  constructor(
    private rooms: RoomRepository,
    private presence: PresenceRegistry,
    private notifier: RealtimeNotifier,
    private publisher: RoomPublisher,
    private closer: RoomCloser,
  ) {}

  execute(userId: string) {
    const room = this.rooms.findByUserId(userId);
    if (!room) return;
    room.leave(userId, this.presence.isOnline);
    this.notifier.sendRoomState(userId, null);
    if (room.players.length === 0) return this.closer.close(room);
    this.rooms.save(room);
    this.publisher.room(room);
    this.publisher.lobby();
  }
}

/** Guarda la partida de un juego pausable; al terminar, se borra. */
export function persist(saved: SavedMatchRepository, room: Room) {
  if (!room.match?.serialize || !room.seats) return;
  const id = (room.savedId ??= randomUUID());
  if (room.match.isFinished()) return saved.delete(id);
  saved.save({ id, game: room.game, players: room.seats, state: room.match.serialize(), updatedAt: new Date().toISOString() });
}

export class PauseGame {
  constructor(
    private rooms: RoomRepository,
    private saved: SavedMatchRepository,
    private closer: RoomCloser,
  ) {}

  execute(userId: string) {
    const room = requireRoom(this.rooms, userId);
    if (!room.match?.serialize || room.match.isFinished() || room.isSpectator(userId)) throw new DomainError('No hay nada que pausar');
    persist(this.saved, room);
    this.closer.close(room);
  }
}

export class ResumeGame {
  constructor(
    private rooms: RoomRepository,
    private saved: SavedMatchRepository,
    private publisher: RoomPublisher,
  ) {}

  execute(user: Player, savedId: unknown) {
    const match = this.saved.get(String(savedId));
    if (!match || !match.players.some((p) => p.id === user.id)) throw new DomainError('Esa partida no existe', 404);
    if (!isGameId(match.game)) throw new DomainError('Juego desconocido');
    if (this.rooms.findByUserId(user.id)) throw new DomainError('Ya estás en una sala');
    let room = this.rooms.list().find((r) => r.savedId === match.id);
    if (room) room.join(user);
    else {
      let id: string;
      do id = randomBytes(2).toString('hex').toUpperCase();
      while (this.rooms.findById(id));
      room = new Room(id, user, GAMES[match.game]);
      room.seats = match.players;
      room.savedId = match.id;
      room.resume = match.state;
    }
    this.rooms.save(room);
    this.publisher.room(room);
    this.publisher.lobby();
    return { roomId: room.id };
  }
}

export class SavedGames {
  constructor(
    private saved: SavedMatchRepository,
    private rooms: RoomRepository,
  ) {}

  list(userId: string) {
    return this.saved.listFor(userId).map((m) => ({
      id: m.id,
      game: m.game,
      players: m.players.map((p) => p.username),
      updatedAt: m.updatedAt,
      roomId: this.rooms.list().find((r) => r.savedId === m.id)?.id ?? null,
    }));
  }

  delete(userId: string, id: unknown) {
    const match = this.saved.get(String(id));
    if (!match || !match.players.some((p) => p.id === userId)) throw new DomainError('Esa partida no existe', 404);
    if (this.rooms.list().some((r) => r.savedId === match.id)) throw new DomainError('Hay una sala abierta con esa partida');
    this.saved.delete(match.id);
    return { games: this.list(userId) };
  }
}

export class StartGame {
  constructor(
    private rooms: RoomRepository,
    private presence: PresenceRegistry,
    private scheduler: Scheduler,
    private speed: number,
    private bus: EventBus,
    private publisher: RoomPublisher,
    private saved: SavedMatchRepository,
  ) {}

  execute(userId: string) {
    const room = requireRoom(this.rooms, userId);
    room.start(userId, this.presence.isOnline, (players) => {
      const ctx: MatchContext = {
        isOnline: this.presence.isOnline,
        scheduler: this.scheduler,
        speed: this.speed,
        onChange: () => this.publisher.room(room),
        onFinished: (outcome) =>
          this.bus.publish({
            type: 'game.finished',
            game: room.game,
            players,
            results: outcome.results,
            occurredAt: new Date().toISOString(),
          }),
      };
      return room.resume ? room.definition.restore!(players, ctx, room.resume) : room.definition.create(players, ctx, room.settings);
    });
    persist(this.saved, room);
    this.rooms.save(room);
    this.publisher.room(room);
    this.publisher.lobby();
  }
}

export class RematchRoom {
  constructor(
    private rooms: RoomRepository,
    private presence: PresenceRegistry,
    private publisher: RoomPublisher,
  ) {}

  execute(userId: string) {
    const room = requireRoom(this.rooms, userId);
    room.rematch(userId, this.presence.isOnline);
    this.publisher.room(room);
    this.publisher.lobby();
  }
}

export class UpdateRoomSettings {
  constructor(
    private rooms: RoomRepository,
    private publisher: RoomPublisher,
  ) {}

  execute(userId: string, settings: unknown) {
    const room = requireRoom(this.rooms, userId);
    room.updateSettings(userId, settings);
    this.publisher.room(room);
  }
}

export class PerformGameAction {
  constructor(
    private rooms: RoomRepository,
    private publisher: RoomPublisher,
    private saved: SavedMatchRepository,
  ) {}

  execute(userId: string, action: GameAction) {
    const room = requireRoom(this.rooms, userId);
    if (!room.match) throw new DomainError('No hay partida en curso');
    room.match.action(userId, action);
    persist(this.saved, room);
    this.publisher.room(room);
  }
}

export class SendRoomMessage {
  constructor(
    private rooms: RoomRepository,
    private scheduler: Scheduler,
    private publisher: RoomPublisher,
  ) {}

  execute(user: Player, text: unknown) {
    const room = requireRoom(this.rooms, user.id);
    room.postMessage(createChatMessage(user, text, this.scheduler.now()));
    this.publisher.room(room);
  }
}

export class SendLobbyMessage {
  constructor(
    private history: ChatHistory,
    private scheduler: Scheduler,
    private notifier: RealtimeNotifier,
  ) {}

  execute(user: Player, text: unknown) {
    const message = createChatMessage(user, text, this.scheduler.now());
    this.history.append(message);
    this.notifier.broadcastLobbyMessage(message);
  }
}

export class GetLeaderboard {
  constructor(private stats: StatsRepository) {}

  execute(game: unknown) {
    return this.stats.leaderboard(isGameId(game) ? game : undefined, 50);
  }
}

export class GetAvatar {
  constructor(private avatars: AvatarDirectory) {}

  execute(userId: string) {
    return this.avatars.get(userId);
  }
}

export class UpdateAvatar {
  constructor(
    private avatars: AvatarDirectory,
    private rooms: RoomRepository,
    private publisher: RoomPublisher,
    private wallet: WalletRepository,
  ) {}

  execute(userId: string, raw: unknown) {
    const avatar = parseAvatar(raw);
    // Los objetos de pago exigen haberlos comprado (o ya llevarlos puestos: los personajes guardados antes de la tienda siguen válidos).
    const owned = new Set([...usableItems(this.wallet, userId), ...premiumItemsIn(this.avatars.get(userId)).map((i) => i.id)]);
    const missing = premiumItemsIn(avatar).find((i) => !owned.has(i.id));
    if (missing) throw new DomainError('Ese objeto está en la tienda: cómpralo primero');
    this.avatars.set(userId, avatar);
    const room = this.rooms.findByUserId(userId);
    if (room) this.publisher.room(room); // quienes están en la mesa lo ven al instante
    return avatar;
  }
}

/** Objetos que el jugador puede llevar: lo comprado más los escalones del pase ya desbloqueados. */
function usableItems(wallet: WalletRepository, userId: string) {
  const bought = wallet.owned(userId);
  return [...bought, ...unlockedPassItems(bought.includes(PASS_ID), wallet.xp(userId))];
}

/** Precio de cada combo para este jugador: solo paga lo que le falta. */
function comboOffers(owned: string[], now: number) {
  const featured = dealIndex(now, COMBOS.length);
  return COMBOS.map((combo, i) => {
    const missing = combo.items.filter((id) => !owned.includes(id));
    const regular = missing.reduce((sum, id) => sum + (findItem(id)?.price ?? 0), 0);
    return { id: combo.id, items: combo.items, missing, regular, price: discounted(regular, i === featured ? DAILY_DISCOUNT : COMBO_DISCOUNT), featured: i === featured };
  });
}

export function shopView(wallet: WalletRepository, userId: string, now = Date.now()) {
  const bought = wallet.owned(userId);
  const xp = wallet.xp(userId);
  const level = levelOf(xp);
  const hasPass = bought.includes(PASS_ID);
  return {
    coins: wallet.balance(userId),
    owned: usableItems(wallet, userId),
    items: SHOP_ITEMS,
    combos: comboOffers(usableItems(wallet, userId), now),
    dealEndsAt: dealEndsAt(now),
    xp,
    level,
    xpPerLevel: XP_PER_LEVEL,
    pass: {
      price: PASS_PRICE,
      owned: hasPass,
      tiers: PASS_TIERS.map((t) => ({ ...t, itemId: passItemId(t), unlocked: hasPass && t.tier <= level })),
    },
  };
}

export class GetShop {
  constructor(private wallet: WalletRepository) {}

  execute(userId: string) {
    return shopView(this.wallet, userId);
  }
}

export class BuyItem {
  constructor(private wallet: WalletRepository) {}

  execute(userId: string, rawItemId: unknown) {
    const item = findItem(rawItemId);
    if (!item) throw new DomainError('Objeto desconocido');
    if (usableItems(this.wallet, userId).includes(item.id)) throw new DomainError('Ya tienes ese objeto');
    if (!this.wallet.purchase(userId, item.id, item.price)) throw new DomainError('No te alcanzan las ZorraCoins');
    return shopView(this.wallet, userId);
  }
}

export class BuyCombo {
  constructor(private wallet: WalletRepository) {}

  execute(userId: string, comboId: unknown) {
    const offer = comboOffers(usableItems(this.wallet, userId), Date.now()).find((c) => c.id === comboId);
    if (!offer) throw new DomainError('Combo desconocido');
    if (!offer.missing.length) throw new DomainError('Ya tienes todo este combo');
    if (!this.wallet.purchaseMany(userId, offer.missing, offer.price)) throw new DomainError('No te alcanzan las ZorraCoins');
    return shopView(this.wallet, userId);
  }
}

export class SpinSlots {
  constructor(
    private wallet: WalletRepository,
    private random: () => number = Math.random,
  ) {}

  execute(userId: string, bet: unknown) {
    if (!SLOT_BETS.includes(bet as (typeof SLOT_BETS)[number])) throw new DomainError('Apuesta no válida');
    const stake = bet as number;
    const reels = spinReels(this.random);
    const payout = stake * multiplierOf(reels);
    if (!this.wallet.settle(userId, stake, payout)) throw new DomainError('No te alcanzan las ZorraCoins');
    return { reels, payout, coins: this.wallet.balance(userId) };
  }
}

export class GetPlayerStats {
  constructor(private stats: StatsRepository) {}

  execute(userId: string) {
    return this.stats.findByUser(userId);
  }
}

/** Conexión y desconexión de jugadores (varias pestañas por usuario, margen al refrescar, salas abandonadas). */
export class HandlePresence {
  private graceTimers = new Map<string, () => void>();
  private deadRoomTimers = new Map<string, () => void>();

  constructor(
    private presence: PresenceRegistry,
    private rooms: RoomRepository,
    private notifier: RealtimeNotifier,
    private history: ChatHistory,
    private publisher: RoomPublisher,
    private closer: RoomCloser,
    private leaveRoom: LeaveRoom,
    private scheduler: Scheduler,
    private votePublisher: VotePublisher,
  ) {}

  connected(user: Player, socketId: string) {
    this.presence.connect(user, socketId);
    this.graceTimers.get(user.id)?.();
    this.graceTimers.delete(user.id);
    this.notifier.sendLobbyHistory(user.id, this.history.recent());
    this.votePublisher.to(user.id);
    const room = this.rooms.findByUserId(user.id);
    if (room) {
      this.deadRoomTimers.get(room.id)?.();
      this.deadRoomTimers.delete(room.id);
      room.match?.presenceChanged();
      this.publisher.room(room);
    } else {
      this.notifier.sendRoomState(user.id, null);
    }
    this.publisher.lobby();
  }

  disconnected(user: Player, socketId: string) {
    if (!this.presence.disconnect(user.id, socketId)) return;
    this.publisher.lobby();
    const room = this.rooms.findByUserId(user.id);
    if (!room) return;
    // Los espectadores y la sala de espera se vacían tras un margen; en partida, los jugadores conservan su puesto.
    if (room.status === 'waiting' || room.isSpectator(user.id)) {
      this.graceTimers.set(
        user.id,
        this.scheduler.after(OFFLINE_GRACE_MS, () => {
          if (!this.presence.isOnline(user.id)) this.leaveRoom.execute(user.id);
        }),
      );
    } else {
      room.match?.presenceChanged();
    }
    this.publisher.room(room);
    if (room.players.every((p) => !this.presence.isOnline(p.id))) {
      this.deadRoomTimers.set(
        room.id,
        this.scheduler.after(DEAD_ROOM_MS, () => {
          if (this.rooms.findById(room.id)) this.closer.close(room);
        }),
      );
    }
  }
}

export class BuyBattlePass {
  constructor(private wallet: WalletRepository) {}

  execute(userId: string) {
    if (this.wallet.owned(userId).includes(PASS_ID)) throw new DomainError('Ya tienes el pase de batalla');
    if (!this.wallet.purchase(userId, PASS_ID, PASS_PRICE)) throw new DomainError('No te alcanzan las ZorraCoins');
    return shopView(this.wallet, userId);
  }
}
