// Arma el modelo 3D completo de un personaje (o vehículo) a partir de su configuración. Pies en y = 0.
import { Group } from 'three';
import { PALETTE, type Avatar, type HumanAvatar } from '@/shared/models/avatar';
import { add, group, shapes, tint } from '@/shared/three/parts';
import { beard, face, glasses, hair, hat, headWear, type Colors } from '@/shared/three/head';

const { box, gem, ico, ball, dome, cone, tube, ring } = shapes;
const sides = [-1, 1] as const;
const PANTS = '#333a4a';
const SHOE = '#22242b';

function body(root: Group, a: HumanAvatar, c: Colors) {
  const female = a.sex === 'female';
  const style = a.clothes;
  const cloth = style === 'armor' ? '#9aa3ad' : style === 'vest' ? '#ecebe4' : c.cloth;
  const dress = style === 'dress';

  for (const s of sides) {
    const leg = group(root, s < 0 ? 'legL' : 'legR', [s * 0.19, 1.12, 0]);
    add(leg, tube(1.25, 6), dress ? c.skin : PANTS, [0, -0.52, 0], [0.12, 1.02, 0.12]);
    add(leg, box(), SHOE, [0, -1.04, 0.08], [0.25, 0.16, 0.4]);
  }

  add(root, tube(female ? 1.2 : 1.35, 7), cloth, [0, 1.62, 0], [female ? 0.32 : 0.34, 1.04, 0.25]);

  if (dress) add(root, cone(8), c.cloth, [0, 1.0, 0], [0.62, 0.85, 0.5]);
  if (style === 'robe') {
    add(root, tube(0.62, 8), c.cloth, [0, 0.82, 0], [0.56, 1.45, 0.44]);
    add(root, box(), '#f2c230', [0, 1.3, 0.34], [0.08, 1.3, 0.04], [-0.12, 0, 0]);
  }
  if (style === 'vest')
    for (const s of sides) add(root, box(), c.cloth, [s * 0.24, 1.62, 0.04], [0.24, 0.96, 0.5], [0, 0, s * 0.08]);
  if (style === 'hoodie') {
    add(root, dome(), tint(c.cloth, -0.2), [0, 2.0, -0.24], [0.36, 0.3, 0.28], [-1.9, 0, 0]);
    for (const s of sides) add(root, box(), '#ffffff', [s * 0.07, 1.84, 0.29], [0.028, 0.36, 0.028]);
  }
  if (style === 'suit') {
    add(root, cone(3), '#f4f4f4', [0, 1.84, 0.24], [0.2, 0.55, 0.07], [Math.PI, 0, 0]);
    add(root, box(), '#c0392b', [0, 1.74, 0.31], [0.08, 0.5, 0.03]);
  }
  if (style === 'armor') {
    for (const s of sides) add(root, ico(), '#7b838f', [s * 0.47, 2.05, 0], [0.22, 0.18, 0.22]);
    add(root, tube(1, 7), '#6b4f2a', [0, 1.18, 0], [0.37, 0.14, 0.28]);
    add(root, gem(), '#f2c230', [0, 1.72, 0.29], [0.1, 0.14, 0.05]);
  }
  if (style === 'sweater') add(root, box(), tint(c.cloth, 0.3), [0, 1.62, 0], [0.82, 0.16, 0.45]);
  if (style === 'sweater' || style === 'tshirt') add(root, ring(0.2, 9), tint(c.cloth, -0.2), [0, 2.13, 0], [0.18, 0.18, 0.2], [Math.PI / 2, 0, 0]);

  const longSleeve = style !== 'tshirt' && style !== 'dress';
  for (const s of sides) {
    const arm = group(root, s < 0 ? 'armL' : 'armR', [s * 0.47, 2.03, 0]);
    arm.rotation.z = s * 0.14;
    add(arm, tube(1.3, 6), cloth, [0, -0.24, 0], [0.11, 0.5, 0.11]);
    add(arm, tube(1.2, 6), longSleeve ? tint(cloth, -0.08) : c.skin, [0, -0.68, 0], [0.085, 0.42, 0.085]);
    add(arm, ico(), c.skin, [0, -0.96, 0], 0.12);
  }

  add(root, tube(1, 7), tint(c.skin, -0.12), [0, 2.2, 0], [0.16, 0.24, 0.16]);
  neckWear(root, a, c);
}

