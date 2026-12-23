// Los objetos de las cajas en 3D low-poly. Cada arma se modela a lo largo de +x, con la empuñadura
// en el origen y la parte de arriba en +y; el acabado y el desgaste vienen de la skin.
import { Box3, Group, Vector3 } from 'three';
import { skinLook, type LootItem, type Weapon } from '@/shared/models/loot';
import { add, group, shapes, tint } from '@/shared/three/parts';

export type HeldSkin = Pick<LootItem, 'skinId' | 'wear' | 'seed'>;

const { box, gem, ico, ball, cone, tube, ring } = shapes;
type Vec = [number, number, number];

const WOOD = '#8a5a35';
const DARK = '#2b2f36';
const STEEL = '#c9ced6';

function mix(a: string, b: string, t: number) {
  const x = parseInt(a.slice(1), 16);
  const y = parseInt(b.slice(1), 16);
  const c = (shift: number) => Math.round(((x >> shift) & 255) * (1 - t) + ((y >> shift) & 255) * t).toString(16).padStart(2, '0');
  return `#${c(16)}${c(8)}${c(0)}`;
}

/** Devuelve cómo pintar una pieza con el acabado de la skin. */
function painter(g: Group, skin: HeldSkin) {
  const { pattern, colors } = skinLook(skin.skinId);
  let x = skin.seed + 1;
  const random = () => (x = (x * 16807) % 2147483647) / 2147483647;
  // El desgaste apaga el color hacia el gris del metal pelado.
  const worn = (color: string) => mix(color, '#8f8b84', skin.wear * 0.6);
  const [main, accent] = [worn(colors[0]), worn(colors[1])];

  return (center: Vec, size: Vec) => {
    const [cx, cy, cz] = center;
    const [w, h, d] = size;
    if (pattern === 'fade') {
      for (let i = 0; i < 5; i++) add(g, box(), mix(main, accent, i / 4), [cx - w / 2 + (w / 5) * (i + 0.5), cy, cz], [w / 5 + 0.002, h, d]);
    } else add(g, box(), main, center, size);
    // Las marcas van en las dos caras.
    const mark = (px: number, py: number, mw: number, mh: number, color: string, turn = 0) =>
      add(g, box(), color, [px, py, cz], [mw, mh, d * 1.08], [0, 0, turn]);
    const at = (fraction: number, length: number) => fraction * length - length / 2;
    if (pattern === 'stripes') for (let i = 0; i < 4; i++) mark(cx + at((i + 0.5) / 4, w), cy, w * 0.07, h * 0.96, accent);
    if (pattern === 'tiger') for (let i = 0; i < 4; i++) mark(cx + at((i + 0.5) / 4, w), cy + (i % 2 ? 1 : -1) * h * 0.18, w * 0.06, h * 0.66, accent, 0.45);
    if (pattern === 'camo') for (let i = 0; i < 5; i++) mark(cx + at(0.1 + random() * 0.8, w), cy + at(0.3 + random() * 0.4, h), w * 0.14, h * 0.4, accent, random());
    if (pattern === 'stars')
      for (let i = 0; i < 6; i++) add(g, gem(), i % 2 ? accent : '#ffffff', [cx + at(random(), w * 0.9), cy + at(random(), h * 0.8), cz + (i % 2 ? d : -d) / 2], 0.022);
    // rayones
    for (let i = 0; i < Math.round(skin.wear * 9); i++) mark(cx + at(random(), w * 0.9), cy + at(random(), h * 0.8), 0.07, 0.012, i % 2 ? '#3a3632' : '#e6e2da', random() - 0.5);
  };
}

