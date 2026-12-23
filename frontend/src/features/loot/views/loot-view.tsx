import { SkeletonCards } from '@/shared/ui/skeleton';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CasesTab } from '@/features/loot/components/cases-tab';
import { InventoryTab } from '@/features/loot/components/inventory-tab';
import { MarketTab } from '@/features/loot/components/market-tab';
import { TradesTab } from '@/features/loot/components/trades-tab';
import { useLootState } from '@/features/loot/hooks/use-loot';
import { Button } from '@/shared/ui/button';
import { Page } from '@/shared/ui/page';
import { Coins } from '@/shared/ui/coins';

const TABS = ['cases', 'inventory', 'market', 'trades'] as const;

export function LootView() {
  const { t } = useTranslation();
  const { state, userId } = useLootState();
  const [tab, setTab] = useState<(typeof TABS)[number]>('cases');

  return (
    <Page>
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-semibold">{t('loot.title')}</h1>
          <span className="rounded-full bg-hover px-3 py-1 text-sm font-semibold"><Coins value={state?.coins ?? 0} /></span>
        </div>
        <div className="mb-5 inline-flex max-w-full flex-wrap gap-1 rounded-xl bg-hover p-1">
          {TABS.map((id) => (
            <Button key={id} variant={tab === id ? 'secondary' : 'ghost'} onClick={() => setTab(id)}>
              {t(`loot.tabs.${id}`)}
            </Button>
          ))}
        </div>
        <div key={tab} className="enter">
        {!state ? (
          <SkeletonCards />
        ) : tab === 'cases' ? (
          <CasesTab state={state} />
        ) : tab === 'inventory' ? (
          <InventoryTab state={state} />
        ) : tab === 'market' ? (
          <MarketTab userId={userId} coins={state.coins} />
        ) : (
          <TradesTab state={state} userId={userId} />
        )}
        </div>
      </div>
    </Page>
  );
}
