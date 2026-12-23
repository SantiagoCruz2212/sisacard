import type { SlotSymbol } from '@/features/slots/models/slots';
import { http } from '@/shared/lib/http';

export const spinSlots = (bet: number) =>
  http<{ reels: SlotSymbol[]; payout: number; coins: number }>('/api/games/slots/spin', { body: { bet } });
