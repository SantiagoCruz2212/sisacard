// Cabeza: cara, pelo, barba, sombrero, gafas y accesorios. El frente es +z y el centro de la cabeza, el origen.
import type { Group } from 'three';
import { add, shapes, tint } from '@/shared/three/parts';
import type { HumanAvatar } from '@/shared/models/avatar';

export interface Colors {
  skin: string;
  hair: string;
  eye: string;
  cloth: string;
  hat: string;
}

const { box, gem, ico, ball, dome, cone, tube, ring } = shapes;
const DARK = '#1c1c22';
const LIP = '#8d2f34';
const sides = [-1, 1] as const;

export function face(g: Group, a: HumanAvatar, c: Colors) {
  add(g, ball(), c.skin, [0, 0, 0], [0.52, 0.58, 0.5]);
  for (const s of sides) add(g, ico(), tint(c.skin, -0.08), [s * 0.52, -0.02, 0], [0.09, 0.12, 0.08]);
  add(g, cone(4), tint(c.skin, -0.12), [0, -0.05, 0.53], [0.07, 0.15, 0.07], [0.3, 0, 0]);

  const brow = tint(c.hair, -0.25);
  for (const s of sides) {
    const x = s * 0.19;
    const tilt = a.eyes === 'angry' ? s * 0.4 : 0;
    add(g, box(), brow, [x, a.eyes === 'surprised' ? 0.25 : 0.19, 0.47], [0.19, 0.04, 0.05], [0, 0, tilt]);
    if (a.eyes === 'happy' || (a.eyes === 'wink' && s === 1)) {
      for (const k of sides) add(g, box(), DARK, [x + k * 0.04, 0.06, 0.49], [0.1, 0.035, 0.03], [0, 0, -k * 0.6]);
      continue;
    }
    const big = a.eyes === 'surprised' ? 1.3 : 1;
    add(g, ico(), '#ffffff', [x, 0.06, 0.455], [0.1 * big, 0.07 * big, 0.045]);
    add(g, gem(), c.eye, [x, 0.06, 0.5], [0.05, 0.055, 0.025]);
    add(g, box(), '#0c0c0e', [x, 0.06, 0.525], [0.028, 0.028, 0.01]);
    if (a.eyes === 'sleepy') add(g, box(), tint(c.skin, -0.14), [x, 0.11, 0.5], [0.22, 0.07, 0.07]);
  }
  mouth(g, a.mouth);
}

function mouth(g: Group, style: HumanAvatar['mouth']) {
  const y = -0.26;
  const z = 0.45;
  const line = (x: number, dy: number, w: number, tilt = 0) => add(g, box(), LIP, [x, y + dy, z], [w, 0.045, 0.05], [0, 0, tilt]);
  if (style === 'grin') {
    add(g, box(), LIP, [0, y, z - 0.01], [0.3, 0.13, 0.05]);
    add(g, box(), '#ffffff', [0, y + 0.01, z + 0.015], [0.26, 0.08, 0.04]);
  } else if (style === 'open') {
    add(g, ico(), '#5a1520', [0, y, z], [0.09, 0.11, 0.05]);
  } else if (style === 'smirk') {
    line(0.04, 0.01, 0.22, 0.25);
  } else if (style === 'neutral') {
    line(0, 0, 0.22);
  } else {
    const up = style === 'frown' ? -1 : 1;
    line(0, 0, 0.14);
    for (const s of sides) line(s * 0.11, up * 0.025, 0.11, s * up * 0.5);
    if (style === 'tongue') add(g, ico(), '#e0707a', [0.02, y - 0.06, z + 0.02], [0.07, 0.07, 0.03]);
  }
}