function neckWear(root: Group, a: HumanAvatar, c: Colors) {
  switch (a.accessory) {
    case 'chain':
      add(root, ring(0.14, 14), '#f2c230', [0, 1.94, 0.1], [0.33, 0.38, 0.3], [Math.PI / 2 + 0.75, 0, 0]);
      add(root, tube(1, 10), '#f2c230', [0, 1.57, 0.36], [0.2, 0.06, 0.2], [Math.PI / 2, 0, 0]);
      add(root, gem(), '#146c48', [0, 1.57, 0.41], [0.09, 0.11, 0.04]);
      return;
    case 'necklace':
      add(root, ring(0.07, 14), '#f2c230', [0, 2.04, 0.08], [0.27, 0.27, 0.27], [Math.PI / 2 + 0.5, 0, 0]);
      add(root, gem(), '#e0407a', [0, 1.86, 0.32], 0.08);
      return;
    case 'scarf':
      add(root, ring(0.42, 9), c.hat, [0, 2.14, 0], [0.25, 0.23, 0.25], [Math.PI / 2, 0, 0]);
      add(root, box(), tint(c.hat, 0.1), [0.14, 1.78, 0.34], [0.2, 0.68, 0.08], [0, 0, 0.1]);
      return;
    case 'bowtie':
      for (const s of sides) add(root, cone(4), '#c0392b', [s * 0.1, 2.02, 0.31], [0.09, 0.18, 0.07], [0, 0, s * (Math.PI / 2)]);
      add(root, ico(), '#8a2218', [0, 2.02, 0.32], 0.055);
      return;
    case 'medal':
      for (const s of sides) add(root, box(), s < 0 ? '#c0392b' : '#2d5fa8', [s * 0.08, 1.84, 0.31], [0.07, 0.44, 0.03], [0, 0, s * 0.35]);
      add(root, tube(1, 9), '#f2c230', [0, 1.58, 0.33], [0.13, 0.05, 0.13], [Math.PI / 2, 0, 0]);
      return;
    case 'tie':
      add(root, gem(), '#1d4ed8', [0, 2.03, 0.3], [0.08, 0.07, 0.05]);
      add(root, cone(4), '#2563eb', [0, 1.66, 0.32], [0.12, 0.66, 0.05], [Math.PI, 0, 0]);
      return;
  }
}

type PetStyle = Exclude<HumanAvatar['pet'], 'none'>;

const PET_COLORS: Record<PetStyle, [string, string]> = {
  dog: ['#c98b4a', '#6b4423'],
  cat: ['#9ca3af', '#6b7280'],
  rabbit: ['#f3f4f6', '#f9a8d4'],
  parrot: ['#dc2626', '#2563eb'],
  dragon: ['#22c55e', '#facc15'],
  panda: ['#f9fafb', '#1f2937'],
  owl: ['#a16207', '#fde68a'],
  phoenix: ['#f97316', '#facc15'],
  bear: ['#7c4a21', '#4a2a12'],
  fox: ['#f97316', '#fff7ed'],
  frog: ['#22c55e', '#4ade80'],
  penguin: ['#1f2937', '#f9fafb'],
  capybara: ['#a9754a', '#6b4a2f'],
  axolotl: ['#f9a8d4', '#ec4899'],
  duck: ['#fde047', '#f97316'],
};

