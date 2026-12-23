import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { lootApi, type LootState } from '@/features/loot/apis/loot-api';
import { CaseArt } from '@/features/loot/components/case-art';
import { CaseReel } from '@/features/loot/components/case-reel';
import { useLootAction } from '@/features/loot/hooks/use-loot';
import type { LootItem } from '@/shared/models/loot';
import { Button } from '@/shared/ui/button';
import { Coins } from '@/shared/ui/coins';
import { DealBadge } from '@/shared/ui/deal-badge';

export function CasesTab({ state }: { state: LootState }) {
  const { t } = useTranslation();
  const [won, setWon] = useState<LootItem | null>(null);
  const buy = useLootAction(lootApi.buy);
  const pack = useLootAction(lootApi.buyPack);
  const open = useLootAction(async (caseId: string) => setWon((await lootApi.open(caseId)).item));

  const kit = useLootAction(async () => setWon((await lootApi.claimKit()).item));

  return (
    <div>
      {/* kit inicial: gratis y una sola vez */}
      <div className="lift mb-5 flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-card p-4">
        <CaseArt id="rookie" size={150} />
        <div className="min-w-48 flex-1">
          <b className="text-lg">{t('kit.name')}</b>
          <p className="text-sm text-muted">{t('kit.description')}</p>
          {kit.error && <p className="text-sm text-bad">{kit.error.message}</p>}
        </div>
        <Button variant="primary" disabled={state.kitClaimed || kit.isPending || Boolean(won)} onClick={() => kit.mutate()}>
          {t(state.kitClaimed ? 'kit.claimed' : 'kit.claim')}
        </Button>
      </div>
      <h3 className="mb-2 text-base font-semibold">{t('deals.combos')}</h3>
      <div className="stagger mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[...state.packs]
          .sort((a, b) => Number(b.featured) - Number(a.featured))
          .map((p) => (
            <div key={p.id} className={`lift flex flex-col items-center gap-2 rounded-2xl border bg-card p-3 text-center ${p.featured ? 'border-primary ring-1 ring-primary' : 'border-line'}`}>
              <b>{t(`deals.pack.${p.id as 'starter'}`)}</b>
              {p.featured && <span className="text-xs font-medium text-primary">{t('deals.today')}</span>}
              <div className="flex justify-center">
                {Object.keys(p.cases).map((id) => (
                  <CaseArt key={id} id={id} size={Object.keys(p.cases).length > 2 ? 52 : 68} />
                ))}
              </div>
              <span className="text-xs text-muted">
                {Object.entries(p.cases)
                  .map(([id, n]) => `${n}× ${t(`loot.cases.${id as 'office'}`)}`)
                  .join(', ')}{' '}
                + {t('loot.keys', { count: p.keys })}
              </span>
              <DealBadge regular={p.regular} price={p.price} endsAt={p.featured ? state.dealEndsAt : undefined} />
              <Button variant="primary" disabled={state.coins < p.price || pack.isPending} onClick={() => pack.mutate(p.id)}>
                <Coins value={p.price} />
              </Button>
            </div>
          ))}
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <span className="text-sm">{t('loot.keys', { count: state.holdings.keys })}</span>
        <Button disabled={state.coins < state.keyPrice || buy.isPending} onClick={() => buy.mutate({ key: true })}>
          {t('loot.buyKey', { price: state.keyPrice })}
        </Button>
      </div>
      <div className="stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {state.cases.map((c) => {
          const owned = state.holdings.cases[c.id] ?? 0;
          return (
            <div key={c.id} className="lift rounded-xl border border-line bg-card p-4 text-center">
              <CaseArt id={c.id} size={140} className="mx-auto mb-1" />
              <b>{t(`loot.cases.${c.id as 'office'}`)}</b>
              <p className="mb-2 text-sm text-muted">{t('loot.youHave', { count: owned })}</p>
              <div className="flex justify-center gap-2">
                <Button disabled={state.coins < c.price || buy.isPending} onClick={() => buy.mutate({ caseId: c.id })}>
                  <Coins value={c.price} />
                </Button>
                <Button variant="primary" disabled={!owned || !state.holdings.keys || open.isPending || Boolean(won)} onClick={() => open.mutate(c.id)}>
                  {t('loot.open')}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-muted">{t('loot.odds')}</p>
      {won && <CaseReel won={won} onClose={() => setWon(null)} />}
    </div>
  );
}
