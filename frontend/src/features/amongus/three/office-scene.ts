// Escenario 3D low-poly de la oficina: pisos, muros bajos con puertas y muebles en cada sala.
// Coordenadas del servidor: (x, y) → (x - ancho/2, y - alto/2) sobre el plano XZ.
import { Group } from 'three';
import { add, group, shapes, tint } from '@/shared/three/parts';
import type { AmongUsView, AmongRoomId } from '@/shared/models/realtime';

const { box, ico, ball, cone, tube, gem } = shapes;
const sides = [-1, 1] as const;
const WOOD = '#8a5a35';
const METAL = '#9aa3ad';
const DARK = '#232833';
const WHITE = '#e8eaee';

const FLOOR: Record<AmongRoomId, string> = {
  cafeteria: '#b98a5e',
  office: '#5f7896',
  servers: '#3b4457',
  storage: '#7d7563',
  meeting: '#6f5d83',
  kitchen: '#7fa6a0',
};

/** Pieza que se anima (luces de los servidores, etc.). */
export type Ticker = (time: number) => void;

function block(g: Group, color: string, x: number, z: number, w: number, h: number, d: number, y = h / 2) {
  return add(g, box(), color, [x, y, z], [w, h, d]);
}

function plant(g: Group, x: number, z: number) {
  add(g, tube(1.3, 6), '#a4573b', [x, 0.9, z], [1, 1.8, 1]);
  add(g, ico(), '#2f8f55', [x, 3, z], 1.7);
  add(g, ico(), '#3fae6a', [x + 0.6, 3.9, z - 0.3], 1.1, [1, 2, 0]);
}

function chair(g: Group, x: number, z: number, facing: number, color = DARK) {
  const c = group(g, 'chair', [x, 0, z]);
  c.rotation.y = facing;
  block(c, color, 0, 0, 2.2, 0.45, 2.2, 1.5);
  block(c, color, 0, -1, 2.2, 2.2, 0.4, 2.7);
  add(c, tube(1, 6), METAL, [0, 0.75, 0], [0.25, 1.5, 0.25]);
}

function desk(g: Group, x: number, z: number) {
  block(g, WOOD, x, z, 7, 0.5, 3.6, 2.4);
  for (const s of sides) block(g, DARK, x + s * 3.1, z, 0.4, 2.2, 3);
  block(g, DARK, x, z - 0.9, 3.4, 2.1, 0.3, 4);
  block(g, '#5ad1ff', x, z - 0.72, 3, 1.7, 0.05, 4);
  block(g, METAL, x, z - 0.9, 0.5, 0.7, 0.3, 2.9);
  block(g, WHITE, x, z + 0.6, 2.4, 0.2, 0.9, 2.75);
  add(g, tube(1, 7), '#e5484d', [x + 2.5, 3.1, z + 0.4], [0.4, 0.8, 0.4]);
  chair(g, x, z + 3, Math.PI);
}

function roundTable(g: Group, x: number, z: number, color: string) {
  add(g, tube(1, 10), color, [x, 2.3, z], [3, 0.45, 3]);
  add(g, tube(1, 6), METAL, [x, 1.1, z], [0.4, 2.2, 0.4]);
  add(g, tube(1, 8), WHITE, [x - 0.8, 2.65, z + 0.3], [0.8, 0.2, 0.8]);
  add(g, ico(), '#f59e0b', [x + 0.9, 2.9, z - 0.5], 0.5);
  chair(g, x - 4, z, Math.PI / 2, '#d9653b');
  chair(g, x + 4, z, -Math.PI / 2, '#d9653b');
}

function rack(g: Group, x: number, z: number, lights: { mesh: ReturnType<typeof add>; phase: number }[]) {
  block(g, DARK, x, z, 3.4, 7, 2.6);
  for (let i = 0; i < 5; i++) {
    block(g, '#333a4a', x, z + 1.35, 3, 0.9, 0.1, 1.2 + i * 1.25);
    for (const s of [-1, -0.2]) {
      const mesh = block(g, i % 2 ? '#22c55e' : '#38bdf8', x + s, z + 1.45, 0.35, 0.3, 0.05, 1.2 + i * 1.25);
      lights.push({ mesh, phase: x + i * 1.7 + s * 3 });
    }
  }
}

function crate(g: Group, x: number, z: number, size: number, y = 0, turn = 0) {
  const c = group(g, 'crate', [x, y, z]);
  c.rotation.y = turn;
  block(c, '#b08450', 0, 0, size, size, size);
  for (const s of sides) block(c, '#7b5630', 0, s * (size / 2), size * 1.02, size * 0.14, 0.1, size / 2 + s * size * 0.3);
}