/** Mascotas con silueta propia (no siguen la forma de bola y cabeza de las demás). */
function critter(g: Group, kind: 'capybara' | 'axolotl' | 'duck', main: string, accent: string) {
  if (kind === 'capybara') {
    add(g, ball(), main, [0, 0.33, -0.08], [0.3, 0.29, 0.42]);
    add(g, box(), main, [0, 0.62, 0.24], [0.34, 0.32, 0.4]);
    add(g, box(), accent, [0, 0.57, 0.46], [0.28, 0.2, 0.08]);
    for (const s of sides) {
      add(g, ico(), accent, [s * 0.14, 0.82, 0.12], 0.06);
      add(g, ico(), '#111114', [s * 0.18, 0.7, 0.34], 0.032);
      for (const z of [-0.3, 0.18]) add(g, box(), accent, [s * 0.17, 0.07, z], [0.11, 0.15, 0.13]);
    }
    // el limón de rigor en la cabeza
    add(g, ico(), '#fbbf24', [0, 0.88, 0.24], 0.11);
  } else if (kind === 'axolotl') {
    add(g, ball(), main, [0, 0.24, -0.05], [0.22, 0.2, 0.3]);
    add(g, ball(), main, [0, 0.54, 0.1], [0.32, 0.22, 0.24]);
    for (const s of sides) {
      for (let i = -1; i <= 1; i++) add(g, cone(4), accent, [s * 0.36, 0.58 + i * 0.13, 0.06], [0.05, 0.24, 0.04], [0, 0, -s * (1.57 - i * 0.5)]);
      add(g, ico(), '#111114', [s * 0.16, 0.57, 0.31], 0.038);
      add(g, box(), main, [s * 0.18, 0.05, 0.05], [0.09, 0.11, 0.12]);
    }
    add(g, box(), accent, [0, 0.47, 0.33], [0.16, 0.025, 0.02]);
    add(g, cone(4), accent, [0, 0.24, -0.44], [0.07, 0.36, 0.14], [-1.5, 0, 0]);
  } else {
    add(g, ball(), main, [0, 0.27, -0.03], [0.25, 0.23, 0.31]);
    add(g, ball(), main, [0, 0.62, 0.11], 0.19);
    add(g, box(), accent, [0, 0.57, 0.33], [0.17, 0.06, 0.17]);
    for (const s of sides) {
      add(g, ico(), '#111114', [s * 0.09, 0.67, 0.27], 0.032);
      add(g, box(), main, [s * 0.25, 0.3, -0.04], [0.05, 0.19, 0.26], [0.2, 0, s * 0.2]);
      add(g, box(), accent, [s * 0.1, 0.03, 0.08], [0.12, 0.05, 0.18]);
    }
    add(g, cone(4), main, [0, 0.4, -0.34], [0.11, 0.2, 0.07], [-0.9, 0, 0]);
  }
}

function petModel(root: Group, kind: PetStyle) {
  const g = group(root, 'pet');
  const [main, accent] = PET_COLORS[kind];
  if (kind === 'capybara' || kind === 'axolotl' || kind === 'duck') return critter(g, kind, main, accent);
  const bird = kind === 'parrot' || kind === 'owl' || kind === 'penguin' || kind === 'phoenix';
  add(g, ball(), main, [0, 0.27, 0], [0.24, 0.29, 0.22]);
  add(g, ball(), main, [0, 0.66, 0.04], [0.23, 0.21, 0.21]);
  for (const s of sides) {
    const eyeSize = kind === 'owl' ? 0.07 : 0.035;
    if (kind === 'panda') add(g, ico(), accent, [s * 0.09, 0.69, 0.22], [0.075, 0.09, 0.03]);
    if (kind === 'owl' || kind === 'frog') add(g, ico(), '#ffffff', [s * 0.1, kind === 'frog' ? 0.86 : 0.7, 0.18], 0.095);
    add(g, ico(), '#111114', [s * 0.09, kind === 'frog' ? 0.87 : 0.7, 0.26], eyeSize);
    add(g, box(), bird ? '#f59e0b' : tint(main, -0.2), [s * 0.11, 0.03, 0.08], [0.11, 0.07, 0.17]);
    if (kind === 'cat' || kind === 'fox') add(g, cone(4), accent === '#fff7ed' ? main : accent, [s * 0.15, 0.9, 0], [0.09, 0.2, 0.06], [0, 0, -s * 0.35]);
    if (kind === 'dog') add(g, box(), accent, [s * 0.24, 0.66, 0], [0.09, 0.26, 0.13], [0, 0, s * 0.25]);
    if (kind === 'rabbit') add(g, box(), main, [s * 0.09, 1.02, 0], [0.09, 0.38, 0.06], [0, 0, -s * 0.12]);
    if (kind === 'bear' || kind === 'panda') add(g, ico(), accent, [s * 0.16, 0.84, 0], 0.085);
    if (bird) add(g, box(), kind === 'penguin' ? main : accent, [s * 0.26, 0.3, 0], [0.07, 0.34, 0.2], [0, 0, s * 0.35]);
    if (kind === 'dragon') {
      add(g, cone(3), '#15803d', [s * 0.34, 0.46, -0.14], [0.24, 0.44, 0.04], [0, 0, -s * 1.1]);
      add(g, cone(4), accent, [s * 0.11, 0.9, 0], [0.05, 0.17, 0.05], [0, 0, -s * 0.3]);
    }
  }
  if (bird) add(g, cone(4), '#f59e0b', [0, 0.62, 0.28], [0.07, 0.14, 0.07], [Math.PI / 2, 0, 0]);
  else add(g, ico(), kind === 'fox' ? accent : tint(main, 0.3), [0, 0.6, 0.22], [0.11, 0.075, 0.08]);
  if (kind === 'penguin') add(g, ball(), accent, [0, 0.26, 0.09], [0.17, 0.23, 0.15]);
  if (kind === 'phoenix') add(g, cone(5), accent, [0, 0.99, -0.02], [0.08, 0.3, 0.08]);
  if (kind === 'fox' || kind === 'cat' || kind === 'dog' || kind === 'dragon')
    add(g, cone(5), kind === 'fox' ? main : tint(main, -0.1), [0, 0.26, -0.34], [0.11, 0.46, 0.11], [-1.15, 0, 0]);
}

