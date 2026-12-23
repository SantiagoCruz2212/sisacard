import { useTranslation } from 'react-i18next';
import { Reel } from '@/features/slots/components/reel';
import { SlotIcon } from '@/features/slots/components/slot-icon';
import { useSlots } from '@/features/slots/hooks/use-slots';
import { PAYTABLE, SLOT_BETS } from '@/features/slots/models/slots';
import { Button } from '@/shared/ui/button';
import { Coins } from '@/shared/ui/coins';
import { Page, PageHeader } from '@/shared/ui/page';

export function SlotsView() {
  const { t } = useTranslation();
  const { coins, bet, setBet, reels, spinning, result, spins, spin, error } = useSlots();

  return (
    <Page className="max-w-xl">
      <PageHeader title={t('slots.title')}>
        <span className="rounded-full bg-hover px-3 py-1 text-sm font-semibold">
          <Coins value={coins} />
        </span>
      </PageHeader>

      <div className="rounded-2xl border border-line bg-card p-5 text-center">
        <div className="mb-4 flex justify-center gap-3">
          {reels.map((symbol, i) => (
            <Reel key={i} symbol={symbol} spinning={spinning} spinId={spins} index={i} />
          ))}
        </div>
        <p className="mb-4 min-h-6 font-semibold" aria-live="polite">
          {result === null ? '' : result > 0 ? <span className="prize-in inline-block text-good">{t('slots.win', { amount: result })}</span> : <span className="text-muted">{t('slots.lose')}</span>}
        </p>
        <div className="mb-3 flex flex-wrap items-center justify-center gap-2">
          <span className="text-sm text-muted">{t('slots.bet')}</span>
          {SLOT_BETS.map((value) => (
            <Button key={value} variant={bet === value ? 'primary' : 'secondary'} disabled={spinning} onClick={() => setBet(value)}>
              {value}
            </Button>
          ))}
        </div>
        <Button variant="primary" className="w-full" disabled={spinning || coins < bet} onClick={spin}>
          {coins < bet ? t('shop.notEnough') : t('slots.spin', { bet })}
        </Button>
        {error && <p className="mt-2 text-sm text-bad">{error}</p>}
      </div>

      <h2 className="mt-6 mb-2 text-base font-semibold">{t('slots.paytable')}</h2>
      <ul className="divide-y divide-line text-sm">
        {PAYTABLE.map(([symbols, times]) => (
          <li key={symbols.join()} className="flex items-center justify-between py-1.5">
            <span className="flex gap-1.5">
              {symbols.map((s, i) => (
                <SlotIcon key={i} symbol={s} size={20} />
              ))}
            </span>
            <b>×{times}</b>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted">{t('slots.note')}</p>
    </Page>
  );
}
