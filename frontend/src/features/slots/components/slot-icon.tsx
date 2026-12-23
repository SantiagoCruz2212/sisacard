import { Bell, Cherry, Citrus, Star } from 'lucide-react';
import type { SlotSymbol } from '@/features/slots/models/slots';
import { ZorraCoin } from '@/shared/ui/coins';

export function SlotIcon({ symbol, size }: { symbol: SlotSymbol; size: number }) {
  if (symbol === 'fox') return <ZorraCoin size={size} />;
  if (symbol === 'seven')
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" role="img" aria-label="7">
        <path d="M4 3 H20 V7 L12 21 H7 L15 7 H4 Z" fill="#e5484d" />
      </svg>
    );
  const Icon = { cherry: Cherry, lemon: Citrus, bell: Bell, star: Star }[symbol];
  const color = { cherry: '#e5484d', lemon: '#d9b016', bell: '#f28c28', star: '#8b5cf6' }[symbol];
  return <Icon size={size} color={color} strokeWidth={2.2} aria-label={symbol} />;
}
