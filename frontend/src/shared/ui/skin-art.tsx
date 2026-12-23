import { useId } from 'react';
import { skinLook, type Pattern } from '@/shared/models/loot';

/** Generador determinista: la misma copia siempre tiene los mismos rayones y manchas. */
function random(seed: number) {
  let x = seed + 1;
  return () => {
    x = (x * 16807) % 2147483647;
    return x / 2147483647;
  };
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

function PatternShapes({ pattern, color, seed }: { pattern: Pattern; color: string; seed: number }) {
  const r = random(seed);
  if (pattern === 'solid') return <rect x="0" y="36" width="120" height="44" fill={color} opacity="0.5" />;
  if (pattern === 'fade') return null;
  if (pattern === 'stripes')
    return <>{range(9).map((i) => <polygon key={i} points={`${i * 16},0 ${i * 16 + 6},0 ${i * 16 - 24},80 ${i * 16 - 30},80`} fill={color} />)}</>;
  if (pattern === 'tiger')
    return <>{range(8).map((i) => <polygon key={i} points={`${i * 15 + r() * 6},0 ${i * 15 + 8},0 ${i * 15 + r() * 4},${30 + r() * 40}`} fill={color} />)}</>;
  if (pattern === 'stars') return <>{range(34).map((i) => <circle key={i} cx={r() * 120} cy={r() * 80} r={0.6 + r() * 1.6} fill="#fff" />)}</>;
  return <>{range(14).map((i) => <ellipse key={i} cx={r() * 120} cy={r() * 80} rx={6 + r() * 12} ry={3 + r() * 7} fill={color} />)}</>;
}

const REVOLVER = 'M8 20 L72 20 L76 16 L98 16 L104 24 L112 26 L104 34 L108 62 L92 70 L84 46 L68 46 L62 56 L48 56 L46 42 L30 34 L8 32 Z';
const KNIFE = 'M6 46 Q30 16 78 26 L80 22 L86 22 L86 52 L80 52 L78 46 Q40 54 6 46 Z M86 30 L112 30 L116 38 L112 48 L86 44 Z';

interface SkinArtProps {
  skinId: string;
  wear: number;
  seed: number;
  className?: string;
}

/** Arma low-poly con el diseño de la skin; a más desgaste, menos color y más rayones. */
export function SkinArt({ skinId, wear, seed, className }: SkinArtProps) {
  const id = useId().replace(/:/g, '');
  const { weapon, pattern, colors } = skinLook(skinId);
  const shape = weapon === 'revolver' ? REVOLVER : KNIFE;
  const r = random(seed + 7);

  return (
    <svg viewBox="0 0 120 80" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={colors[0]} />
          <stop offset="1" stopColor={pattern === 'fade' ? colors[1] : colors[0]} />
        </linearGradient>
        <clipPath id={`c${id}`}>
          <path d={shape} />
        </clipPath>
      </defs>
      <g clipPath={`url(#c${id})`}>
        <g style={{ filter: `saturate(${1 - wear * 0.7}) brightness(${1 - wear * 0.3})` }}>
          <rect width="120" height="80" fill={`url(#g${id})`} />
          <PatternShapes pattern={pattern} color={colors[1]} seed={seed} />
          <polygon points="0,0 120,0 120,30 0,22" fill="#fff" opacity={0.25 * (1 - wear)} />
        </g>
        {/* metal pelado y rayones */}
        {range(Math.round(wear * 14)).map((i) => (
          <ellipse key={`p${i}`} cx={r() * 120} cy={14 + r() * 56} rx={2 + r() * 8 * wear} ry={1 + r() * 4 * wear} fill="#9a9690" opacity="0.85" />
        ))}
        {range(Math.round(wear * 40)).map((i) => {
          const x = r() * 120;
          const y = r() * 80;
          return <line key={`s${i}`} x1={x} y1={y} x2={x + 3 + r() * 10} y2={y - 2 + r() * 4} stroke={i % 2 ? '#2b2724' : '#e6e2da'} strokeWidth="0.6" />;
        })}
      </g>
      <path d={shape} fill="none" stroke="#0e0d12" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}