function apache(root: Group) {
  const olive = '#55683f';
  const g = group(root, 'vehicle', [0, 1.55, 0]);
  add(g, ball(), olive, [0, 0, 0.1], [0.55, 0.5, 0.95]);
  add(g, ball(), '#7fb8d8', [0, 0.14, 0.72], [0.34, 0.3, 0.42]);
  add(g, box(), tint(olive, -0.2), [0, 0.1, -1.15], [0.18, 0.18, 1.1]);
  add(g, box(), olive, [0, 0.38, -1.65], [0.08, 0.6, 0.28]);
  add(g, box(), '#2b2f22', [0, 0.62, 0.05], [0.14, 0.3, 0.14]);
  const rotor = group(g, 'rotor', [0, 0.8, 0.05]);
  add(rotor, box(), '#1a1d14', [0, 0, 0], [2.5, 0.04, 0.16]);
  add(rotor, box(), '#1a1d14', [0, 0, 0], [0.16, 0.04, 2.5]);
  for (const s of sides) {
    add(g, box(), '#6b6f66', [s * 0.72, -0.12, 0.1], [0.5, 0.08, 0.34]);
    add(g, tube(1, 7), '#3a3d36', [s * 0.82, -0.27, 0.1], [0.13, 0.55, 0.13], [Math.PI / 2, 0, 0]);
    add(g, box(), '#2b2f22', [s * 0.42, -0.68, 0.1], [0.08, 0.08, 1.6]);
    add(g, box(), '#2b2f22', [s * 0.36, -0.52, 0.1], [0.06, 0.34, 0.06], [0, 0, s * 0.3]);
  }
}

