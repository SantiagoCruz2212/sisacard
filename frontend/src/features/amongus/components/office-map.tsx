import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LowPolyAvatar } from '@/shared/ui/low-poly-avatar';
import type { Avatar } from '@/shared/models/avatar';
import type { AmongUsView } from '@/shared/models/realtime';

/** Personaje que mira hacia donde se mueve y da pasos mientras cambia de posición. */
function Walker({ avatar, x, y, label }: { avatar: Avatar; x: number; y: number; label: string }) {
  const last = useRef({ x, y });
  const [move, setMove] = useState({ facing: 0, walking: false });
  useEffect(() => {
    const dx = x - last.current.x;
    const dy = y - last.current.y;
    last.current = { x, y };
    if (!dx && !dy) return;
    setMove({ facing: Math.atan2(dx, dy), walking: true });
    const timer = setTimeout(() => setMove((m) => ({ ...m, walking: false })), 180);
    return () => clearTimeout(timer);
  }, [x, y]);
  return <LowPolyAvatar avatar={avatar} size={34} label={label} framing="full" motion="idle" facing={move.facing} walking={move.walking} />;
}

const Office3D = lazy(() => import('@/features/amongus/components/office-3d'));

interface OfficeMapProps {
  view: AmongUsView;
  meId: string;
  avatarOf: (id: string) => Avatar | undefined;
}

/** Plano de la oficina: salas, estaciones de tarea, cuerpos y personajes (con niebla para quien sigue vivo). */
export function OfficeMap(props: OfficeMapProps) {
  // Sin WebGL se usa el plano de siempre.
  if (typeof WebGL2RenderingContext === 'undefined') return <FlatMap {...props} />;
  return (
    <Suspense fallback={<FlatMap {...props} />}>
      <Office3D {...props} />
    </Suspense>
  );
}

function FlatMap({ view, meId, avatarOf }: OfficeMapProps) {
  const { t } = useTranslation();
  const { map, me } = view;
  const fog = me?.alive === true && view.phase === 'playing';
  const pct = (v: number, total: number) => `${(v / total) * 100}%`;

  return (
    <div className="relative w-full overflow-hidden rounded-xl bg-[#1e293b]" style={{ aspectRatio: `${map.width} / ${map.height}` }}>
      <svg viewBox={`0 0 ${map.width} ${map.height}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <radialGradient id="fog" gradientUnits="userSpaceOnUse" cx={me?.x ?? 0} cy={me?.y ?? 0} r={map.vision}>
            <stop offset="70%" stopColor="#000" stopOpacity="0" />
            <stop offset="100%" stopColor="#000" stopOpacity="0.88" />
          </radialGradient>
        </defs>
        {map.rooms.map((r) => (
          <g key={r.id}>
            <polygon
              points={`${r.x + 2},${r.y} ${r.x + r.w - 2},${r.y} ${r.x + r.w},${r.y + 2} ${r.x + r.w},${r.y + r.h - 2} ${r.x + r.w - 2},${r.y + r.h} ${r.x + 2},${r.y + r.h} ${r.x},${r.y + r.h - 2} ${r.x},${r.y + 2}`}
              fill="#334155"
              stroke="#64748b"
              strokeWidth="0.5"
            />
            <text x={r.x + 3} y={r.y + 5} fontSize="3.2" fill="#cbd5e1">
              {t(`amongus.rooms.${r.id}`)}
            </text>
          </g>
        ))}
        {fog && <rect x="0" y="0" width={map.width} height={map.height} fill="url(#fog)" />}
        {me?.tasks.map((task) => (
          <polygon
            key={task.id}
            points={`${task.x},${task.y - 2.4} ${task.x + 2.4},${task.y} ${task.x},${task.y + 2.4} ${task.x - 2.4},${task.y}`}
            fill={task.done ? '#22c55e' : '#facc15'}
            stroke="#0f172a"
            strokeWidth="0.4"
          />
        ))}
        {view.bodies.map((b) => (
          <g key={b.id} transform={`translate(${b.x} ${b.y})`}>
            <title>{t('amongus.body', { name: view.players.find((p) => p.id === b.id)?.username ?? '' })}</title>
            <polygon points="-3,-1 3,-1 3,1 -3,1" fill="#dc2626" />
            <polygon points="-1,-3 1,-3 1,3 -1,3" fill="#dc2626" />
          </g>
        ))}
      </svg>

      {view.players.map((p) => {
        const avatar = avatarOf(p.id);
        const ghost = !p.alive;
        return (
          <div
            key={p.id}
            className="absolute flex -translate-x-1/2 -translate-y-[85%] flex-col items-center transition-[left,top] duration-100 ease-linear"
            style={{ left: pct(p.x, map.width), top: pct(p.y, map.height), opacity: ghost ? 0.45 : 1, filter: ghost ? 'grayscale(1)' : undefined }}
          >
            {avatar && <Walker avatar={avatar} x={p.x} y={p.y} label={p.username} />}
            <span
              className={`mt-0.5 rounded px-1 text-[10px] leading-tight ${p.impostor ? 'bg-bad text-white' : p.id === meId ? 'bg-primary text-on-primary' : 'bg-black/60 text-white'}`}
            >
              {p.username}
              {p.working ? ' ⚙️' : ''}
            </span>
          </div>
        );
      })}
    </div>
  );
}
