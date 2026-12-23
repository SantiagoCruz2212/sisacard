import { SkeletonCards } from '@/shared/ui/skeleton';
import { useTranslation } from 'react-i18next';
import { lootApi } from '@/features/loot/apis/loot-api';
import { SkinCard } from '@/features/loot/components/skin-card';
import { useLootAction, useMarket } from '@/features/loot/hooks/use-loot';
import { Button } from '@/shared/ui/button';
import { Coins } from '@/shared/ui/coins';

export function MarketTab({ userId, coins }: { userId: string; coins: number }) {
  const { t } = useTranslation();
  const { data } = useMarket();
  const buy = useLootAction(lootApi.buyListing);
  const cancel = useLootAction(lootApi.cancelListing);

  if (!data) return <SkeletonCards className="h-56" />;
  if (!data.listings.length) return <p className="text-sm text-muted">{t('loot.emptyMarket')}</p>;

  return (
    <div className="stagger grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
      {data.listings.map((l) => (
        <SkinCard key={l.id} item={l.item}>
          <span className="text-xs text-muted">{l.seller}</span>
          {l.sellerId === userId ? (
            <Button onClick={() => cancel.mutate(l.id)}>{t('loot.withdraw', { price: l.price })}</Button>
          ) : (
            <Button variant="primary" disabled={coins < l.price || buy.isPending} onClick={() => buy.mutate(l.id)}>
              <Coins value={l.price} />
            </Button>
          )}
        </SkinCard>
      ))}
    </div>
  );
}