export function hair(g: Group, a: HumanAvatar, c: Colors) {
  const h = c.hair;
  const dark = tint(h, -0.18);
  const cap = (grow = 1) => add(g, dome(), h, [0, 0.14, -0.05], [0.57 * grow, 0.52 * grow, 0.57 * grow], [-0.3, 0, 0]);
  const back = (height: number, y: number) => add(g, tube(0.85, 7), dark, [0, y, -0.2], [0.55, height, 0.34]);
  const locks = (length: number) => {
    for (const s of sides) add(g, box(), h, [s * 0.52, 0.12 - length / 2, 0.02], [0.13, length, 0.36]);
  };

  switch (a.hair) {
    case 'bald':
      return;
    case 'afro':
      add(g, ball(), h, [0, 0.33, -0.17], [0.8, 0.68, 0.66]);
      return;
    case 'buzz':
      cap(0.95);
      return;
    case 'long':
      cap();
      back(1.2, -0.42);
      locks(0.75);
      return;
    case 'bob':
      cap();
      back(0.75, -0.2);
      locks(0.5);
      return;
    case 'short':
      cap();
      back(0.35, 0);
      return;
    case 'sidepart':
      cap();
      add(g, box(), h, [-0.13, 0.42, 0.34], [0.62, 0.14, 0.3], [0, 0, 0.22]);
      return;
    case 'spiky':
      cap();
      for (let i = 0; i < 7; i++) {
        const angle = (i - 3) * 0.32;
        add(g, cone(4), i % 2 ? dark : h, [Math.sin(angle) * 0.48, 0.3 + Math.cos(angle) * 0.34, i % 2 ? -0.18 : 0.06], [0.13, 0.36, 0.13], [0, 0, -angle]);
      }
      return;
    case 'mohawk':
      for (let i = 0; i < 6; i++) {
        const angle = 0.55 - i * 0.42;
        add(g, cone(4), i % 2 ? dark : h, [0, Math.cos(angle) * 0.66, Math.sin(angle) * 0.58], [0.09, 0.4, 0.14], [angle, 0, 0]);
      }
      return;
    case 'curly':
      cap();
      for (let i = 0; i < 16; i++) {
        const angle = (i / 16) * Math.PI * 2;
        const front = Math.cos(angle) > 0.5;
        add(g, ico(), i % 2 ? h : dark, [Math.sin(angle) * 0.5, front ? 0.45 : i % 3 ? 0.12 : -0.12, Math.cos(angle) * 0.46 - 0.04], 0.17, [i, i, 0]);
      }
      return;
    case 'bun':
      cap();
      add(g, ball(), dark, [0, 0.66, -0.28], 0.24);
      return;
    case 'ponytail':
      cap();
      add(g, ico(), dark, [0, 0.3, -0.56], 0.16);
      add(g, cone(6), h, [0, -0.12, -0.7], [0.2, 0.8, 0.2], [Math.PI - 0.25, 0, 0]);
      return;
    case 'pigtails':
      cap();
      for (const s of sides) {
        add(g, ico(), dark, [s * 0.58, 0.18, -0.1], 0.14);
        add(g, cone(6), h, [s * 0.68, -0.18, -0.1], [0.18, 0.6, 0.18], [Math.PI, 0, s * 0.3]);
      }
      return;
  }
}

export function beard(g: Group, a: HumanAvatar, c: Colors) {
  const color = tint(c.hair, -0.1);
  if (a.beard === 'stubble') add(g, ball(), tint(c.skin, -0.35), [0, -0.2, 0.08], [0.47, 0.34, 0.43], [0, 0, 0], 0.45);
  if (a.beard === 'mustache' || a.beard === 'beard')
    for (const s of sides) add(g, box(), color, [s * 0.09, -0.18, 0.5], [0.19, 0.07, 0.07], [0, 0, -s * 0.3]);
  if (a.beard === 'goatee') add(g, cone(5), color, [0, -0.47, 0.37], [0.15, 0.24, 0.1], [Math.PI, 0, 0]);
  if (a.beard === 'beard') {
    add(g, ico(), color, [0, -0.46, 0.21], [0.4, 0.25, 0.3]);
    for (const s of sides) add(g, box(), color, [s * 0.44, -0.2, 0.1], [0.12, 0.42, 0.34], [0, 0, s * 0.3]);
  }
}