const BUILDERS: Record<Weapon, (g: Group, paint: (center: Vec, size: Vec) => void) => void> = {
  revolver(g, paint) {
    add(g, box(), WOOD, [-0.04, -0.14, 0], [0.16, 0.34, 0.12], [0, 0, -0.3]);
    paint([0.14, 0.08, 0], [0.34, 0.18, 0.13]);
    add(g, tube(1, 7), DARK, [0.17, 0.07, 0], [0.11, 0.2, 0.11], [0, 0, Math.PI / 2]);
    paint([0.54, 0.12, 0], [0.48, 0.1, 0.09]);
    add(g, box(), DARK, [0.74, 0.19, 0], [0.05, 0.06, 0.03]);
    add(g, ring(0.2, 8), DARK, [0.14, -0.06, 0], 0.08);
  },
  knife(g, paint) {
    add(g, box(), DARK, [0, 0, 0], [0.34, 0.11, 0.09]);
    add(g, box(), '#e0a100', [0.19, 0, 0], [0.05, 0.24, 0.12]);
    paint([0.48, 0.01, 0], [0.52, 0.16, 0.035]);
    add(g, cone(4), STEEL, [0.84, 0.01, 0], [0.08, 0.2, 0.025], [0, 0, -Math.PI / 2]);
  },
  rifle(g, paint) {
    paint([-0.4, -0.05, 0], [0.45, 0.2, 0.1]);
    paint([0.18, 0.02, 0], [0.72, 0.18, 0.12]);
    add(g, tube(1, 6), DARK, [0.86, 0.05, 0], [0.04, 0.68, 0.04], [0, 0, Math.PI / 2]);
    add(g, box(), DARK, [0.32, -0.2, 0], [0.13, 0.32, 0.08], [0, 0, 0.25]);
    add(g, box(), WOOD, [0, -0.15, 0], [0.11, 0.22, 0.09], [0, 0, -0.35]);
    add(g, tube(1, 8), DARK, [0.14, 0.19, 0], [0.07, 0.34, 0.07], [0, 0, Math.PI / 2]);
  },
  axe(g, paint) {
    add(g, tube(1, 6), WOOD, [0.36, 0, 0], [0.055, 1.05, 0.055], [0, 0, Math.PI / 2]);
    paint([0.78, 0.14, 0], [0.24, 0.3, 0.09]);
    paint([0.78, 0.34, 0], [0.4, 0.14, 0.06]);
    add(g, box(), STEEL, [0.78, 0.43, 0], [0.46, 0.05, 0.04]);
    add(g, cone(4), DARK, [0.78, -0.14, 0], [0.07, 0.18, 0.07], [Math.PI, 0, 0]);
  },
  katana(g, paint) {
    add(g, box(), DARK, [-0.08, 0, 0], [0.42, 0.09, 0.08]);
    for (const x of [-0.2, -0.08, 0.04]) add(g, box(), '#c0392b', [x, 0, 0], [0.04, 0.1, 0.09], [0, 0, 0.6]);
    add(g, tube(1, 8), '#e0a100', [0.16, 0, 0], [0.13, 0.04, 0.13], [0, 0, Math.PI / 2]);
    paint([0.54, 0.02, 0], [0.7, 0.09, 0.03]);
    paint([1.18, 0.07, 0], [0.6, 0.085, 0.03]);
    add(g, cone(3), STEEL, [1.55, 0.1, 0], [0.05, 0.16, 0.02], [0, 0, -Math.PI / 2 + 0.1]);
  },
  blaster(g, paint) {
    add(g, box(), DARK, [-0.02, -0.16, 0], [0.15, 0.34, 0.12], [0, 0, -0.25]);
    paint([0.2, 0.09, 0], [0.5, 0.26, 0.17]);
    add(g, tube(0.7, 8), STEEL, [0.6, 0.09, 0], [0.11, 0.32, 0.11], [0, 0, -Math.PI / 2]);
    for (const x of [0.52, 0.62, 0.72]) add(g, ring(0.25, 8), '#5ad1ff', [x, 0.09, 0], 0.11, [0, Math.PI / 2, 0]);
    add(g, ball(), '#5ad1ff', [0.82, 0.09, 0], 0.08);
    add(g, box(), '#f43f8e', [0.1, 0.26, 0], [0.22, 0.09, 0.05]);
  },
  hammer(g, paint) {
    add(g, tube(1, 6), WOOD, [0.34, 0, 0], [0.055, 1.0, 0.055], [0, 0, Math.PI / 2]);
    paint([0.84, 0, 0], [0.28, 0.56, 0.26]);
    for (const y of [-0.3, 0.3]) add(g, box(), STEEL, [0.84, y, 0], [0.33, 0.07, 0.3]);
    add(g, ico(), '#e0a100', [-0.19, 0, 0], 0.08);
  },
  pan(g, paint) {
    add(g, box(), DARK, [0.14, 0, 0], [0.66, 0.08, 0.07]);
    add(g, tube(1.15, 10), DARK, [0.78, 0, 0], [0.34, 0.09, 0.34], [Math.PI / 2, 0, 0]);
    paint([0.78, 0, 0], [0.4, 0.4, 0.13]);
    add(g, ico(), '#ffd86b', [0.8, 0.02, 0.08], [0.11, 0.11, 0.03]);
    add(g, ico(), '#ffffff', [0.8, 0.02, 0.07], [0.19, 0.15, 0.02]);
  },
  chancla(g, paint) {
    // de cara: la suela en el plano x-y, con las tiras y la florecita al frente
    paint([0.36, 0, 0], [0.62, 0.32, 0.1]);
    paint([0.73, 0, 0], [0.14, 0.25, 0.1]);
    paint([-0.0, 0, 0], [0.12, 0.23, 0.1]);
    add(g, box(), DARK, [0.34, 0, -0.07], [0.86, 0.27, 0.05]);
    for (const s of [-1, 1]) add(g, box(), '#f4f5f7', [0.45, s * 0.08, 0.08], [0.34, 0.06, 0.05], [0, 0, -s * 0.5]);
    add(g, ico(), '#facc15', [0.62, 0, 0.1], 0.07);
  },
  guitar(g, paint) {
    add(g, box(), WOOD, [0.2, 0, 0], [0.66, 0.09, 0.07]);
    add(g, box(), DARK, [-0.19, 0.01, 0], [0.18, 0.17, 0.06]);
    paint([0.66, 0, 0], [0.32, 0.36, 0.12]);
    paint([0.97, 0, 0], [0.36, 0.5, 0.12]);
    add(g, tube(1, 9), DARK, [0.82, 0, 0.065], [0.09, 0.02, 0.09], [Math.PI / 2, 0, 0]);
    for (const y of [-0.025, 0.025]) add(g, box(), '#e6e2da', [0.45, y, 0.075], [1.15, 0.008, 0.008]);
  },
  wand(g, paint) {
    add(g, ico(), '#e0a100', [-0.16, 0, 0], 0.07);
    paint([0.34, 0, 0], [0.96, 0.07, 0.07]);
    add(g, gem(), '#ffe27a', [0.98, 0, 0], [0.17, 0.17, 0.08]);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      add(g, cone(4), '#ffe27a', [0.98 + Math.sin(a) * 0.17, Math.cos(a) * 0.17, 0], [0.07, 0.18, 0.05], [0, 0, -a]);
    }
    for (const [x, y] of [[1.2, 0.26], [0.78, 0.3], [1.28, -0.16]] as const) add(g, gem(), '#5ad1ff', [x, y, 0], 0.05);
  },
  bat(g, paint) {
    add(g, ico(), DARK, [-0.18, 0, 0], 0.08);
    add(g, tube(1, 7), DARK, [0, 0, 0], [0.055, 0.34, 0.055], [0, 0, Math.PI / 2]);
    paint([0.42, 0, 0], [0.5, 0.13, 0.13]);
    paint([0.9, 0, 0], [0.48, 0.19, 0.19]);
    add(g, ico(), tint(WOOD, 0.1), [1.14, 0, 0], [0.07, 0.1, 0.1]);
  },
};

