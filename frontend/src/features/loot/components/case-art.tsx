import type { ReactNode } from 'react';

// Cajas low-poly en isométrico, cada una con adornos según su nombre.
interface Theme {
  top: string;
  left: string;
  right: string;
  edge: string;
  trim: string;
  /** Se dibuja sobre la cara izquierda (45 × 36, ya inclinada). */
  emblem: ReactNode;
  /** Adorno que sobresale por arriba. */
  topper: ReactNode;
  /** Algo que queda echado encima de la caja, tapando el borde. */
  over?: ReactNode;
}

const P = ({ p, c }: { p: string; c: string }) => <polygon points={p} fill={c} />;

const THEMES: Record<string, Theme> = {
  // Kit inicial: cartón viejo remendado y un oso de peluche tirado, abandonado.
  rookie: {
    top: '#a89a86',
    left: '#8d7f6c',
    right: '#6f6354',
    edge: '#4f453a',
    trim: '#b9ab92',
    emblem: (
      <>
        <P p="6,6 22,4 24,18 8,20" c="#c9bda4" />
        <P p="9,8 11,8 20,16 18,16" c="#4f453a" />
        <P p="18,8 20,8 12,16 10,16" c="#4f453a" />
        <P p="27,22 39,20 41,31 29,33" c="#7b6e5c" />
        <P p="38,4 41,4 36,13 39,13 33,24 35,15 32,15" c="#4f453a" />
      </>
    ),
    topper: null,
    over: (
      <>
        {/* cuerpo desparramado */}
        <P p="46,30 66,24 84,32 88,46 74,56 54,52 44,42" c="#a86f3f" />
        <P p="66,24 84,32 88,46 74,56 70,40" c="#8d5a30" />
        <P p="56,36 68,34 74,44 64,50 54,45" c="#d9b185" />
        <P p="66,40 71,39 72,44 67,45" c="#c0564b" />
        {/* patas: una estirada y otra colgando por delante */}
        <P p="82,34 100,34 106,42 98,48 84,44" c="#a86f3f" />
        <P p="100,34 106,42 98,48 97,40" c="#d9b185" />
        <P p="66,50 80,52 82,72 76,80 68,76 70,62" c="#96622f" />
        <P p="70,72 80,70 82,77 74,82 68,77" c="#d9b185" />
        {/* brazo caído */}
        <P p="44,42 54,46 46,64 38,68 34,62 40,54" c="#a86f3f" />
        {/* cabeza ladeada */}
        <P p="18,26 30,16 46,20 50,34 42,46 26,46 16,38" c="#b87c49" />
        <P p="30,16 46,20 50,34 42,46 36,30" c="#a86f3f" />
        <P p="18,26 12,16 22,12 28,18" c="#a86f3f" />
        <P p="17,22 15,17 21,15 24,19" c="#d9b185" />
        <P p="40,18 46,10 54,16 49,24" c="#8d5a30" />
        <P p="21,34 30,30 38,36 33,44 24,43" c="#d9b185" />
        <P p="24,34 30,32 29,37" c="#2a1206" />
        {/* un ojo cosido en X y el otro un botón */}
        <P p="22,24 24,23 29,29 27,30" c="#2a1206" />
        <P p="28,23 29,25 23,30 22,28" c="#2a1206" />
        <P p="37,25 41,24 43,28 39,30" c="#1b1b20" />
        {/* relleno saliéndose */}
        <P p="76,50 80,46 85,49 86,55 80,56" c="#f4f5f7" />
      </>
    ),
  },
  // Cartón de oficina: monitor al frente; lápiz, papeles y taza asomando.
  office: {
    top: '#d9ab6c',
    left: '#c08f52',
    right: '#9d713d',
    edge: '#7a552b',
    trim: '#3b82f6',
    emblem: (
      <>
        <P p="9,7 36,7 36,25 9,25" c="#232833" />
        <P p="11,9 34,9 34,23 11,23" c="#5ad1ff" />
        <P p="11,9 24,9 15,23 11,23" c="#a5e6ff" />
        <P p="20,25 25,25 26,29 19,29" c="#232833" />
        <P p="15,29 30,29 30,31 15,31" c="#232833" />
      </>
    ),
    topper: (
      <>
        <P p="34,40 50,14 62,19 52,46" c="#f4f5f7" />
        <P p="44,21 56,26 55,28 43,23" c="#9aa3ad" />
        <P p="66,44 80,12 87,15 73,47" c="#facc15" />
        <P p="80,12 87,3 87,15" c="#f2c9a0" />
        <P p="85,6 87,3 87,8" c="#232833" />
        <P p="30,36 44,36 42,52 33,52" c="#e5484d" />
        <P p="30,36 37,33 44,36 37,39" c="#7a2a2d" />
        <P p="44,39 50,41 48,47 43,48 43,45 46,44 46,42 44,42" c="#e5484d" />
      </>
    ),
  },
  // Neón: caja oscura con aristas encendidas y un rayo.
  neon: {
    top: '#2a2350',
    left: '#1d183a',
    right: '#141029',
    edge: '#22d3ee',
    trim: '#f43fbd',
    emblem: (
      <>
        <P p="26,3 11,20 21,20 17,33 34,14 24,14 30,3" c="#22d3ee" />
        <P p="26,6 16,18 23,18 21,26 29,16 22,16 27,6" c="#e8fdff" />
      </>
    ),
    topper: (
      <>
        <P p="60,6 66,24 60,42 54,24" c="#f43fbd" />
        <P p="60,6 60,42 54,24" c="#ff8ad8" />
        <P p="36,22 40,30 36,38 32,30" c="#22d3ee" />
        <P p="86,18 91,28 86,38 81,28" c="#a3e635" />
      </>
    ),
  },
  // Armería: cajón militar con esquinas de metal, espadas cruzadas y munición.
  armory: {
    top: '#6f7f4a',
    left: '#596839',
    right: '#44512b',
    edge: '#2b331b',
    trim: '#9aa3ad',
    emblem: (
      <>
        <P p="9,6 12,5 33,27 30,30" c="#d5dbe2" />
        <P p="36,6 33,5 12,27 15,30" c="#b7bfc9" />
        <P p="28,29 33,24 36,27 31,32" c="#e0a100" />
        <P p="17,29 12,24 9,27 14,32" c="#e0a100" />
        <P p="0,0 8,0 0,8" c="#9aa3ad" />
        <P p="45,0 37,0 45,8" c="#9aa3ad" />
        <P p="0,36 8,36 0,28" c="#9aa3ad" />
        <P p="45,36 37,36 45,28" c="#9aa3ad" />
      </>
    ),
    topper: (
      <>
        {[38, 50, 62].map((x, i) => (
          <g key={x} transform={`translate(${x} ${26 - (i % 2) * 6})`}>
            <P p="0,10 10,10 10,26 5,29 0,26" c="#e0a100" />
            <P p="0,10 5,10 5,29 0,26" c="#f5c542" />
            <P p="0,10 5,0 10,10" c="#b96a3a" />
          </g>
        ))}
        <P p="78,48 82,14 88,12 85,49" c="#8a5a35" />
        <P p="74,12 90,2 100,14 92,24 87,15" c="#cdd3da" />
      </>
    ),
  },
  // Real: cofre morado y dorado con corona y joyas.
  royal: {
    top: '#7c3aed',
    left: '#6528c7',
    right: '#4c1d95',
    edge: '#e0a100',
    trim: '#facc15',
    emblem: (
      <>
        <P p="14,8 31,8 31,22 22.5,31 14,22" c="#facc15" />
        <P p="14,8 22.5,8 22.5,31 14,22" c="#fde68a" />
        <P p="22.5,12 27,18 22.5,25 18,18" c="#e5484d" />
      </>
    ),
    topper: (
      <>
        <P p="36,44 32,14 48,28 60,6 72,28 88,14 84,44 60,52" c="#facc15" />
        <P p="36,44 32,14 48,28 60,6 60,52" c="#fde047" />
        <P p="36,36 60,44 84,36 84,44 60,52 36,44" c="#d99a06" />
        <P p="60,30 65,37 60,44 55,37" c="#e5484d" />
        <P p="42,34 46,37 43,42 39,38" c="#22d3ee" />
        <P p="78,34 81,38 77,42 74,37" c="#22c55e" />
        <P p="32,10 36,14 32,18 28,14" c="#fff7c2" />
        <P p="60,2 64,6 60,10 56,6" c="#fff7c2" />
        <P p="88,10 92,14 88,18 84,14" c="#fff7c2" />
      </>
    ),
  },
};

