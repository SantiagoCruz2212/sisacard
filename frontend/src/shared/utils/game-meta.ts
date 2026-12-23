import { Crosshair, Globe, Layers, Rocket, Spade, VenetianMask, type LucideIcon } from 'lucide-react';
import type { GameId } from '@/shared/models/realtime';

export const GAME_ICON: Record<GameId, LucideIcon> = { impostor: VenetianMask, uno: Layers, blackjack: Spade, roulette: Crosshair, amongus: Rocket, conquest: Globe };
