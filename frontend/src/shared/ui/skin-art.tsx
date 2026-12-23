import { lazy, Suspense, useId } from 'react';
import { skinLook, type Pattern, type Weapon } from '@/shared/models/loot';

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

const SHAPES: Record<Weapon, string> = {
  revolver: REVOLVER,
  knife: KNIFE,
  rifle: 'M4 36 L20 32 L40 32 L42 26 L70 26 L72 32 L116 32 L116 39 L82 41 L80 48 L70 48 L64 64 L54 62 L58 46 L44 46 L30 56 L8 62 Z',
  axe: 'M14 66 L68 24 L74 32 L20 74 Z M62 10 Q96 4 108 30 Q96 26 90 34 Q96 48 82 56 Q82 40 62 26 Z',
  katana: 'M6 66 L28 52 L34 60 L12 74 Z M28 46 L32 42 L44 60 L40 64 Z M36 48 Q76 30 114 6 Q92 36 42 58 Z',
  blaster: 'M16 26 L86 22 L92 28 L112 28 L112 40 L92 40 L86 46 L66 46 L60 70 L42 70 L46 46 L24 44 L16 38 Z',
  hammer: 'M16 64 L66 32 L72 42 L24 74 Z M58 14 L86 4 L108 40 L80 52 Z',
  pan: 'M6 50 L56 40 L58 48 L8 60 Z M54 26 L74 12 L104 14 L116 34 L106 58 L78 66 L58 54 Z',
  chancla: 'M8 44 L20 28 L56 34 L92 22 L112 30 L114 48 L96 62 L58 56 L24 62 L10 56 Z M60 34 L78 14 L86 18 L74 34 L90 46 L82 50 Z',
  guitar: 'M4 14 L18 8 L26 20 L68 38 L74 28 L92 26 L98 40 L112 42 L116 62 L100 76 L80 74 L72 62 L60 62 L58 48 L18 28 Z',
  wand: 'M8 68 L76 26 L80 33 L14 74 Z M84 2 L91 18 L110 20 L95 31 L100 49 L86 39 L72 47 L76 30 L64 19 L80 18 Z',
  bat: 'M8 62 L16 56 L24 68 L16 74 Z M18 58 Q52 38 88 14 Q106 6 112 18 Q116 28 100 36 Q62 52 24 66 Z',
};

interface SkinArtProps {
  skinId: string;
  wear: number;
  seed: number;
  className?: string;
}

const Skin3D = lazy(() => import('@/shared/ui/skin-3d'));
// Sin WebGL (o en las pruebas) se usa el dibujo plano.
const has3D = typeof WebGL2RenderingContext !== 'undefined';

/** Arma low-poly con el diseño de la skin; a más desgaste, menos color y más rayones. */
export function SkinArt(props: SkinArtProps) {
  if (!has3D) return <FlatSkin {...props} />;
  return (
    <Suspense fallback={<FlatSkin {...props} />}>
      <Skin3D {...props} />
    </Suspense>
  );
}

function FlatSkin({ skinId, wear, seed, className }: SkinArtProps) {
  const id = useId().replace(/:/g, '');
  const { weapon, pattern, colors } = skinLook(skinId);
  const shape = SHAPES[weapon] ?? REVOLVER;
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
