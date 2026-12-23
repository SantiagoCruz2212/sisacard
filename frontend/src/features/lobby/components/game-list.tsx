import { useTranslation } from 'react-i18next';
import type { GameId } from '@/shared/models/realtime';
import { Button } from '@/shared/ui/button';
import { GAME_ICON } from '@/shared/utils/game-meta';

export function GameList({ onCreateRoom }: { onCreateRoom: (game: GameId) => void }) {
  const { t } = useTranslation();
  const games = [
    { id: 'impostor', name: t('lobby.impostorName'), description: t('lobby.impostorDesc') },
    { id: 'uno', name: t('lobby.unoName'), description: t('lobby.unoDesc') },
    { id: 'blackjack', name: t('lobby.blackjackName'), description: t('lobby.blackjackDesc') },
    { id: 'roulette', name: t('lobby.rouletteName'), description: t('lobby.rouletteDesc') },
    { id: 'amongus', name: t('lobby.amongusName'), description: t('lobby.amongusDesc') },
    { id: 'conquest', name: t('lobby.conquestName'), description: t('lobby.conquestDesc') },
  ] as const;
  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold">{t('lobby.games')}</h2>
      <div className="stagger divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card">
        {games.map((g) => {
          const Icon = GAME_ICON[g.id];
          return (
            <div key={g.id} className="flex items-center gap-4 px-5 py-4">
              <Icon size={22} className="shrink-0 text-primary" aria-hidden />
              <div className="min-w-0 flex-1">
                <b className="font-semibold">{g.name}</b>
                <p className="max-w-[60ch] text-sm text-muted">{g.description}</p>
              </div>
              <Button onClick={() => onCreateRoom(g.id)}>{t('lobby.createRoom')}</Button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