export function hat(g: Group, a: HumanAvatar, c: Colors) {
  const h = c.hat;
  const dark = tint(h, -0.25);
  switch (a.hat) {
    case 'vueltiao':
      add(g, tube(1, 12), '#efe2bd', [0, 0.44, 0], [0.95, 0.06, 0.95]);
      add(g, tube(1, 12), '#2b2118', [0, 0.48, 0], [0.72, 0.03, 0.72]);
      add(g, tube(1, 12), '#efe2bd', [0, 0.5, 0], [0.62, 0.03, 0.62]);
      add(g, tube(0.85, 10), '#efe2bd', [0, 0.68, 0], [0.46, 0.36, 0.46]);
      for (const y of [0.57, 0.72]) add(g, tube(1, 10), '#2b2118', [0, y, 0], [0.47, 0.07, 0.47]);
      return;
    case 'propeller':
      add(g, dome(), h, [0, 0.26, -0.02], [0.6, 0.46, 0.6]);
      add(g, dome(), '#facc15', [0, 0.27, -0.02], [0.3, 0.47, 0.61]);
      add(g, box(), '#6b7280', [0, 0.8, 0], [0.05, 0.18, 0.05]);
      add(g, box(), '#ef4444', [0.2, 0.9, 0], [0.36, 0.04, 0.13], [0.2, 0, 0]);
      add(g, box(), '#3b82f6', [-0.2, 0.9, 0], [0.36, 0.04, 0.13], [-0.2, 0, 0]);
      return;
    case 'unicorn':
      add(g, cone(8), '#fff1f8', [0, 0.92, 0.22], [0.14, 0.75, 0.14], [0.2, 0, 0]);
      for (let i = 0; i < 4; i++) add(g, ring(0.2, 8), '#f472b6', [0, 0.66 + i * 0.15, 0.17 + i * 0.03], 0.12 - i * 0.022, [Math.PI / 2 + 0.2, 0, 0]);
      for (const s of sides) add(g, cone(4), '#f9a8d4', [s * 0.33, 0.66, 0], [0.13, 0.3, 0.09], [0, 0, -s * 0.3]);
      return;
    case 'graduation':
      add(g, tube(0.9, 9), '#1b1b1f', [0, 0.5, -0.02], [0.45, 0.24, 0.45]);
      add(g, box(), '#1b1b1f', [0, 0.66, -0.02], [1.1, 0.07, 1.1], [0, Math.PI / 4, 0]);
      add(g, box(), '#f2c230', [0.45, 0.45, 0.25], [0.05, 0.42, 0.05]);
      add(g, ico(), '#f2c230', [0.45, 0.22, 0.25], 0.08);
      return;
    case 'cap':
      add(g, dome(), h, [0, 0.26, -0.02], [0.6, 0.46, 0.6]);
      add(g, box(), dark, [0, 0.28, 0.66], [0.6, 0.06, 0.42], [0.1, 0, 0]);
      return;
    case 'beanie':
      add(g, dome(), h, [0, 0.22, -0.04], [0.61, 0.62, 0.61], [-0.15, 0, 0]);
      add(g, ring(0.14, 9), dark, [0, 0.27, -0.03], [0.55, 0.55, 0.7], [Math.PI / 2 - 0.15, 0, 0]);
      add(g, ico(), tint(h, 0.2), [0, 0.88, -0.14], 0.15);
      return;
    case 'tophat':
      add(g, tube(1, 9), '#1b1b1f', [0, 0.46, 0], [0.74, 0.07, 0.74]);
      add(g, tube(1.08, 9), h, [0, 0.82, 0], [0.45, 0.7, 0.45]);
      add(g, tube(1, 9), '#c0392b', [0, 0.57, 0], [0.47, 0.14, 0.47]);
      return;
    case 'crown':
      add(g, tube(1.12, 8), '#f2c230', [0, 0.55, 0], [0.45, 0.22, 0.45]);
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        add(g, cone(4), '#f2c230', [Math.sin(angle) * 0.46, 0.76, Math.cos(angle) * 0.46], [0.1, 0.24, 0.1]);
      }
      add(g, gem(), h, [0, 0.55, 0.49], 0.09);
      return;
    case 'headband':
      add(g, ring(0.09, 10), h, [0, 0.27, -0.02], [0.53, 0.52, 0.8], [Math.PI / 2 - 0.1, 0, 0]);
      return;
    case 'wizard':
      add(g, tube(1, 9), dark, [0, 0.44, 0], [0.82, 0.06, 0.82]);
      add(g, cone(8), h, [0, 1.02, -0.02], [0.52, 1.15, 0.52], [-0.08, 0, 0]);
      add(g, gem(), '#facc15', [0, 0.82, 0.38], 0.12);
      return;
    case 'pirate':
      add(g, dome(), '#1f2937', [0, 0.28, 0], [0.62, 0.56, 0.6]);
      add(g, tube(0.8, 3), '#111827', [0, 0.45, 0], [0.95, 0.14, 0.75]);
      add(g, ico(), '#f3f4f6', [0, 0.62, 0.52], [0.11, 0.11, 0.05]);
      return;
    case 'viking':
      add(g, dome(), '#9aa3ad', [0, 0.22, 0], [0.62, 0.6, 0.62]);
      add(g, ring(0.1, 10), '#6b7280', [0, 0.25, 0], [0.58, 0.58, 0.8], [Math.PI / 2, 0, 0]);
      for (const s of sides) add(g, cone(5), '#f5e6c8', [s * 0.7, 0.66, 0], [0.13, 0.62, 0.13], [0, 0, -s * 0.75]);
      return;
    case 'cowboy':
      add(g, tube(1, 10), dark, [0, 0.42, 0], [0.95, 0.06, 0.78]);
      add(g, tube(0.75, 7), h, [0, 0.66, 0], [0.5, 0.45, 0.46]);
      add(g, tube(1, 7), tint(h, -0.45), [0, 0.49, 0], [0.51, 0.1, 0.47]);
      return;
    case 'chef':
      add(g, tube(1, 9), '#f3f4f6', [0, 0.6, 0], [0.44, 0.42, 0.44]);
      for (const [x, y, z] of [[-0.27, 0.92, 0], [0.27, 0.92, 0], [0, 1.02, 0.08], [0, 0.95, -0.2]] as const) add(g, ball(), '#ffffff', [x, y, z], 0.3);
      return;
    case 'party':
      add(g, cone(8), h, [0.08, 0.93, 0], [0.34, 0.85, 0.34], [0, 0, -0.14]);
      add(g, ico(), '#facc15', [0.14, 1.36, 0], 0.13);
      return;
    case 'helmet':
      add(g, ball(), h, [0, 0.3, -0.06], [0.66, 0.48, 0.66]);
      add(g, box(), '#f3f4f6', [0, 0.77, -0.06], [0.14, 0.06, 0.9]);
      return;
    case 'catears':
      for (const s of sides) {
        add(g, cone(4), h, [s * 0.34, 0.68, 0], [0.22, 0.4, 0.14], [0, 0, -s * 0.3]);
        add(g, cone(4), '#f9a8d4', [s * 0.34, 0.66, 0.08], [0.11, 0.24, 0.06], [0, 0, -s * 0.3]);
      }
      return;
    case 'santa':
      add(g, ring(0.16, 10), '#f9fafb', [0, 0.33, -0.02], [0.53, 0.52, 0.75], [Math.PI / 2 - 0.1, 0, 0]);
      add(g, cone(8), '#c0392b', [0.14, 0.78, -0.06], [0.5, 0.78, 0.5], [-0.15, 0, -0.35]);
      add(g, ico(), '#ffffff', [0.42, 1.1, -0.13], 0.15);
      return;
  }
}

