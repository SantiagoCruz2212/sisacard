import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { spinSlots } from '@/features/slots/apis/slots-api';
import { SLOT_BETS, type SlotSymbol } from '@/features/slots/models/slots';
import { useShopState } from '@/shared/hooks/use-shop-state';
import { playBell } from '@/shared/lib/sound-effects';
import { useSoundStore } from '@/shared/lib/sound-store';

const STOP_MS = 1500; // cuando frena el último rodillo

export function useSlots() {
  const client = useQueryClient();
  const { shop, userId } = useShopState();
  const [bet, setBet] = useState(SLOT_BETS[0] as number);
  const [reels, setReels] = useState<SlotSymbol[]>(['fox', 'fox', 'fox']);
  const [spinning, setSpinning] = useState(false);
  const [spins, setSpins] = useState(0);
  const [result, setResult] = useState<number | null>(null);
  const [error, setError] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // El saldo se actualiza cuando paran los rodillos, para no destripar el premio.
  const [hold, setHold] = useState<number | null>(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const spin = async () => {
    const before = shop?.coins ?? 0;
    setSpinning(true);
    setResult(null);
    setError('');
    setHold(before - bet);
    try {
      const outcome = await spinSlots(bet);
      setReels(outcome.reels);
      setSpins((n) => n + 1);
      timer.current = setTimeout(() => {
        setSpinning(false);
        setResult(outcome.payout);
        setHold(null);
        void client.invalidateQueries({ queryKey: ['shop', userId] });
        void client.invalidateQueries({ queryKey: ['loot'] });
        if (outcome.payout > bet && !useSoundStore.getState().muted) playBell();
      }, STOP_MS);
    } catch (e) {
      setSpinning(false);
      setHold(null);
      setError((e as Error).message);
    }
  };

  return { coins: hold ?? shop?.coins ?? 0, bet, setBet, reels, spinning, result, spins, spin, error };
}