function motorcycle(root: Group) {
  const red = '#c0392b';
  const g = group(root, 'vehicle', [0, 0.62, 0]);
  for (const z of [-0.85, 0.85]) {
    const wheel = group(g, 'wheel', [0, 0, z]);
    add(wheel, ring(0.26, 12), '#1b1b20', [0, 0, 0], 0.48, [0, Math.PI / 2, 0]);
    add(wheel, tube(1, 6), '#a8adb5', [0, 0, 0], [0.22, 0.14, 0.22], [0, 0, Math.PI / 2]);
    add(wheel, box(), '#d0d4da', [0, 0, 0], [0.05, 0.84, 0.05]);
    add(wheel, box(), '#d0d4da', [0, 0, 0], [0.05, 0.05, 0.84]);
  }
  add(g, box(), '#5a5f69', [0, 0.12, 0], [0.4, 0.44, 0.62]);
  add(g, ball(), red, [0, 0.52, 0.2], [0.33, 0.28, 0.55]);
  add(g, box(), '#1d1d22', [0, 0.52, -0.42], [0.34, 0.14, 0.6]);
  add(g, cone(4), tint(red, -0.2), [0, 0.6, -0.9], [0.24, 0.55, 0.16], [-Math.PI / 2, 0, 0]);
  for (const s of sides) add(g, box(), '#8a909b', [s * 0.17, 0.44, 0.73], [0.07, 1.0, 0.07], [-0.3, 0, 0]);
  add(g, box(), '#1d1d22', [0, 0.95, 0.55], [0.85, 0.08, 0.08]);
  add(g, ico(), '#ffe27a', [0, 0.76, 0.76], 0.16);
  add(g, tube(1, 7), '#b9bec6', [0.3, 0.02, -0.55], [0.09, 0.9, 0.09], [Math.PI / 2, 0, 0]);
}

/** Rueda con el nombre que el animador hace girar. */
function smallWheel(g: Group, x: number, z: number, r = 0.24) {
  const wheel = group(g, 'wheel', [x, r, z]);
  add(wheel, tube(1, 8), '#1b1b20', [0, 0, 0], [r, 0.14, r], [0, 0, Math.PI / 2]);
  add(wheel, box(), '#c9ced6', [0, 0, 0], [0.16, r * 1.5, 0.05]);
}

// Sátiras de la vida moderna: consumismo, influencers, adicción al café y el "ya casi llego".
function cart(root: Group) {
  const metal = '#aab3bd';
  const g = group(root, 'vehicle');
  for (const s of sides) for (const z of [-0.6, 0.6]) smallWheel(g, s * 0.65, z, 0.2);
  add(g, box(), tint(metal, -0.25), [0, 0.55, 0], [1.2, 0.1, 1.3]);
  add(g, box(), metal, [0, 0.95, 0], [1.3, 0.08, 1.45]);
  for (const s of sides) {
    for (let i = -3; i <= 3; i++) add(g, box(), metal, [s * 0.68, 1.42, i * 0.23], [0.04, 0.95, 0.04]);
    add(g, box(), metal, [s * 0.68, 1.9, 0], [0.08, 0.08, 1.5]);
    add(g, box(), metal, [s * 0.62, 1.95, -0.85], [0.07, 0.6, 0.07], [-0.5, 0, 0]);
  }
  for (let i = -2; i <= 2; i++) add(g, box(), metal, [i * 0.3, 1.42, 0.73], [0.04, 0.95, 0.04]);
  add(g, box(), '#c0392b', [0, 2.2, -1.02], [1.4, 0.12, 0.12]);
  // compras que nadie necesitaba
  add(g, box(), '#2b2f36', [-0.2, 2.05, 0.1], [0.85, 1.0, 0.12], [0, 0.25, 0]);
  add(g, box(), '#5ad1ff', [-0.17, 2.05, 0.18], [0.72, 0.86, 0.02], [0, 0.25, 0]);
  add(g, box(), '#f59e0b', [0.35, 1.5, -0.3], [0.5, 0.8, 0.45], [0, -0.3, 0]);
  add(g, box(), '#22c55e', [-0.3, 1.45, -0.35], [0.45, 0.7, 0.4], [0, 0.4, 0]);
  add(g, ball(), '#e0407a', [0.3, 1.9, 0.35], 0.28);
  add(g, box(), '#facc15', [0.72, 1.55, 0.55], [0.06, 0.35, 0.5]);
}

