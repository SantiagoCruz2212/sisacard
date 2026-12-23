import { SkeletonRows } from '@/shared/ui/skeleton';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useRealtimeCall } from '@/shared/hooks/use-realtime';
import { useSession } from '@/shared/hooks/use-session';
import { http } from '@/shared/lib/http';
import type { GameId } from '@/shared/models/realtime';
import { Button } from '@/shared/ui/button';

interface SavedGame {
  id: string;
  game: GameId;
  players: string[];
  updatedAt: string;
  roomId: string | null;
}

/** Partidas largas pausadas en las que participas: se retoman cuando quieran. */
export function SavedGamesList() {
  const { t, i18n } = useTranslation();
  const { user } = useSession();
  const call = useRealtimeCall();
  const client = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['saved', user?.id],
    queryFn: () => http<{ games: SavedGame[] }>('/api/games/saved/me').then((r) => r.games),
    refetchInterval: 5000,
    refetchOnMount: 'always',
  });
  const remove = useMutation({
    mutationFn: (id: string) => http('/api/games/saved/delete', { body: { id } }),
    onSettled: () => client.invalidateQueries({ queryKey: ['saved'] }),
  });

  if (isLoading) return <SkeletonRows count={1} className="h-16" />;
  if (!data?.length) return null;
  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold">{t('saved.title')}</h2>
      <ul className="divide-y divide-line rounded-2xl border border-line bg-card">
        {data.map((g) => (
          <li key={g.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
            <div className="min-w-0 flex-1">
              <b>{t(`gameNames.${g.game}`)}</b>
              <p className="text-sm text-muted">
                {g.players.join(', ')} · {new Date(g.updatedAt).toLocaleString(i18n.language, { dateStyle: 'medium', timeStyle: 'short' })}
              </p>
            </div>
            <Button variant="primary" onClick={() => call('room:resume', { savedId: g.id })}>
              {g.roomId ? t('lobby.join') : t('saved.resume')}
            </Button>
            {!g.roomId && (
              <Button variant="ghost" onClick={() => window.confirm(t('saved.confirmDelete')) && remove.mutate(g.id)}>
                {t('saved.delete')}
              </Button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
