import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { DirectionalLight, Group, HemisphereLight, Mesh, OrthographicCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { buildOffice } from '@/features/amongus/three/office-scene';
import { playEngine } from '@/shared/lib/sound-effects';
import { useSoundStore } from '@/shared/lib/sound-store';
import { buildCharacter } from '@/shared/three/model';
import { add, group, material, shapes } from '@/shared/three/parts';
import { poseModel } from '@/shared/three/renderer';
import { equipWeapon } from '@/shared/three/weapons';
import { useEquippedSkins } from '@/shared/hooks/use-equipped-skins';
import type { Avatar } from '@/shared/models/avatar';
import type { AmongUsView } from '@/shared/models/realtime';

interface Office3DProps {
  view: AmongUsView;
  meId: string;
  avatarOf: (id: string) => Avatar | undefined;
}

const SCALE = 2.5; // tamaño de los personajes respecto a la oficina
const PITCH = 0.95; // inclinación de la cámara (radianes desde la horizontal)

interface Actor {
  model: Group;
  avatar: Avatar;
  key: string;
  x: number;
  z: number;
  yaw: number;
  step: number;
  label: HTMLSpanElement;
}

/** Oficina en 3D. La escena se anima sola leyendo el último estado recibido del servidor. */
export default function Office3D({ view, meId, avatarOf }: Office3DProps) {
  const { t } = useTranslation();
  const host = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const fog = useRef<HTMLDivElement>(null);
  const skins = useEquippedSkins();
  const live = useRef({ view, meId, avatarOf, skins });
  live.current = { view, meId, avatarOf, skins };

  useEffect(() => {
    const box = host.current!;
    const labels = overlay.current!;
    const { map } = live.current.view;
    const renderer = new WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.domElement.className = 'absolute inset-0 h-full w-full';
    box.prepend(renderer.domElement);

    const scene = new Scene();
    scene.add(new HemisphereLight('#ffffff', '#4a5068', 2));
    const sun = new DirectionalLight('#fff1d6', 1.6);
    sun.position.set(30, 60, 25);
    scene.add(sun);
    const office = buildOffice(map);
    scene.add(office.root);

    // La cámara encuadra todo el mapa con la inclinación elegida.
    const halfW = map.width / 2 + 3;
    const halfH = (map.height / 2 + 3) * Math.sin(PITCH) + 4;
    const camera = new OrthographicCamera(-halfW, halfW, halfH, -halfH, 1, 500);
    camera.position.set(0, Math.sin(PITCH) * 200, Math.cos(PITCH) * 200);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    box.style.aspectRatio = `${halfW} / ${halfH}`;

    const actors = new Map<string, Actor>();
    const extras = group(office.root, 'extras');
    const point = new Vector3();
    const place = (el: HTMLElement, x: number, y: number, z: number) => {
      point.set(x, y, z).project(camera);
      el.style.left = `${(point.x + 1) * 50}%`;
      el.style.top = `${(1 - point.y) * 50}%`;
    };

    const tags = map.rooms.map((r) => {
      const el = document.createElement('span');
      el.className = 'absolute -translate-x-1/2 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-semibold text-white';
      el.dataset.room = r.id;
      labels.append(el);
      place(el, r.x + r.w / 2 - map.width / 2, 4, r.y - map.height / 2);
      return el;
    });

    const actorFor = (id: string, avatar: Avatar, ghost: boolean) => {
      const held = live.current.skins?.[id];
      const key = `${JSON.stringify(avatar)}${ghost}${held?.id}`;
      let actor = actors.get(id);
      if (actor && actor.key === key) return actor;
      const model = buildCharacter(avatar);
      if (held) equipWeapon(model, held);
      model.scale.setScalar(SCALE);
      if (ghost) model.traverse((part) => part instanceof Mesh && (part.material = material('#cfe8ff', 0.35)));
      if (actor) scene.remove(actor.model);
      const label = actor?.label ?? labels.appendChild(document.createElement('span'));
      actor = { model, avatar, key, x: actor?.x ?? NaN, z: actor?.z ?? NaN, yaw: actor?.yaw ?? 0, step: 0, label };
      actors.set(id, actor);
      scene.add(model);
      return actor;
    };

    let drawnBodies = '';
    let engineAt = 0; // cuándo toca el siguiente tramo de motor
    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      const { view: v, meId: mine, avatarOf: lookup } = live.current;
      const width = box.clientWidth;
      const height = box.clientHeight;
      const size = renderer.domElement;
      if (Math.abs(size.width - width * renderer.getPixelRatio()) > 2) renderer.setSize(width, height, false);

      const seen = new Set<string>();
      for (const p of v.players) {
        const avatar = lookup(p.id);
        if (!avatar) continue;
        seen.add(p.id);
        const actor = actorFor(p.id, avatar, !p.alive);
        const tx = p.x - v.map.width / 2;
        const tz = p.y - v.map.height / 2;
        if (Number.isNaN(actor.x)) [actor.x, actor.z] = [tx, tz];
        const dx = tx - actor.x;
        const dz = tz - actor.z;
        const moving = Math.hypot(dx, dz) > 0.15;
        actor.x += dx * Math.min(1, dt * 14);
        actor.z += dz * Math.min(1, dt * 14);
        const target = moving ? Math.atan2(dx, dz) : actor.yaw;
        actor.yaw += Math.atan2(Math.sin(target - actor.yaw), Math.cos(target - actor.yaw)) * Math.min(1, dt * 12);
        if (moving) actor.step += dt * 11;
        // Solo suena el tuyo: oír los ajenos delataría dónde están.
        if (moving && p.id === mine && avatar.sex === 'nonbinary' && t >= engineAt && !useSoundStore.getState().muted) {
          playEngine(avatar.vehicle, 0.5);
          engineAt = t + 0.4;
        }
        poseModel(actor.model, actor.avatar, { yaw: actor.yaw, walk: moving ? actor.step : null, time: t, framing: 'full' });
        const bob = actor.model.position.y;
        actor.model.position.set(actor.x, bob * SCALE + (p.alive ? 0 : 1.5 + Math.sin(t * 2) * 0.5), actor.z);

        actor.label.textContent = p.username + (p.working ? ' …' : '');
        actor.label.className = `absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded px-1 text-[10px] leading-tight ${p.impostor ? 'bg-bad text-white' : p.id === mine ? 'bg-primary text-on-primary' : 'bg-black/65 text-white'}`;
        place(actor.label, actor.x, 12, actor.z);
      }
      for (const [id, actor] of actors) {
        if (seen.has(id)) continue;
        scene.remove(actor.model);
        actor.label.remove();
        actors.delete(id);
      }

      // Cuerpos y tareas: se rehacen solo cuando cambian.
      const signature = JSON.stringify([v.bodies, v.me?.tasks]);
      if (signature !== drawnBodies) {
        drawnBodies = signature;
        extras.clear();
        for (const b of v.bodies) {
          const avatar = lookup(b.id);
          const g = group(extras, 'body', [b.x - v.map.width / 2, 0, b.y - v.map.height / 2]);
          add(g, shapes.tube(1, 9), '#b91c1c', [0, 0.3, 0], [4, 0.2, 3]);
          if (!avatar) continue;
          const fallen = buildCharacter(avatar);
          fallen.scale.setScalar(SCALE);
          fallen.rotation.z = Math.PI / 2;
          fallen.position.set(3.6, 1, 0);
          g.add(fallen);
        }
        for (const task of v.me?.tasks ?? []) {
          const g = group(extras, 'task', [task.x - v.map.width / 2, 0, task.y - v.map.height / 2]);
          add(g, shapes.tube(1, 8), task.done ? '#22c55e' : '#facc15', [0, 0.4, 0], [2.4, 0.3, 2.4], [0, 0, 0], 0.8);
          if (!task.done) add(group(g, 'spin', [0, 11, 0]), shapes.gem(), '#facc15', [0, 0, 0], [1.1, 1.8, 1.1]);
        }
      }
      for (const g of extras.children) {
        const spin = g.getObjectByName('spin');
        if (spin) {
          spin.rotation.y = t * 2.5;
          spin.position.y = 11 + Math.sin(t * 3) * 0.7;
        }
      }
      office.tickers.forEach((tick) => tick(t));
      renderer.render(scene, camera);

      // Niebla: quien sigue vivo solo ve a su alrededor.
      const shade = fog.current!;
      if (v.me?.alive && v.phase === 'playing') {
        point.set(v.me.x - v.map.width / 2, 2, v.me.y - v.map.height / 2).project(camera);
        const radius = (v.map.vision / (halfW * 2)) * width;
        shade.style.background = `radial-gradient(circle ${radius}px at ${(point.x + 1) * 50}% ${(1 - point.y) * 50}%, transparent 70%, rgb(2 6 16 / 0.9) 100%)`;
      } else shade.style.background = 'none';
    };
    frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
      actors.forEach((a) => a.label.remove());
      tags.forEach((el) => el.remove());
    };
  }, []);

  // Los nombres de las salas se traducen aparte (cambian solo con el idioma).
  useEffect(() => {
    overlay.current?.querySelectorAll<HTMLElement>('[data-room]').forEach((el) => {
      el.textContent = t(`amongus.rooms.${el.dataset.room as 'office'}`);
    });
  });

  return (
    <div ref={host} className="relative w-full overflow-hidden rounded-xl bg-[#0b1220]" role="img" aria-label={t('amongus.map')}>
      <div ref={fog} className="pointer-events-none absolute inset-0" />
      <div ref={overlay} className="pointer-events-none absolute inset-0" />
    </div>
  );
}
