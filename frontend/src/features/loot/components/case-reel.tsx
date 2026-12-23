import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SkinCard } from '@/features/loot/components/skin-card';
import { playBell } from '@/shared/lib/sound-effects';
import { useSoundStore } from '@/shared/lib/sound-store';
import { RARITY_COLOR, SKIN_LOOKS, skinLook, type LootItem } from '@/shared/models/loot';
import { Button } from '@/shared/ui/button';
import { SkinArt } from '@/shared/ui/skin-art';

const SPIN_MS = 4500;
const WINNER = 34;
const CELL = 112;

// Solo decorativo: las comunes salen más en la tira.
const filler = () => {
  const ids = Object.keys(SKIN_LOOKS);
  const commons = ids.filter((id) => skinLook(id).rarity === 'common');
  const from = Math.random() < 0.6 ? commons : ids;
  return { id: '', skinId: from[Math.floor(Math.random() * from.length)] as string, wear: Math.random() * 0.4, seed: Math.floor(Math.random() * 1000) };
};

/** Ruleta de apertura: el premio ya lo decidió el servidor; la tira solo lo revela. */
export function CaseReel({ won, onClose }: { won: LootItem; onClose: () => void }) {
  const { t } = useTranslation();
  const [strip] = useState(() => Array.from({ length: WINNER + 6 }, (_, i) => (i === WINNER ? won : filler())));
  const [spinning, setSpinning] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const start = setTimeout(() => setSpinning(true), 50);
    const end = setTimeout(() => {
      setDone(true);
      if (!useSoundStore.getState().muted) playBell();
    }, SPIN_MS + 100);
    return () => {
      clearTimeout(start);
      clearTimeout(end);
    };
  }, []);

  return (
    <div className="overlay-in fixed inset-0 z-50 grid place-items-center bg-black/80 p-4">
      <div className="w-full max-w-2xl text-center">
        <div className="relative overflow-hidden rounded-xl border border-line bg-card py-3">
          <div
            className="flex w-max"
            style={{
              marginLeft: '50%',
              transform: `translateX(-${spinning ? WINNER * CELL + CELL / 2 : CELL / 2}px)`,
              transition: `transform ${SPIN_MS}ms cubic-bezier(0.1, 0.7, 0.1, 1)`,
            }}
          >
            {strip.map((s, i) => (
              <div key={i} className="shrink-0 px-1" style={{ width: CELL }}>
                <div className="rounded-lg bg-bg p-1" style={{ borderBottom: `4px solid ${RARITY_COLOR[skinLook(s.skinId).rarity]}` }}>
                  <SkinArt skinId={s.skinId} wear={s.wear} seed={s.seed} className="h-16 w-full" />
                </div>
              </div>
            ))}
          </div>
          <div className="absolute inset-y-0 left-1/2 w-0.5 bg-primary" />
        </div>
        {done && (
          <div className="prize-in mx-auto mt-4 flex w-56 flex-col gap-2">
            <SkinCard item={won} />
            <Button variant="primary" onClick={onClose}>
              {t('loot.continue')}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
