import { SkeletonRows } from '@/shared/ui/skeleton';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { lootApi, type LootState, type TradeOffer } from '@/features/loot/apis/loot-api';
import { SkinCard } from '@/features/loot/components/skin-card';
import { useInventoryOf, useLootAction, useTradeBoard } from '@/features/loot/hooks/use-loot';
import type { LootItem } from '@/shared/models/loot';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Coins } from '@/shared/ui/coins';

const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

function Side({ title, items, coins, onCoins, selected, onSelect }: {
  title: string;
  items: LootItem[];
  coins: string;
  onCoins: (value: string) => void;
  selected: string[];
  onSelect: (id: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="rounded-xl border border-line p-2">
      <b className="text-sm">{title}</b>
      <div className="my-2 grid max-h-80 grid-cols-2 gap-2 overflow-y-auto">
        {items.map((i) => (
          <SkinCard key={i.id} item={i} selected={selected.includes(i.id)} onClick={() => onSelect(i.id)} />
        ))}
      </div>
      <Input type="number" min={0} label={t('loot.coins')} value={coins} onChange={(e) => onCoins(e.target.value)} />
    </div>
  );
}

export function TradesTab({ state, userId }: { state: LootState; userId: string }) {
  const { t } = useTranslation();
  const { data } = useTradeBoard();
  const [toId, setToId] = useState('');
  const [give, setGive] = useState<string[]>([]);
  const [get, setGet] = useState<string[]>([]);
  const [giveCoins, setGiveCoins] = useState('');
  const [getCoins, setGetCoins] = useState('');
  const theirs = useInventoryOf(toId);

  const reset = () => {
    setGive([]);
    setGet([]);
    setGiveCoins('');
    setGetCoins('');
  };
  const offer = useLootAction(async () => {
    await lootApi.offer({ toId, giveItems: give, getItems: get, giveCoins: Number(giveCoins) || 0, getCoins: Number(getCoins) || 0 });
    reset();
  });
  const respond = useLootAction(lootApi.respond);

  const summary = (items: LootItem[], coins: number, label: string) => (
    <div className="min-w-0 flex-1">
      <span className="text-xs text-muted">{label}</span>
      <div className="grid grid-cols-2 gap-2">{items.map((i) => <SkinCard key={i.id} item={i} />)}</div>
      {coins > 0 && <p className="text-sm"><Coins value={coins} /></p>}
    </div>
  );

  const row = (trade: TradeOffer) => {
    const mine = trade.fromId === userId;
    return (
      <div key={trade.id} className="rounded-xl border border-line p-3">
        <b className="text-sm">{mine ? t('loot.offerTo', { name: trade.to }) : t('loot.offerFrom', { name: trade.from })}</b>
        <div className="my-2 flex gap-3">
          {summary(mine ? trade.give : trade.get, mine ? trade.giveCoins : trade.getCoins, t('loot.youGive'))}
          {summary(mine ? trade.get : trade.give, mine ? trade.getCoins : trade.giveCoins, t('loot.youGet'))}
        </div>
        {mine ? (
          <Button onClick={() => respond.mutate({ id: trade.id, action: 'cancel' })}>{t('loot.cancel')}</Button>
        ) : (
          <div className="flex gap-2">
            <Button variant="primary" onClick={() => respond.mutate({ id: trade.id, action: 'accept' })}>{t('loot.accept')}</Button>
            <Button onClick={() => respond.mutate({ id: trade.id, action: 'reject' })}>{t('loot.reject')}</Button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      {data ? data.trades.map(row) : <SkeletonRows count={2} className="h-24" />}
      <label className="text-sm">
        {t('loot.tradeWith')}{' '}
        <select
          className="rounded-lg border border-line bg-bg px-2 py-1"
          value={toId}
          onChange={(e) => {
            setToId(e.target.value);
            reset();
          }}
        >
          <option value="">—</option>
          {data?.players.map((p) => (
            <option key={p.id} value={p.id}>{p.username}</option>
          ))}
        </select>
      </label>
      {data && !data.players.length && <p className="text-sm text-muted">{t('loot.noPlayers')}</p>}
      {toId && (
        <>
          <div className="grid gap-3 md:grid-cols-2">
            <Side title={t('loot.youGive')} items={state.items.filter((i) => !i.listed)} coins={giveCoins} onCoins={setGiveCoins} selected={give} onSelect={(id) => setGive(toggle(give, id))} />
            <Side title={t('loot.youGet')} items={(theirs.data?.items ?? []).filter((i) => !i.listed)} coins={getCoins} onCoins={setGetCoins} selected={get} onSelect={(id) => setGet(toggle(get, id))} />
          </div>
          <Button variant="primary" disabled={(!give.length && !get.length) || offer.isPending} onClick={() => offer.mutate(undefined)}>
            {t('loot.sendOffer')}
          </Button>
        </>
      )}
    </div>
  );
}