export function CaseArt({ id, size = 120, className = '' }: { id: string; size?: number; className?: string }) {
  const theme = THEMES[id] ?? THEMES.office!;
  return (
    <svg viewBox="0 0 120 110" width={size} height={(size * 110) / 120} className={className} aria-hidden>
      <ellipse cx="60" cy="101" rx="48" ry="8" fill="#000" opacity="0.18" />
      {/* tapa al fondo, adorno y luego las caras de delante */}
      <P p="60,30 105,48 60,66 15,48" c={theme.top} />
      <P p="60,37 88,48 60,59 32,48" c={theme.right} />
      {theme.topper}
      <P p="15,48 60,66 60,102 15,84" c={theme.left} />
      <P p="60,66 105,48 105,84 60,102" c={theme.right} />
      <g transform="matrix(1 0.4 0 1 15 48)">{theme.emblem}</g>
      <g transform="matrix(1 -0.4 0 1 60 66)">
        <P p="0,9 45,9 45,15 0,15" c={theme.trim} />
        <P p="0,24 45,24 45,28 0,28" c={theme.trim} />
        <P p="18,7 27,7 27,20 18,20" c={theme.edge} />
        <P p="21,11 24,11 24,15 21,15" c="#111" />
      </g>
      <g fill="none" stroke={theme.edge} strokeWidth="2.5" strokeLinejoin="round">
        <polygon points="15,48 60,66 60,102 15,84" />
        <polygon points="60,66 105,48 105,84 60,102" />
        <polyline points="15,48 60,30 105,48" />
      </g>
      {theme.over}
    </svg>
  );
}