export function glasses(g: Group, a: HumanAvatar) {
  const z = 0.56;
  const bridge = (color = DARK) => add(g, box(), color, [0, 0.07, z], [0.14, 0.035, 0.03]);
  const arms = (color = DARK) => {
    for (const s of sides) add(g, box(), color, [s * 0.46, 0.07, 0.3], [0.035, 0.035, 0.5], [0, s * 0.4, 0]);
  };
  switch (a.glasses) {
    case 'round':
    case 'square':
      for (const s of sides)
        add(g, ring(0.14, a.glasses === 'round' ? 9 : 4), DARK, [s * 0.2, 0.06, z], a.glasses === 'round' ? 0.13 : 0.16, [0, 0, Math.PI / 4]);
      bridge();
      arms();
      return;
    case 'sunglasses':
      for (const s of sides) add(g, box(), '#101014', [s * 0.21, 0.05, z], [0.28, 0.17, 0.05]);
      bridge();
      arms();
      return;
    case 'visor':
      add(g, box(), '#22d3ee', [0, 0.06, z], [0.88, 0.2, 0.05], [0, 0, 0], 0.6);
      arms('#0e7490');
      return;
    case 'pixel':
      for (const s of sides)
        for (const [dx, dy, w] of [[0, 0.11, 0.34], [-0.02, 0.04, 0.28], [-0.05, -0.03, 0.18]] as const)
          add(g, box(), '#0b0b0e', [s * 0.21 + s * dx, dy, z], [w, 0.075, 0.05]);
      for (const s of sides) add(g, box(), '#ffffff', [s * 0.27, 0.11, z + 0.03], [0.07, 0.05, 0.01]);
      bridge('#0b0b0e');
      arms('#0b0b0e');
      return;
    case 'ski':
      add(g, box(), '#f97316', [0, 0.07, z - 0.02], [0.86, 0.32, 0.05]);
      add(g, box(), '#38bdf8', [0, 0.07, z + 0.01], [0.74, 0.22, 0.04]);
      add(g, box(), '#e0f2fe', [-0.2, 0.12, z + 0.035], [0.14, 0.04, 0.01], [0, 0, 0.4]);
      arms('#f97316');
      return;
    case 'monocle':
      add(g, ring(0.12, 10), '#d4a020', [0.2, 0.06, z], 0.14);
      add(g, box(), '#d4a020', [0.33, -0.28, z - 0.04], [0.02, 0.5, 0.02], [0, 0, 0.12]);
      return;
    case 'heart':
      for (const s of sides) {
        for (const k of sides) add(g, ico(), '#f43f5e', [s * 0.2 + k * 0.05, 0.1, z], [0.09, 0.08, 0.035]);
        add(g, cone(4), '#f43f5e', [s * 0.2, 0.0, z], [0.13, 0.13, 0.035], [Math.PI, 0, 0]);
      }
      bridge();
      return;
    case 'star':
      for (const s of sides)
        for (let i = 0; i < 5; i++) {
          const angle = (i / 5) * Math.PI * 2;
          add(g, cone(3), '#facc15', [s * 0.22 + Math.sin(angle) * 0.085, 0.06 + Math.cos(angle) * 0.085, z], [0.06, 0.12, 0.03], [0, 0, -angle]);
        }
      bridge('#b45309');
      return;
    case 'cinema':
      add(g, box(), '#f3f4f6', [0, 0.06, z - 0.015], [0.86, 0.22, 0.03]);
      add(g, box(), '#ef4444', [-0.2, 0.06, z + 0.01], [0.26, 0.13, 0.03]);
      add(g, box(), '#22d3ee', [0.2, 0.06, z + 0.01], [0.26, 0.13, 0.03]);
      arms('#f3f4f6');
      return;
  }
}

