import { useQuery } from '@tanstack/react-query';
import { http } from '@/shared/lib/http';
import type { LootItem } from '@/shared/models/loot';

/** Objeto equipado de cada jugador (colección de las cajas). */
export function useEquippedSkins() {
  return useQuery({
    queryKey: ['equipped'],
    queryFn: () => http<{ equipped: Record<string, LootItem> }>('/api/games/loot/equipped').then((r) => r.equipped),
    refetchInterval: 15_000,
    refetchOnMount: 'always',
  }).data;
}
