import { Package } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { lootApi, type LootState } from '@/features/loot/apis/loot-api';
import { CaseReel } from '@/features/loot/components/case-reel';
import { useLootAction } from '@/features/loot/hooks/use-loot';
import type { LootItem } from '@/shared/models/loot';
import { Button } from '@/shared/ui/button';
import { Coins } from '@/shared/ui/coins';

export function CasesTab({ state }: { state: LootState }) {
  const { t } = useTranslation();
  const [won, setWon] = useState<LootItem | null>(null);
  const buy = useLootAction(lootApi.buy);
  const open = useLootAction(async (caseId: string) => setWon((await lootApi.open(caseId)).item));

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <span className="text-sm">{t('loot.keys', { count: state.holdings.keys })}</span>
        <Button disabled={state.coins < state.keyPrice || buy.isPending} onClick={() => buy.mutate({ key: true })}>
          {t('loot.buyKey', { price: state.keyPrice })}
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {state.cases.map((c) => {
          const owned = state.holdings.cases[c.id] ?? 0;
          return (
            <div key={c.id} className="rounded-xl border border-line p-4 text-center">
              <Package size={40} strokeWidth={1.5} className="mx-auto mb-1 text-primary" aria-hidden />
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