export function buildWeapon(skin: HeldSkin): Group {
  const g = new Group();
  BUILDERS[skinLook(skin.skinId).weapon](g, painter(g, skin));
  return g;
}

/** Centra el arma en el origen (para colgarla o exhibirla). */
export function centered(weapon: Group) {
  const center = new Box3().setFromObject(weapon).getCenter(new Vector3());
  weapon.position.sub(center);
  return weapon;
}

/** Pone el arma donde tiene sentido: en la mano, terciada a la espalda o montada en el vehículo. */
export function equipWeapon(model: Group, skin: HeldSkin) {
  const { weapon } = skinLook(skin.skinId);
  const item = buildWeapon(skin);
  const hand = model.getObjectByName('armR') as Group | undefined;

  if (!hand) {
    const mount = group(model, 'held', [1.05, 1.5, 0.2]);
    mount.rotation.y = -Math.PI / 2;
    mount.add(centered(item));
  } else if (weapon === 'rifle' || weapon === 'katana' || weapon === 'guitar') {
    const back = group(model, 'held', [0.2, 2.1, -0.38]);
    back.rotation.z = 0.72;
    back.scale.setScalar(1.65);
    back.add(centered(item));
  } else {
    const grip = group(hand, 'held', [0.03, -0.96, 0.08]);
    if (weapon === 'revolver' || weapon === 'blaster') grip.rotation.y = -Math.PI / 2;
    else {
      // hojas y cabezas hacia arriba, inclinadas al frente y algo hacia afuera
      grip.rotation.set(0.5, -0.25, -0.2);
      item.rotation.z = Math.PI / 2;
    }
    grip.scale.setScalar(1.15);
    grip.add(item);
  }
}
