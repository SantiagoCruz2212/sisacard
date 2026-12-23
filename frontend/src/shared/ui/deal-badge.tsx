import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

const clock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, '0')).join(':');
};

/** Etiqueta de descuento; la oferta del día lleva además el tiempo que le queda. */
export function DealBadge({ regular, price, endsAt }: { regular: number; price: number; endsAt?: number }) {
  const { t } = useTranslation();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!endsAt) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [endsAt]);
  const off = regular ? Math.round((1 - price / regular) * 100) : 0;
  return (
    <span className="flex flex-wrap items-center justify-center gap-1.5 text-xs">
      <span className="sheen rounded-full bg-primary px-2 py-0.5 font-semibold text-on-primary">-{off}%</span>
      <s className="text-muted">{regular}</s>
      {endsAt ? <span className="font-medium text-bad">{t('deals.endsIn', { time: clock(endsAt - now) })}</span> : null}
    </span>
  );
}
