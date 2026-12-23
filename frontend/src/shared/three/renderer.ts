// Un único motor WebGL para todos los personajes: dibuja cada uno y lo copia a su propio canvas 2D,
// así puede haber decenas en pantalla (tienda, mesa) sin agotar los contextos del navegador.
import { DirectionalLight, Group, HemisphereLight, OrthographicCamera, Scene, WebGLRenderer } from 'three';
import type { Avatar } from '@/shared/models/avatar';
import { buildCharacter } from '@/shared/three/model';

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
  framing: 'bust' | 'full';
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

function modelFor(avatar: Avatar) {
  const key = JSON.stringify(avatar);
  let model = models.get(key);
  if (!model) {
    if (models.size > 150) models.delete(models.keys().next().value as string);
    models.set(key, (model = buildCharacter(avatar)));
  }
  return model;
}

/** Coloca brazos, piernas, hélices y mascota según el paso y el giro. */
export function poseModel(model: Group, avatar: Avatar, pose: Pose) {
  const swing = pose.walk === null ? 0 : Math.sin(pose.walk) * 0.65;
  const bob = pose.walk === null ? Math.sin(pose.time * 2) * 0.012 : Math.abs(Math.cos(pose.walk)) * 0.07;
  model.rotation.y = pose.yaw;
  model.position.y = bob;
  const set = (name: string, x: number) => {
    const part = model.getObjectByName(name);
    if (part) part.rotation.x = x;
  };
  set('legL', swing);
  set('legR', -swing);
  set('armL', -swing * 0.8);
  set('armR', swing * 0.8);
  model.traverse((part) => {
    if (part.name === 'rotor') part.rotation.y = pose.time * 14;
    if (part.name === 'wheel') part.rotation.x = pose.walk === null ? 0 : pose.walk;
  });
  const pet = model.getObjectByName('pet');
  if (pet) {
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
  const [bottom, top] = vehicle ? (pose.framing === 'bust' ? [0, 3.6] : [-0.3, 3.9]) : pose.framing === 'bust' ? [1.18, 4.28] : [-0.12, 4.38];
  const half = (top - bottom) / 2;
  const center = bottom + half;
  camera.left = -half / ASPECT;
  camera.right = half / ASPECT;
  camera.top = half;
  camera.bottom = -half;
  camera.position.set(0, center + 1.6, 10);
  camera.lookAt(0, center, 0);
  camera.updateProjectionMatrix();

  const model = modelFor(avatar);
  poseModel(model, avatar, pose);
  scene.add(model);
  renderer.setViewport(0, 0, width, height);
  renderer.render(scene, camera);
  scene.remove(model);
  target.clearRect(0, 0, target.canvas.width, target.canvas.height);
  target.drawImage(renderer.domElement, 0, MAX_H - height, width, height, 0, 0, target.canvas.width, target.canvas.height);
}
