import { Loader } from '@/shared/ui/loader';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { TableScene } from '@/features/room/components/table-scene';
import { WaitingRoom } from '@/features/room/components/waiting-room';
import { useRoom } from '@/features/room/hooks/use-room';
import { GAME_ICON } from '@/shared/utils/game-meta';
import { Button } from '@/shared/ui/button';
import { ChatBox } from '@/shared/ui/chat-box';
import { PrivacyToggle } from '@/shared/ui/privacy-toggle';
import { SoundToggle } from '@/shared/ui/sound-toggle';
import { Page, PageHeader, SplitLayout } from '@/shared/ui/page';

/**
 * Sala: cabecera, chat y estado de espera. La pantalla del juego en curso se recibe como `children`
 * (la compone la capa app, porque un feature no puede importar a otro).
 */
export function RoomView({ children, settings }: { children?: ReactNode; settings?: ReactNode }) {
  const { t } = useTranslation();
  const { room, user, isHost, isSpectator, gameEnded, leave, start, rematch, pause, sendMessage } = useRoom();
  if (!room) return <Loader />;
  const Icon = GAME_ICON[room.game];
  // Los juegos con mapa usan todo el ancho y ya muestran a los jugadores.
  const wideMap = (room.game === 'conquest' || room.game === 'amongus') && room.status === 'playing';
  const fullScreen = wideMap;

  return (
    <Page className={wideMap ? 'max-w-7xl' : ''}>
      <PageHeader
        title={
          <>
            <Icon size={22} className="text-primary" aria-hidden />
            {t('room.title', { game: t(`gameNames.${room.game}`), id: room.id })}
          </>
        }
      >
        <PrivacyToggle />
        <SoundToggle />
        {room.pausable && room.status === 'playing' && !isSpectator && !gameEnded && <Button onClick={pause}>{t('saved.pause')}</Button>}
        <Button onClick={leave}>{t('room.leave')}</Button>
      </PageHeader>
      <SplitLayout
        main={
          <>
            {!fullScreen && <TableScene room={room} meId={user?.id ?? ''} />}
            {isSpectator && <p className="rounded-lg bg-hover px-3 py-2 text-sm">{t('room.spectating')}</p>}
            {children ?? (
              <>
                {room.resuming && (
                  <p className="rounded-lg bg-hover px-3 py-2 text-sm">
                    {t('saved.resuming', { names: room.resuming.map((p) => `${p.username}${p.connected ? '' : ` (${t('saved.away')})`}`).join(', ') })}
                  </p>
                )}
                <WaitingRoom room={room} isHost={isHost} onStart={start} />
                {settings}
              </>
            )}
            {gameEnded &&
              (isHost ? (
                <Button variant="primary" onClick={rematch}>
                  {t('room.rematch')}
                </Button>
              ) : (
                <p className="text-sm text-muted">{t('room.hostCanRematch')}</p>
              ))}
          </>
        }
        side={<ChatBox title={t('chat.roomTitle')} messages={room.chat} meId={user?.id ?? ''} onSend={sendMessage} />}
      />
    </Page>
  );
}
