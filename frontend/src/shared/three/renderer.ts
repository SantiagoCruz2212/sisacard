// Un único motor WebGL para todos los personajes: dibuja cada uno y lo copia a su propio canvas 2D,
// así puede haber decenas en pantalla (tienda, mesa) sin agotar los contextos del navegador.
import { Box3, DirectionalLight, Group, HemisphereLight, OrthographicCamera, Scene, Vector3, WebGLRenderer } from 'three';
import type { Avatar } from '@/shared/models/avatar';
import { buildCharacter } from '@/shared/three/model';
import { buildWeapon, centered, equipWeapon, type HeldSkin } from '@/shared/three/weapons';
import { add, shapes } from '@/shared/three/parts';

const MAX_W = 512;
const MAX_H = 727;
export const ASPECT = 1.42; // alto / ancho, igual que el dibujo plano

export interface Pose {
  /** Giro sobre el eje vertical, en radianes (0 = de frente). */
  yaw: number;
  /** Fase del paso; null = quieto. */
  walk: number | null;
  /** Segundos, para hélices y respiración. */
  time: number;
  /** `seat`: cuerpo entero con su silla. `corpse`: tendido boca arriba, visto desde arriba. */
  framing: 'bust' | 'full' | 'seat' | 'corpse';
  /** 0 = de pie, 1 = sentado. */
  sit?: number;
  /** Objeto equipado de las cajas. */
  held?: HeldSkin;
  /** Solo la silla (quien ocupaba el puesto murió). */
  empty?: boolean;
}

let renderer: WebGLRenderer | null = null;
const scene = new Scene();
const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 40);
const models = new Map<string, Group>();

function setup() {
  const r = new WebGLRenderer({ alpha: true, antialias: true });
  r.setPixelRatio(1);
  r.setSize(MAX_W, MAX_H, false);
  scene.add(new HemisphereLight('#ffffff', '#5b5f70', 2.1));
  const sun = new DirectionalLight('#fff4e0', 1.5);
  sun.position.set(3, 5, 4);
  scene.add(sun);
  return r;
}

function buildChair() {
  const g = new Group();
  add(g, shapes.box(), '#8a5a35', [0, 0.56, -0.08], [1.05, 0.14, 0.85]);
  add(g, shapes.box(), '#8a5a35', [0, 1.3, -0.52], [1.05, 1.35, 0.14]);
  add(g, shapes.box(), '#6b4327', [0, 2.02, -0.52], [1.18, 0.14, 0.2]);
  for (const x of [-0.42, 0.42]) for (const z of [-0.44, 0.28]) add(g, shapes.box(), '#4f301c', [x, 0.25, z], [0.12, 0.5, 0.12]);
  return g;
}

let chair: Group | null = null;
let blood: Group | null = null;

function buildBlood() {
  const g = new Group();
  add(g, shapes.tube(1, 11), '#9f1d1d', [-0.9, -0.3, 0], [1.25, 0.06, 0.95]);
  add(g, shapes.tube(1, 8), '#9f1d1d', [0.5, -0.3, 0.6], [0.6, 0.06, 0.45]);
  return g;
}

function modelFor(avatar: Avatar, held?: HeldSkin) {
  const key = JSON.stringify([avatar, held?.skinId, held?.wear, held?.seed]);
  let model = models.get(key);
  if (!model) {
    if (models.size > 150) models.delete(models.keys().next().value as string);
    models.set(key, (model = buildCharacter(avatar)));
    if (held) equipWeapon(model, held);
  }
  return model;
}

/** Coloca brazos, piernas, hélices y mascota según el paso y el giro. */
export function poseModel(model: Group, avatar: Avatar, pose: Pose) {
  const swing = pose.walk === null ? 0 : Math.sin(pose.walk) * 0.65;
  const bob = pose.walk === null ? Math.sin(pose.time * 2) * 0.012 : Math.abs(Math.cos(pose.walk)) * 0.07;
  const vehicle = avatar.sex === 'nonbinary';
  const sit = vehicle ? 0 : (pose.sit ?? 0);
  const corpse = pose.framing === 'corpse';
  model.rotation.set(0, pose.yaw, 0);
  model.position.set(0, bob - sit * 0.38, 0);
  const set = (name: string, x: number, z: number) => {
    const part = model.getObjectByName(name);
    if (part) part.rotation.set(x, 0, z);
  };
  // Sentado: piernas al frente y manos hacia la mesa. Muerto: brazos y piernas abiertos.
  const spread = corpse ? 0.28 : 0;
  set('legL', swing - sit * 1.45, -spread);
  set('legR', -swing - sit * 1.45, spread);
  set('armL', -swing * 0.8 - sit * 0.55, corpse ? -1.25 : -0.14);
  set('armR', swing * 0.8 - sit * 0.55, corpse ? 1.25 : 0.14);
  model.traverse((part) => {
    if (part.name === 'rotor') part.rotation.y = pose.time * 14;
    if (part.name === 'wheel') part.rotation.x = pose.walk === null ? 0 : pose.walk;
  });
  const pet = model.getObjectByName('pet');
  if (pet) {
    pet.visible = !corpse;
    // En el busto la mascota va a la altura de la mesa; de cuerpo entero, en el suelo.
    pet.position.set(0.72, (pose.framing === 'bust' ? 1.25 : 0) + (pose.walk === null ? 0 : Math.abs(Math.sin(pose.walk)) * 0.12), 0.25);
  }
  return avatar;
}

