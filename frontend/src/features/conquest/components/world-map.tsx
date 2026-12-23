import { useTranslation } from 'react-i18next';
import { MAP_H, MAP_W, PLAYER_COLORS, TERRITORY_SHAPES, type TerritoryId } from '@/features/conquest/models/geometry';
import type { ConquestView } from '@/shared/models/realtime';

interface WorldMapProps {
  view: ConquestView;
  from: string | null;
  to: string | null;
  onSelect: (territory: string) => void;
}

/** Líneas entre fronteras; las rutas marítimas quedan a la vista entre continentes. */
function links(view: ConquestView) {
  return Object.entries(view.neighbors).flatMap(([a, list]) =>
    list
      .filter((b) => a < b)
      .flatMap((b) => {
        const [x1, y1] = TERRITORY_SHAPES[a]!.center;
        const [x2, y2] = TERRITORY_SHAPES[b]!.center;
        if (Math.abs(x1 - x2) < MAP_W / 2) return [[x1, y1, x2, y2]];
        // Alaska–Kamchatka da la vuelta al mundo: una línea hacia cada borde.
        const [left, right] = x1 < x2 ? [[x1, y1], [x2, y2]] : [[x2, y2], [x1, y1]];
        return [
          [left![0], left![1], 0, left![1]],
          [right![0], right![1], MAP_W, right![1]],
        ];
      }),
  );
}

export function WorldMap({ view, from, to, onSelect }: WorldMapProps) {
  const { t } = useTranslation();
  const targets = new Set(from ? view.neighbors[from] : []);

  return (
    <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="w-full rounded-2xl bg-[#10283b]" role="group" aria-label={t('conquest.map')}>
      {links(view).map(([x1, y1, x2, y2], i) => (
        <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#6b8aa3" strokeWidth="1" strokeDasharray="4 4" />
      ))}
      {Object.entries(TERRITORY_SHAPES).map(([id, shape]) => {
        const color = PLAYER_COLORS[view.owner[id] ?? 0];
        const selected = id === from || id === to;
        const reachable = targets.has(id) && view.owner[id] !== view.owner[from!];
        const [x, y] = shape.center;
        const name = t(`conquest.territories.${id as TerritoryId}`);
        return (
          <g
            key={id}
            className="cursor-pointer outline-none focus-visible:brightness-125"
            role="button"
            tabIndex={0}
            aria-label={`${name}: ${view.armies[id]}`}
            onClick={() => onSelect(id)}
            onKeyDown={(e) => e.key === 'Enter' && onSelect(id)}
          >
            <title>{`${name} · ${view.players[view.owner[id] ?? 0]?.username}`}</title>
            <polygon
              points={shape.points}
              fill={color}
              fillOpacity={selected ? 1 : 0.72}
              stroke={selected ? '#ffffff' : reachable ? '#fde047' : '#0b1b29'}
              strokeWidth={selected ? 3.5 : reachable ? 3 : 1.5}
              strokeLinejoin="round"
              className="transition-[fill,fill-opacity] duration-200"
            />
            <circle cx={x} cy={y} r="10" fill="#fff" stroke={color} strokeWidth="2.5" />
            <text x={x} y={y + 4} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#111">
              {view.armies[id]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
