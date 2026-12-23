import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { lootApi } from '@/features/loot/apis/loot-api';
import { useSession } from '@/shared/hooks/use-session';
import { useToast } from '@/shared/hooks/use-toast';

export function useLootState() {
  const { user } = useSession();
  const query = useQuery({ queryKey: ['loot', user?.id], queryFn: lootApi.state, refetchOnMount: 'always' });
  return { state: query.data, userId: user?.id ?? '' };
}

// El mercado y los intercambios cambian por otros jugadores: se refrescan solos.
export const useMarket = () => useQuery({ queryKey: ['market'], queryFn: lootApi.market, refetchInterval: 4000 });
export const useTradeBoard = () => useQuery({ queryKey: ['trades'], queryFn: lootApi.trades, refetchInterval: 4000 });
export const useInventoryOf = (userId: string) =>
  useQuery({ queryKey: ['inventory', userId], queryFn: () => lootApi.inventoryOf(userId), enabled: Boolean(userId), refetchOnMount: 'always' });

/** Acción contra el servidor: al terminar refresca inventario, monedas y mercado; los errores salen como aviso. */
export function useLootAction<I, O>(run: (input: I) => Promise<O>) {
  const client = useQueryClient();
  const show = useToast((s) => s.show);
  return useMutation({
    mutationFn: run,
    onError: (error: Error) => show(error.message),
    onSettled: () => Promise.all(['loot', 'market', 'trades', 'inventory', 'shop', 'equipped'].map((key) => client.invalidateQueries({ queryKey: [key] }))),
  });
}