/** Dibuja el personaje en `target` con el tamaño (en píxeles) de ese canvas. */
export function drawCharacter(target: CanvasRenderingContext2D, avatar: Avatar, pose: Pose) {
  renderer ??= setup();
  const width = Math.min(MAX_W, target.canvas.width);
  const height = Math.min(MAX_H, target.canvas.height);

  const vehicle = avatar.sex === 'nonbinary';
  const corpse = pose.framing === 'corpse';
  const [bottom, top] = vehicle ? (pose.framing === 'bust' ? [0, 3.6] : [-0.3, 3.9]) : pose.framing === 'bust' ? [1.18, 4.28] : [-0.12, 4.38];
  // El cadáver llena el ancho del lienzo; los demás, el alto.
  const half = corpse ? 2.6 * (height / width) : (top - bottom) / 2;
  const halfW = corpse ? 2.6 : half / ASPECT;
  const center = corpse ? 0 : bottom + half;
  camera.left = -halfW;
  camera.right = halfW;
  camera.top = half;
  camera.bottom = -half;
  camera.position.set(0, corpse ? 10 : center + 1.6, corpse ? 6 : 10);
  camera.lookAt(0, center, 0);
  camera.updateProjectionMatrix();

  const model = modelFor(avatar, pose.held);
  poseModel(model, avatar, pose);
  const stage = new Group();
  if (corpse) {
    // Tendido boca arriba con la cabeza hacia un lado; los vehículos quedan volcados.
    if (vehicle) model.rotation.z = 1.2;
    else {
      model.rotation.set(-Math.PI / 2, 0, 0);
      model.position.set(0, 0.2, 2.1);
    }
    const body = new Group();
    body.add(model);
    body.rotation.y = pose.yaw;
    stage.add((blood ??= buildBlood()), body);
  } else {
    if (pose.sit !== undefined && !vehicle && pose.walk === null) {
      chair ??= buildChair();
      chair.rotation.y = pose.yaw;
      stage.add(chair);
    }
    if (!pose.empty) stage.add(model);
  }
  scene.add(stage);
  renderer.setViewport(0, 0, width, height);
  renderer.render(scene, camera);
  scene.remove(stage);
  stage.clear();
  target.clearRect(0, 0, target.canvas.width, target.canvas.height);
  target.drawImage(renderer.domElement, 0, MAX_H - height, width, height, 0, 0, target.canvas.width, target.canvas.height);
}

/** Exhibe un objeto de las cajas, encuadrado para llenar el lienzo. */
export function drawWeapon(target: CanvasRenderingContext2D, skin: HeldSkin) {
  renderer ??= setup();
  const width = Math.min(MAX_W, target.canvas.width);
  const height = Math.min(MAX_H, target.canvas.height);
  const item = centered(buildWeapon(skin));
  const stage = new Group();
  stage.add(item);
  stage.rotation.set(0.18, -0.45, 0.28);
  stage.updateMatrixWorld(true);
  const bounds = new Box3().setFromObject(stage);
  const size = bounds.getSize(new Vector3());
  const center = bounds.getCenter(new Vector3());
  const half = Math.max(size.y / 2, (size.x / 2) * (height / width)) * 1.08;
  camera.left = -half * (width / height);
  camera.right = half * (width / height);
  camera.top = half;
  camera.bottom = -half;
  camera.position.set(center.x, center.y, 10);
  camera.lookAt(center);
  camera.updateProjectionMatrix();
  scene.add(stage);
  renderer.setViewport(0, 0, width, height);
  renderer.render(scene, camera);
  scene.remove(stage);
  target.clearRect(0, 0, target.canvas.width, target.canvas.height);
  target.drawImage(renderer.domElement, 0, MAX_H - height, width, height, 0, 0, target.canvas.width, target.canvas.height);
}
