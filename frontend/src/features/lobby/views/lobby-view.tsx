import { SkeletonRows } from '@/shared/ui/skeleton';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { GameList } from '@/features/lobby/components/game-list';
import { OnlineUsers } from '@/features/lobby/components/online-users';
import { SavedGamesList } from '@/features/lobby/components/saved-games';
import { OpenRooms } from '@/features/lobby/components/open-rooms';
import { useLobby } from '@/features/lobby/hooks/use-lobby';
import { ChatBox } from '@/shared/ui/chat-box';
import { Page, SplitLayout } from '@/shared/ui/page';

/** El panel de votación (otro feature) llega como `children`: lo compone la capa app. */
export function LobbyView({ children }: { children?: ReactNode }) {
  const { t } = useTranslation();
  const { user, lobby, chat, createRoom, joinRoom, sendMessage } = useLobby();

  // Uno mismo siempre está en línea: lista vacía significa que el servidor aún no responde.
  const connecting = lobby.online.length === 0;

  return (
    <Page>
      <h1 className="sr-only">{t('lobby.games')}</h1>
      <SplitLayout
        main={
          <>
            {connecting && <SkeletonRows count={2} className="h-14" />}
            {lobby.rooms.length > 0 && <OpenRooms rooms={lobby.rooms} onJoin={joinRoom} />}
            <SavedGamesList />
            <GameList onCreateRoom={createRoom} />
            {children}
          </>
        }
        side={
          <div className="flex flex-col gap-4">
            {connecting ? <SkeletonRows count={3} className="h-8" /> : <OnlineUsers users={lobby.online} />}
            <ChatBox title={t('chat.lobbyTitle')} messages={chat} meId={user?.id ?? ''} onSend={sendMessage} />
          </div>
        }
      />
    </Page>
  );
}
