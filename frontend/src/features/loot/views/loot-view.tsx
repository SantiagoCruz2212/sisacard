import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { CasesTab } from '@/features/loot/components/cases-tab';
import { InventoryTab } from '@/features/loot/components/inventory-tab';
import { MarketTab } from '@/features/loot/components/market-tab';
import { TradesTab } from '@/features/loot/components/trades-tab';
import { useLootState } from '@/features/loot/hooks/use-loot';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Page } from '@/shared/ui/page';

const TABS = ['cases', 'inventory', 'market', 'trades'] as const;

export function LootView() {
  const { t } = useTranslation();
  const { state, userId } = useLootState();
  const [tab, setTab] = useState<(typeof TABS)[number]>('cases');

  return (
    <Page>
      <Link to="/" className="mb-3 inline-block text-sm text-muted">
        ← {t('common.back')}
      </Link>
      <Card>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-semibold">🎁 {t('loot.title')}</h2>
          <span className="rounded-full bg-line px-3 py-1 text-sm font-semibold">🪙 {state?.coins ?? 0}</span>
        </div>
        <div className="mb-4 flex flex-wrap gap-2">
          {TABS.map((id) => (
            <Button key={id} variant={tab === id ? 'primary' : 'secondary'} onClick={() => setTab(id)}>
              {t(`loot.tabs.${id}`)}
            </Button>
          ))}
        </div>
        {!state ? (
          <p className="text-sm text-muted">{t('common.loading')}</p>
        ) : tab === 'cases' ? (
          <CasesTab state={state} />
        ) : tab === 'inventory' ? (
          <InventoryTab state={state} />
        ) : tab === 'market' ? (
          <MarketTab userId={userId} coins={state.coins} />
        ) : (
          <TradesTab state={state} userId={userId} />
        )}
      </Card>
    </Page>
  );
}