const FURNISH: Record<AmongRoomId, (g: Group, tickers: Ticker[]) => void> = {
  cafeteria(g) {
    roundTable(g, -9, -6, '#e8eaee');
    roundTable(g, 8, 6, '#e8eaee');
    roundTable(g, -9, 7, '#f2d27a');
    block(g, '#6b4a30', 9, -11, 12, 2.8, 2.6);
    block(g, WHITE, 9, -11, 12.4, 0.3, 3, 2.95);
    for (let i = 0; i < 5; i++) add(g, tube(1, 7), ['#e5484d', '#3b82f6', '#f59e0b'][i % 3]!, [5 + i * 2, 3.7, -11], [0.45, 1.1, 0.45]);
    block(g, '#c0392b', 15, -3, 2.6, 6.5, 3);
    block(g, '#bfe3ff', 13.65, -3, 0.1, 3.6, 2.2, 4);
    plant(g, -15, -11.5);
    plant(g, 15, 11);
  },
  office(g) {
    desk(g, -9, -8);
    desk(g, 8, -8);
    desk(g, -9, 5);
    desk(g, 8, 5);
    block(g, WOOD, -15.6, 0, 1.6, 6, 7);
    for (let i = 0; i < 9; i++) block(g, ['#e5484d', '#3b82f6', '#22c55e'][i % 3]!, -14.9, -2.8 + i * 0.7, 0.3, 1.4, 0.5, 4.4 - (i % 2) * 2.2);
    block(g, WHITE, 0, -13, 8, 3.6, 0.3, 4);
    block(g, '#3b82f6', -1, -12.8, 3.5, 0.25, 0.05, 4.6);
    block(g, '#e5484d', 0.5, -12.8, 5, 0.25, 0.05, 3.6);
    plant(g, 15, 0);
  },
  servers(g, tickers) {
    const lights: { mesh: ReturnType<typeof add>; phase: number }[] = [];
    for (const x of [-12, -8, -4, 6, 10, 14]) rack(g, x, -10, lights);
    for (const x of [-12, -8, 10, 14]) rack(g, x, 6, lights);
    for (const [x, z, w, d] of [[1, -4, 26, 0.35], [1, 1, 0.35, 10], [-9, 1, 20, 0.35]] as const) block(g, '#111318', x, z, w, 0.25, d);
    desk(g, 2, 8);
    tickers.push((t) => lights.forEach((l) => (l.mesh.visible = Math.sin(t * 5 + l.phase) > -0.35)));
  },
  storage(g) {
    crate(g, -11, -8, 5);
    crate(g, -5.5, -9, 4, 0, 0.3);
    crate(g, -10, -8, 3.4, 5, 0.5);
    crate(g, 11, 7, 5.5, 0, -0.2);
    crate(g, 11.5, 7, 3, 5.5, 0.4);
    for (const [x, z] of [[11, -10], [14, -7], [10, -6]] as const) {
      add(g, tube(1, 9), '#2f6fb0', [x, 2, z], [1.5, 4, 1.5]);
      for (const y of [0.9, 3.1]) add(g, tube(1, 9), '#1d4a78', [x, y, z], [1.6, 0.3, 1.6]);
    }
    block(g, METAL, -15.5, 5, 1.8, 0.3, 11, 2.4);
    block(g, METAL, -15.5, 5, 1.8, 0.3, 11, 5);
    for (let i = 0; i < 5; i++) block(g, ['#c9a86a', '#8a6d3b', '#d9653b'][i % 3]!, -15.5, 1 + i * 2.1, 1.5, 1.6, 1.6, i % 2 ? 3.4 : 6);
    for (const z of [0, 10.6]) block(g, METAL, -15.5, z, 1.8, 6, 0.3);
    block(g, WOOD, -2, 9, 6, 0.6, 4);
  },
  meeting(g) {
    block(g, WOOD, 0, 0, 18, 0.6, 7, 2.5);
    for (const x of [-7, 7]) block(g, DARK, x, 0, 1.2, 2.2, 4);
    for (const x of [-6, -2, 2, 6]) {
      chair(g, x, -5.4, 0, '#8b5cf6');
      chair(g, x, 5.4, Math.PI, '#8b5cf6');
      block(g, WHITE, x, x % 4 ? -1.6 : 1.6, 1.8, 0.08, 1.4, 2.86);
    }
    add(g, ball(), '#e5484d', [0, 3.1, 0], [1.1, 0.45, 1.1]);
    block(g, DARK, 0, -13, 12, 5, 0.4, 4.4);
    block(g, '#5ad1ff', 0, -12.7, 11, 4.2, 0.05, 4.4);
    for (let i = 0; i < 4; i++) block(g, '#14532d', -3 + i * 2, -12.6, 1.2, 1 + i * 0.7, 0.05, 3 + i * 0.35);
    plant(g, -15, 10);
    plant(g, 15, 10);
  },
  kitchen(g) {
    block(g, WHITE, -3, -11.5, 22, 2.8, 3);
    block(g, DARK, -3, -11.5, 22.4, 0.3, 3.4, 2.95);
    block(g, METAL, -8, -11.5, 4, 0.3, 2.2, 3.2);
    add(g, ico(), METAL, [-8, 3.9, -12.2], [0.3, 1, 0.3]);
    for (const [x, z] of [[1, -12], [3.6, -12], [1, -10.6], [3.6, -10.6]] as const) add(g, tube(1, 10), '#e5484d', [x, 3.15, z], [0.7, 0.1, 0.7]);
    add(g, tube(1.15, 9), METAL, [1, 3.9, -12], [0.9, 1.4, 0.9]);
    block(g, '#d5dbe2', 13, -10.5, 4.4, 8, 3.6);
    block(g, DARK, 11.6, -8.6, 0.3, 2.6, 0.2, 5);
    block(g, WOOD, -2, 3, 11, 2.6, 4.5);
    block(g, WHITE, -2, 3, 11.6, 0.35, 5, 2.8);
    for (let i = 0; i < 3; i++) add(g, ico(), ['#f59e0b', '#22c55e', '#e5484d'][i]!, [-5 + i * 1.4, 3.6, 3], 0.65);
    for (const x of [-6, -2, 2]) add(g, tube(0.9, 8), '#d9653b', [x, 1, 7.5], [1.1, 2, 1.1]);
    plant(g, 14.5, 10.5);
  },
};

