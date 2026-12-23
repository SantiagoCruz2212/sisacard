import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { PokerTable } from '@/features/room/components/poker-table';
import { Smoke } from '@/features/room/components/smoke';
import { useDeathEffects } from '@/features/room/hooks/use-death-effects';
import { useSeatTransitions } from '@/features/room/hooks/use-seat-transitions';
import type { RoomState } from '@/shared/models/realtime';
import { http } from '@/shared/lib/http';
import { playEngine } from '@/shared/lib/sound-effects';
import { useSoundStore } from '@/shared/lib/sound-store';
import type { LootItem } from '@/shared/models/loot';
import { SkinArt } from '@/shared/ui/skin-art';
import { LowPolyAvatar } from '@/shared/ui/low-poly-avatar';
import { activePlayerId, seatInfo } from '@/shared/utils/seat-info';

type Seat = RoomState['players'][number];

/** Posición (en %) de cada asiento sobre una elipse; quien mira la pantalla se sienta abajo. */
function seatPosition(index: number, total: number, meIndex: number) {
  const angle = (Math.PI / 180) * (90 + ((index - meIndex) * 360) / total);
  return { left: 50 + 41 * Math.cos(angle), top: 50 + 33 * Math.sin(angle) };
}

/** Desplazamiento (px) hacia afuera de la mesa: de ahí llegan los que entran y hacia allá se van los que salen. */
/** Arma equipada de cada jugador (colección de las cajas). */
function useEquippedSkins() {
  return useQuery({
    queryKey: ['equipped'],
    queryFn: () => http<{ equipped: Record<string, LootItem> }>('/api/games/loot/equipped').then((r) => r.equipped),
    refetchInterval: 15_000,
  }).data;
}

function outward(pos: { left: number; top: number }): CSSProperties {
  const vx = pos.left - 50;
  const vy = (pos.top - 50) * 1.6;
  const len = Math.hypot(vx, vy) || 1;
  return { ['--dx' as string]: `${(vx / len) * 150}px`, ['--dy' as string]: `${(vy / len) * 150}px` };
}

interface SeatViewProps {
  player: Seat;
  hostId: string;
  meId: string;
  size: number;
  pos: { left: number; top: number };
  label: string | null;
  dim: boolean;
  active: boolean;
  dead: boolean;
  fresh: boolean;
  motion?: 'enter' | 'leave';
  skin?: LootItem;
}

function SeatView({ player, hostId, meId, size, pos, label, dim, active, dead, fresh, motion, skin }: SeatViewProps) {
  // Al entrar camina y luego se sienta; al salir primero se para y luego camina.
  const [walking, setWalking] = useState(motion === 'enter');
  useEffect(() => {
    setWalking(motion === 'enter');
    if (!motion) return;
    const timer = setTimeout(() => setWalking(motion === 'leave'), motion === 'enter' ? 850 : 500);
    return () => clearTimeout(timer);
  }, [motion]);
  // El helicóptero y la moto suenan mientras entran o salen.
  const muted = useSoundStore((s) => s.muted);
  const vehicle = player.avatar.sex === 'nonbinary' ? player.avatar.vehicle : null;
  useEffect(() => {
    if (walking && vehicle && !muted) playEngine(vehicle, 0.9);
  }, [walking, vehicle, muted]);
  const seated = !motion ? true : motion === 'enter' && !walking;

  return (
    <div
      className={`absolute z-10 -translate-x-1/2 -translate-y-1/2 transition-[left,top] duration-700 ease-in-out ${motion === 'leave' ? 'pointer-events-none z-0' : ''}`}
      style={{ left: `${pos.left}%`, top: `${pos.top}%` }}
    >
      <div
        className={`flex flex-col items-center ${dim ? 'opacity-45' : ''} ${motion === 'enter' ? 'seat-enter' : ''} ${motion === 'leave' ? 'seat-leave' : ''}`}
        style={motion ? outward(pos) : undefined}
      >
        {active && <span className="absolute -top-3 z-10 animate-bounce text-lg">🔔</span>}
        <div className={`relative rounded-xl p-0.5 ${active ? 'bg-primary/30 ring-2 ring-primary' : ''} ${fresh ? 'animate-[recoil_0.45s_ease-in-out]' : ''}`}>
          <LowPolyAvatar
            avatar={player.avatar}
            size={size * 1.2}
            label={player.username}
            motion="idle"
            walking={walking}
            framing="seat"
            seated={seated}
            empty={dead}
            facing={walking ? (motion === 'enter' ? 1 : -1) * (pos.left > 50 ? -1.5 : 1.5) : ((50 - pos.left) / 50) * 0.9}
          />
          {skin && !dead && <SkinArt skinId={skin.skinId} wear={skin.wear} seed={skin.seed} className="absolute -right-4 bottom-1 w-10 drop-shadow" />}
        </div>
        <div className="-mt-1 flex items-center gap-1 whitespace-nowrap rounded-full border border-line bg-card px-2 py-0.5 text-xs">
          {player.id === hostId && <span>👑</span>}
          <span className={`${player.id === meId ? 'font-semibold text-good' : ''} ${player.connected ? '' : 'line-through'}`}>{player.username}</span>
          {label && <span className="text-primary">{label}</span>}
        </div>
      </div>
    </div>
  );
}