function influencer(root: Group) {
  const pink = '#f43f8e';
  const g = group(root, 'vehicle');
  smallWheel(g, 0, -0.95);
  smallWheel(g, 0, 0.95);
  add(g, box(), pink, [0, 0.42, 0], [0.55, 0.12, 2.0]);
  add(g, box(), '#c9ced6', [0, 1.45, 0.85], [0.1, 2.0, 0.1], [-0.1, 0, 0]);
  add(g, box(), '#1d1d22', [0, 2.4, 0.76], [0.9, 0.09, 0.09]);
  // aro de luz y celular grabándose a sí mismo
  add(g, ring(0.14, 16), '#fff7d6', [0, 3.0, 0.55], [0.75, 0.75, 0.75]);
  add(g, box(), '#17181c', [0, 3.0, 0.55], [0.5, 0.85, 0.09]);
  add(g, box(), '#7dd3fc', [0, 3.0, 0.61], [0.42, 0.72, 0.02]);
  add(g, ico(), '#ef4444', [0.12, 3.25, 0.64], 0.07);
  // "me gusta" flotando
  for (const [x, y, z] of [[-0.85, 2.3, 0.2], [0.9, 2.7, 0], [-0.7, 3.5, -0.2]] as const) {
    add(g, gem(), '#ef4444', [x, y, z], [0.2, 0.2, 0.12]);
  }
  add(g, box(), '#facc15', [0, 1.0, -0.35], [0.5, 0.6, 0.35]);
}

function coffee(root: Group) {
  const g = group(root, 'vehicle');
  for (const s of sides) for (const z of [-0.55, 0.55]) smallWheel(g, s * 0.8, z, 0.3);
  add(g, box(), '#3a3d46', [0, 0.45, 0], [1.4, 0.16, 1.5]);
  add(g, tube(1.18, 10), '#f4f1ea', [0, 1.55, 0], [0.75, 1.95, 0.75]);
  add(g, tube(1.06, 10), '#146c48', [0, 1.5, 0], [0.84, 0.6, 0.84]);
  add(g, tube(1, 10), '#3b2314', [0, 2.55, 0], [0.82, 0.08, 0.82]);
  add(g, ring(0.3, 10), '#f4f1ea', [0.98, 1.6, 0], [0.42, 0.55, 0.45]);
  // ojeras y temblor: quinta taza del día
  for (const s of sides) {
    add(g, ico(), '#ffffff', [s * 0.3, 2.05, 0.78], [0.2, 0.2, 0.1]);
    add(g, ico(), '#111114', [s * 0.3, 2.05, 0.88], 0.07);
    add(g, box(), '#8b5cf6', [s * 0.3, 1.82, 0.83], [0.34, 0.07, 0.04]);
  }
  for (const [x, y] of [[-0.3, 3.0], [0.15, 3.35], [0.4, 2.9]] as const) add(g, ico(), '#d9dde3', [x, y, 0], 0.17);
}

function toilet(root: Group) {
  const white = '#eef1f4';
  const g = group(root, 'vehicle');
  for (const s of sides) for (const z of [-0.55, 0.6]) smallWheel(g, s * 0.62, z, 0.25);
  add(g, box(), '#5a5f69', [0, 0.45, 0], [1.1, 0.14, 1.6]);
  add(g, tube(0.7, 9), white, [0, 0.95, 0.15], [0.55, 0.9, 0.65]);
  add(g, ring(0.5, 12), white, [0, 1.45, 0.2], [0.55, 0.65, 0.5], [Math.PI / 2, 0, 0]);
  add(g, tube(1, 12), '#7dd3fc', [0, 1.38, 0.2], [0.38, 0.04, 0.46]);
  add(g, box(), white, [0, 2.0, -0.55], [1.1, 1.25, 0.4]);
  add(g, box(), tint(white, -0.08), [0, 2.68, -0.55], [1.2, 0.12, 0.48]);
  add(g, box(), '#c9ced6', [0.35, 2.4, -0.32], [0.24, 0.08, 0.08]);
  // portátil de la reunión y papel higiénico de estandarte
  add(g, box(), '#2b2f36', [0, 1.62, 0.7], [0.8, 0.06, 0.5]);
  add(g, box(), '#2b2f36', [0, 1.92, 0.96], [0.8, 0.55, 0.06], [0.2, 0, 0]);
  add(g, box(), '#5ad1ff', [0, 1.92, 0.92], [0.68, 0.43, 0.02], [0.2, 0, 0]);
  add(g, box(), '#8a5a35', [-0.75, 2.1, -0.5], [0.08, 2.4, 0.08]);
  add(g, tube(1, 10), '#ffffff', [-0.75, 3.3, -0.5], [0.3, 0.34, 0.3], [0, 0, Math.PI / 2]);
  add(g, box(), '#ffffff', [-0.75, 2.95, -0.22], [0.3, 0.55, 0.03], [-0.25, 0, 0]);
}

