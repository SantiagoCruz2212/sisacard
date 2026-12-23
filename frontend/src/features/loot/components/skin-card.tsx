import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { RARITY_COLOR, skinLook, wearTier, type LootItem, type SkinId } from '@/shared/models/loot';
import { SkinArt } from '@/shared/ui/skin-art';

interface SkinCardProps {
  item: LootItem;
  selected?: boolean;
  onClick?: () => void;
  children?: ReactNode;
}

export function SkinCard({ item, selected, onClick, children }: SkinCardProps) {
  const { t } = useTranslation();
  const { rarity } = skinLook(item.skinId);
  return (
    <div
      className={`flex flex-col items-center gap-1 rounded-xl border bg-bg p-2 text-center ${selected ? 'border-primary ring-2 ring-primary' : 'border-line'} ${onClick ? 'cursor-pointer' : ''}`}
      style={{ borderBottomColor: RARITY_COLOR[rarity], borderBottomWidth: 4 }}
      onClick={onClick}
    >
      <SkinArt skinId={item.skinId} wear={item.wear} seed={item.seed} className="h-20 w-full" />
      <b className="text-sm">{t(`loot.skins.${item.skinId as SkinId}`)}</b>
      <span className="text-xs" style={{ color: RARITY_COLOR[rarity] }}>
        {t(`loot.rarity.${rarity}`)}
      </span>
      <span className="text-xs text-muted">
        {t(`loot.wear.${wearTier(item.wear)}`)} · {item.wear.toFixed(4)}
      </span>
      {children}
    </div>
  );
}