/** Accesorios que van en la cara o la cabeza (los de cuello se arman con el cuerpo). */
export function headWear(g: Group, a: HumanAvatar) {
  switch (a.accessory) {
    case 'clownnose':
      add(g, ball(), '#ef4444', [0, -0.07, 0.6], 0.13);
      return;
    case 'pacifier':
      add(g, tube(1, 10), '#60a5fa', [0, -0.27, 0.52], [0.17, 0.05, 0.17], [Math.PI / 2, 0, 0]);
      add(g, ring(0.2, 10), '#facc15', [0, -0.31, 0.58], 0.09);
      return;
    case 'earring':
      for (const s of sides) add(g, gem(), '#f2c230', [s * 0.57, -0.19, 0], [0.07, 0.1, 0.07]);
      return;
    case 'eyepatch':
      add(g, box(), '#111114', [0.2, 0.07, 0.54], [0.23, 0.17, 0.05]);
      add(g, ring(0.03, 14), '#111114', [0, 0.14, 0], [0.54, 0.54, 0.54], [Math.PI / 2, -0.25, 0]);
      return;
    case 'headphones':
      add(g, ring(0.09, 12, Math.PI), '#26262c', [0, 0.02, 0], [0.64, 0.68, 0.7]);
      for (const s of sides) add(g, tube(1, 8), '#e5484d', [s * 0.62, 0, 0], [0.2, 0.16, 0.2], [0, 0, Math.PI / 2]);
      return;
    case 'halo':
      add(g, ring(0.1, 14), '#ffe27a', [0, 0.95, 0], [0.4, 0.4, 0.5], [Math.PI / 2, 0, 0]);
      return;
    case 'flower':
      for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * Math.PI * 2;
        add(g, ico(), '#f472b6', [-0.45 + Math.sin(angle) * 0.1, 0.36 + Math.cos(angle) * 0.1, 0.34], 0.085);
      }
      add(g, ico(), '#facc15', [-0.45, 0.36, 0.41], 0.065);
      return;
    case 'mask':
      add(g, box(), '#8fd0e8', [0, -0.21, 0.5], [0.52, 0.3, 0.09]);
      for (const s of sides) add(g, box(), '#e5e7eb', [s * 0.39, -0.14, 0.34], [0.03, 0.03, 0.42], [0, s * 0.6, 0]);
      return;
  }
}
