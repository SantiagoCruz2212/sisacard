// Piezas básicas del modelado low-poly: geometrías y materiales compartidos (caras planas).
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshLambertMaterial,
  OctahedronGeometry,
  SphereGeometry,
  TorusGeometry,
  type BufferGeometry,
} from 'three';

type Vec = [number, number, number];

const geometries = new Map<string, BufferGeometry>();
const materials = new Map<string, MeshLambertMaterial>();

function geo(key: string, make: () => BufferGeometry) {
  let found = geometries.get(key);
  if (!found) geometries.set(key, (found = make()));
  return found;
}

export function material(color: string, opacity = 1) {
  const key = `${color}/${opacity}`;
  let found = materials.get(key);
  if (!found) materials.set(key, (found = new MeshLambertMaterial({ color, flatShading: true, transparent: opacity < 1, opacity })));
  return found;
}

export const shapes = {
  box: () => geo('box', () => new BoxGeometry(1, 1, 1)),
  gem: () => geo('gem', () => new OctahedronGeometry(1)),
  ico: () => geo('ico', () => new IcosahedronGeometry(1, 0)),
  ball: () => geo('ball', () => new IcosahedronGeometry(1, 1)),
  /** Media esfera (casquete) para pelo y gorros. */
  dome: () => geo('dome', () => new SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2)),
  cone: (sides = 6) => geo(`cone${sides}`, () => new ConeGeometry(1, 1, sides)),
  /** Cilindro de alto 1; `top` es el radio de arriba respecto al de abajo (1). */
  tube: (top = 1, sides = 6) => geo(`tube${top}/${sides}`, () => new CylinderGeometry(top, 1, 1, sides)),
  ring: (thickness = 0.12, sides = 10, arc = Math.PI * 2) => geo(`ring${thickness}/${sides}/${arc}`, () => new TorusGeometry(1, thickness, 4, sides, arc)),
};

export function add(parent: Group, geometry: BufferGeometry, color: string, position: Vec, scale: Vec | number = 1, rotation: Vec = [0, 0, 0], opacity = 1) {
  const mesh = new Mesh(geometry, material(color, opacity));
  mesh.position.set(...position);
  if (typeof scale === 'number') mesh.scale.setScalar(scale);
  else mesh.scale.set(...scale);
  mesh.rotation.set(...rotation);
  parent.add(mesh);
  return mesh;
}

export function group(parent: Group, name: string, position: Vec = [0, 0, 0]) {
  const g = new Group();
  g.name = name;
  g.position.set(...position);
  parent.add(g);
  return g;
}

/** Aclara (amount > 0) u oscurece (amount < 0) un color #rrggbb. */
export function tint(hex: string, amount: number) {
  const n = parseInt(hex.slice(1), 16);
  const target = amount < 0 ? 0 : 255;
  const mix = (c: number) => Math.round(c + (target - c) * Math.abs(amount)).toString(16).padStart(2, '0');
  return `#${mix(n >> 16)}${mix((n >> 8) & 255)}${mix(n & 255)}`;
}
