import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { lootApi, type LootState } from '@/features/loot/apis/loot-api';
import { SkinCard } from '@/features/loot/components/skin-card';
import { useLootAction } from '@/features/loot/hooks/use-loot';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';

export function InventoryTab({ state }: { state: LootState }) {
  const { t } = useTranslation();
  const equip = useLootAction(lootApi.equip);
  const sell = useLootAction(lootApi.sell);
  const [prices, setPrices] = useState<Record<string, string>>({});

  if (!state.items.length) return <p className="text-sm text-muted">{t('loot.emptyInventory')}</p>;

  return (
    <div className="stagger grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
      {state.items.map((item) => {
        const equipped = item.id === state.equippedId;
        const price = Number(prices[item.id]);
        return (
          <SkinCard key={item.id} item={item}>
            <Button variant={equipped ? 'primary' : 'secondary'} onClick={() => equip.mutate(equipped ? null : item.id)}>
              {equipped ? t('loot.equipped') : t('loot.equip')}
            </Button>
            {item.listed ? (
              <span className="text-xs text-good">{t('loot.onSale')}</span>
            ) : (
              <div className="flex w-full gap-1">
                <Input
                  type="number"
                  min={1}
                  placeholder={t('loot.price')}
                  aria-label={t('loot.price')}
                  value={prices[item.id] ?? ''}
                  onChange={(e) => setPrices({ ...prices, [item.id]: e.target.value })}
                />
                <Button disabled={!Number.isInteger(price) || price < 1} onClick={() => sell.mutate({ itemId: item.id, price })}>
                  {t('loot.sell')}
                </Button>
              </div>
            )}
          </SkinCard>
        );
      })}
    </div>
  );
}