/** Quien pierde o muere cae sobre la mesa, delante de su silla vacía. */
function Corpse({ player, pos, size, fresh }: { player: Seat; pos: { left: number; top: number }; size: number; fresh: boolean }) {
  const onTable = { left: pos.left + (50 - pos.left) * 0.42, top: pos.top + (50 - pos.top) * 0.5 };
  return (
    <div className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2" style={{ left: `${onTable.left}%`, top: `${onTable.top}%` }}>
      <div className={`relative ${fresh ? 'corpse-fall' : ''}`} style={outward(pos)}>
        <Smoke fresh={fresh} />
        <LowPolyAvatar avatar={player.avatar} size={size * 1.55} label={`${player.username} 💀`} framing="corpse" facing={pos.left > 50 ? -1.35 : 1.35} />
      </div>
    </div>
  );
}

export function TableScene({ room, meId }: { room: RoomState; meId: string }) {
  const { t } = useTranslation();
  const total = room.players.length;
  const meIndex = Math.max(
    0,
    room.players.findIndex((p) => p.id === meId),
  );
  const activeId = activePlayerId(room.play);
  const skins = useEquippedSkins();
  const { dead, fresh } = useDeathEffects(room);
  const { entering, ghosts } = useSeatTransitions(room.id, room.players, meId);
  const avatarSize = total > 8 ? 58 : total > 5 ? 68 : 80;

  return (
    <div>
      <div className="relative mx-auto mt-5 aspect-[100/58] w-full max-w-[620px]">
        <PokerTable />

        {room.players.map((p, i) => {
          const info = seatInfo(room.play, p.id);
          return (
            <SeatView
              key={p.id}
              player={p}
              hostId={room.hostId}
              meId={meId}
              size={avatarSize}
              pos={seatPosition(i, total, meIndex)}
              label={info.label}
              dim={info.dim}
              active={p.id === activeId}
              dead={dead.has(p.id)}
              fresh={fresh.has(p.id)}
              motion={entering.has(p.id) ? 'enter' : undefined}
              skin={skins?.[p.id]}
            />
          );
        })}

        {room.players.map((p, i) =>
          dead.has(p.id) ? <Corpse key={`corpse-${p.id}`} player={p} pos={seatPosition(i, total, meIndex)} size={avatarSize} fresh={fresh.has(p.id)} /> : null,
        )}

        {/* quienes acaban de irse: salen caminando de la mesa */}
        {ghosts.map((g) => (
          <SeatView
            key={g.key}
            player={g.player}
            hostId=""
            meId={meId}
            size={avatarSize}
            pos={seatPosition(g.index, g.total, g.meIndex)}
            label={null}
            dim={false}
            active={false}
            dead={false}
            fresh={false}
            motion="leave"
          />
        ))}
      </div>

      {room.spectators.length > 0 && (
        <p className="mt-1 text-center text-xs text-muted">
          {t('room.spectators', { names: room.spectators.map((s) => s.username).join(', ') })}
        </p>
      )}
    </div>
  );
}
