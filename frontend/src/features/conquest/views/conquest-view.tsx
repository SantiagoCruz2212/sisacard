import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { WorldMap } from '@/features/conquest/components/world-map';
import { useConquest } from '@/features/conquest/hooks/use-conquest';
import { PLAYER_COLORS, type TerritoryId } from '@/features/conquest/models/geometry';
import type { ConquestView as View } from '@/shared/models/realtime';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';

/** Selector de cantidad de ejércitos; por defecto, todos. */
function Amount({ max, min = 1, label, onConfirm }: { max: number; min?: number; label: string; onConfirm: (n: number) => void }) {
  const [value, setValue] = useState(max);
  const n = Math.min(Math.max(value, min), max);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input type="range" min={min} max={max} value={n} onChange={(e) => setValue(Number(e.target.value))} aria-label={label} className="w-40 accent-primary" />
      <b className="w-8 text-center">{n}</b>
      <Button variant="primary" onClick={() => onConfirm(n)}>
        {label}
      </Button>
    </div>
  );
}

function Controls({ game }: { game: ReturnType<typeof useConquest> & { view: View } }) {
  const { t } = useTranslation();
  const { view, mySeat, myTurn, from, to, act } = game;
  const name = (id: string) => t(`conquest.territories.${id as TerritoryId}`);
  const me = view.players[mySeat];

  if (!myTurn) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm text-muted">{t('conquest.turnOf', { name: view.players.find((p) => p.id === view.turnId)?.username })}</span>
        {view.canSkip && me && !me.out && <Button onClick={() => act({ type: 'skip' })}>{t('conquest.skip')}</Button>}
      </div>
    );
  }

  if (view.phase === 'reinforce') {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <b>{t('conquest.reinforce', { count: view.reinforcements })}</b>
        {me && me.cards >= 3 && <Button onClick={() => act({ type: 'trade' })}>{t('conquest.trade', { value: view.tradeValue })}</Button>}
        {to ? (
          <Amount key={`${to}${view.reinforcements}`} max={view.reinforcements} label={t('conquest.place', { name: name(to) })} onConfirm={(n) => act({ type: 'place', to, number: n })} />
        ) : (
          <span className="text-sm text-muted">{t('conquest.pickOwn')}</span>
        )}
      </div>
    );
  }

  if (view.phase === 'occupy' && view.occupy) {
    return <Amount min={0} max={view.occupy.max} label={t('conquest.advance', { name: name(view.occupy.to) })} onConfirm={(n) => act({ type: 'occupy', number: n })} />;
  }

  const enemy = to && view.owner[to] !== mySeat;
  const canMove = from && to && !enemy;
  return (
    <div className="flex flex-wrap items-center gap-3">
      {view.phase === 'attack' && from && to && enemy ? (
        <>
          <b>
            {name(from)} → {name(to)}
          </b>
          <Button variant="primary" disabled={(view.armies[from] ?? 0) < 2} onClick={() => act({ type: 'attack', from, to })}>
            {t('conquest.attack')}
          </Button>
          <Button disabled={(view.armies[from] ?? 0) < 2} onClick={() => act({ type: 'attack', from, to, all: true })}>
            {t('conquest.attackAll')}
          </Button>
        </>
      ) : canMove && (view.armies[from] ?? 0) > 1 ? (
        <Amount key={`${from}${to}`} max={(view.armies[from] ?? 1) - 1} label={t('conquest.fortify', { name: name(to) })} onConfirm={(n) => act({ type: 'fortify', from, to, number: n })} />
      ) : (
        <span className="text-sm text-muted">{t(from ? 'conquest.pickTarget' : view.phase === 'attack' ? 'conquest.pickAttacker' : 'conquest.pickFortify')}</span>
      )}
      {view.phase === 'attack' && <Button onClick={() => act({ type: 'endAttack' })}>{t('conquest.endAttack')}</Button>}
      <Button onClick={() => act({ type: 'endTurn' })}>{t('conquest.endTurn')}</Button>
    </div>
  );
}

export function ConquestView() {
  const { t } = useTranslation();
  const game = useConquest();
  const { view, from, to, select } = game;
  if (!view) return null;
  const username = (id: string | undefined) => view.players.find((p) => p.id === id)?.username ?? '';

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-wrap gap-2">
        {view.players.map((p, i) => (
          <li key={p.id} className={`rounded-lg border bg-card px-3 py-1.5 text-sm ${p.id === view.turnId ? 'border-primary ring-1 ring-primary' : 'border-line'} ${p.out ? 'opacity-40 line-through' : ''}`}>
            <span className="mr-1.5 inline-block size-2.5 rounded-full" style={{ background: PLAYER_COLORS[i] }} />
            <b>{p.username}</b>
            <span className="ml-2 text-muted">{t('conquest.summary', { territories: p.territories, armies: p.armies, cards: p.cards })}</span>
          </li>
        ))}
      </ul>

      <WorldMap view={view} from={from} to={to} onSelect={select} />

      <Card>
        {view.phase === 'ended' ? <p className="text-center text-xl font-semibold">{t('conquest.winner', { name: username(view.winnerId ?? undefined) })}</p> : <Controls game={{ ...game, view }} />}
        {view.dice && (
          <p className="mt-3 text-sm">
            <span className="text-muted">{t(`conquest.territories.${view.dice.from as TerritoryId}`)} → {t(`conquest.territories.${view.dice.to as TerritoryId}`)}: </span>
            <b className="text-bad">{view.dice.attacker.join(' · ')}</b> / <b className="text-primary">{view.dice.defender.join(' · ')}</b>
          </p>
        )}
      </Card>

      <ul className="text-xs text-muted">
        {[...view.log]
          .reverse()
          .slice(0, 6)
          .map((e, i) => (
            <li key={i}>
              {t(`conquest.log.${e.kind}`, {
                name: username(e.by),
                target: username(e.target),
                territory: e.territory ? t(`conquest.territories.${e.territory as TerritoryId}`) : '',
                amount: e.amount,
              })}
            </li>
          ))}
      </ul>
    </div>
  );
}
