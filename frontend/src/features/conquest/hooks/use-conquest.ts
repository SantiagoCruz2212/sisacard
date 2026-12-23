import { useCallback, useState } from 'react';
import { useCurrentRoom, useRealtimeCall } from '@/shared/hooks/use-realtime';
import { useSession } from '@/shared/hooks/use-session';
import { useTurnBell } from '@/shared/hooks/use-turn-bell';

export function useConquest() {
  const room = useCurrentRoom();
  const { user } = useSession();
  const call = useRealtimeCall();
  const view = room?.play?.type === 'conquest' ? room.play : null;
  const meId = user?.id ?? '';
  const myTurn = Boolean(view && view.turnId === meId);
  useTurnBell(myTurn);

  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);

  const act = useCallback(
    async (action: object) => {
      const res = await call('game:action', action);
      if (res.ok) setTo(null);
      return res;
    },
    [call],
  );

  const mySeat = view?.players.findIndex((p) => p.id === meId) ?? -1;

  /** Qué hace un clic en el mapa según la fase: colocar, elegir origen o elegir destino. */
  const select = (territory: string) => {
    if (!view || !myTurn) return;
    const mine = view.owner[territory] === mySeat;
    if (view.phase === 'reinforce') {
      if (mine) setTo(territory);
    } else if (view.phase === 'attack' || view.phase === 'fortify') {
      if (from && territory !== from && (mine || view.neighbors[from]?.includes(territory))) setTo(territory);
      else if (mine) {
        setFrom(territory === from ? null : territory);
        setTo(null);
      }
    }
  };

  // La selección deja de valer si cambió la fase o perdiste el territorio.
  const source = from && view && view.owner[from] === mySeat && myTurn ? from : null;

  return { view, meId, mySeat, myTurn, from: source, to: myTurn ? to : null, select, act };
}