export function buildOffice(map: AmongUsView['map']) {
  const root = new Group();
  const tickers: Ticker[] = [];
  const cx = map.width / 2;
  const cz = map.height / 2;

  // Pasillos: base y baldosas en damero.
  block(root, '#2b3447', 0, 0, map.width + 3, 2, map.height + 3, -1.05);
  for (let x = 0; x < map.width; x += 6)
    for (let z = 0; z < map.height; z += 6)
      if ((x / 6 + z / 6) % 2 === 0) block(root, '#343e54', x + 3 - cx, z + 3 - cz, 6, 0.1, 6, -0.02);

  for (const room of map.rooms) {
    const g = group(root, room.id, [room.x + room.w / 2 - cx, 0, room.y + room.h / 2 - cz]);
    const floor = FLOOR[room.id];
    block(g, floor, 0, 0, room.w, 0.3, room.h, 0.02);
    for (let x = 0; x < 6; x++)
      for (let z = 0; z < 5; z++)
        if ((x + z) % 2) block(g, tint(floor, 0.07), -room.w / 2 + ((x + 0.5) * room.w) / 6, -room.h / 2 + ((z + 0.5) * room.h) / 5, room.w / 6, 0.05, room.h / 5, 0.2);
    // Muros bajos con una puerta al centro de cada lado (más altos al fondo).
    const wall = tint(floor, -0.35);
    for (const s of sides) {
      const height = s < 0 ? 3 : 0.9;
      for (const k of sides) {
        block(g, wall, k * (room.w / 4 + 2), s * (room.h / 2), room.w / 2 - 4, height, 0.8);
        block(g, wall, s * (room.w / 2), k * (room.h / 4 + 2), 0.8, 1.4, room.h / 2 - 4);
      }
    }
    FURNISH[room.id](g, tickers);
  }

  // Detalles de pasillo.
  for (const x of [40.5, 79.5]) {
    plant(root, x - cx, 2 - cz);
    plant(root, x - cx, map.height - 2 - cz);
    block(root, WHITE, x - cx, 36 - cz, 2.2, 3.4, 2.2);
    add(root, tube(1, 8), '#5ad1ff', [x - cx, 4.5, 36 - cz], [0.9, 2.2, 0.9]);
  }
  for (const x of [21, 60, 99]) {
    block(root, WOOD, x - cx, 36 - cz, 8, 0.6, 2, 1.4);
    for (const s of sides) block(root, DARK, x - cx + s * 3.4, 36 - cz, 0.5, 1.2, 1.8);
    add(root, cone(6), '#f97316', [x - cx + 7, 1.1, 36 - cz], [0.9, 2.2, 0.9]);
    add(root, gem(), '#facc15', [x - cx, 2.3, 36 - cz], 0.5);
  }

  return { root, tickers };
}