/** "Esta reunión pudo ser un correo": silla de oficina con la presentación eterna a cuestas. */
function meeting(root: Group) {
  const blue = '#3b5bdb';
  const g = group(root, 'vehicle');
  for (const s of sides) for (const z of [-0.55, 0.55]) smallWheel(g, s * 0.65, z, 0.18);
  for (const s of sides) add(g, box(), '#2b2f36', [0, 0.38, 0], [1.6, 0.09, 0.12], [0, s * 0.7, 0]);
  add(g, tube(1, 8), '#c9ced6', [0, 0.75, 0], [0.11, 0.75, 0.11]);
  add(g, box(), blue, [0, 1.18, 0], [1.15, 0.22, 1.05]);
  add(g, box(), blue, [0, 1.98, -0.52], [1.05, 1.3, 0.18]);
  for (const s of sides) {
    add(g, box(), '#2b2f36', [s * 0.65, 1.55, 0], [0.14, 0.1, 0.8]);
    add(g, box(), '#2b2f36', [s * 0.65, 1.37, -0.05], [0.09, 0.32, 0.09]);
  }
  // diapositiva 47 de 112, con su gráfica
  add(g, box(), '#8a909b', [0, 2.85, -0.62], [0.08, 0.6, 0.08]);
  add(g, box(), '#2b2f36', [0, 3.4, -0.62], [1.7, 0.95, 0.08]);
  add(g, box(), '#f4f5f7', [0, 3.4, -0.56], [1.56, 0.82, 0.02]);
  for (const [i, color] of ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6'].entries())
    add(g, box(), color, [-0.45 + i * 0.3, 3.13 + i * 0.08, -0.54], [0.18, 0.2 + i * 0.16, 0.02]);
  // reloj que ya pasó la hora y el correo que habría bastado
  add(g, tube(1, 12), '#ffffff', [-0.95, 2.65, 0], [0.34, 0.1, 0.34], [Math.PI / 2, 0, 0]);
  add(g, box(), '#111114', [-0.95, 2.76, 0.08], [0.05, 0.24, 0.03]);
  add(g, box(), '#111114', [-0.86, 2.65, 0.08], [0.2, 0.05, 0.03]);
  add(g, box(), '#fdf6e3', [0.95, 2.35, 0.2], [0.62, 0.42, 0.06], [0, 0, -0.2]);
  add(g, cone(3), '#e0a100', [0.95, 2.42, 0.25], [0.3, 0.24, 0.03], [Math.PI, 0, -0.2]);
}

const VEHICLE_MODELS = { apache, motorcycle, cart, influencer, coffee, toilet, meeting };

export function buildCharacter(avatar: Avatar): Group {
  const root = new Group();
  if (avatar.sex === 'nonbinary') {
    VEHICLE_MODELS[avatar.vehicle](root);
    return root;
  }
  const colors: Colors = {
    skin: PALETTE.skin[avatar.skin] ?? PALETTE.skin[0],
    hair: PALETTE.hairColor[avatar.hairColor] ?? PALETTE.hairColor[0],
    eye: PALETTE.eyeColor[avatar.eyeColor] ?? PALETTE.eyeColor[0],
    cloth: PALETTE.clothesColor[avatar.clothesColor] ?? PALETTE.clothesColor[0],
    hat: PALETTE.clothesColor[avatar.hatColor ?? 0] ?? PALETTE.clothesColor[0],
  };
  body(root, avatar, colors);
  const head = group(root, 'head', [0, 2.82, 0]);
  face(head, avatar, colors);
  beard(head, avatar, colors);
  hair(head, avatar, colors);
  hat(head, avatar, colors);
  glasses(head, avatar);
  headWear(head, avatar);
  if (avatar.pet && avatar.pet !== 'none') petModel(root, avatar.pet);
  return root;
}
