import { useEffect, useRef } from 'react';
import type { Avatar } from '@/shared/models/avatar';
import { ASPECT, drawCharacter } from '@/shared/three/renderer';
import type { HeldSkin } from '@/shared/three/weapons';

export interface Character3DProps {
  avatar: Avatar;
  size: number;
  label: string;
  className?: string;
  /** `static` gira solo al pasar el mouse; `idle` se balancea; `turntable` gira y se puede arrastrar. */
  motion?: 'static' | 'idle' | 'turntable';
  facing?: number;
  walking?: boolean;
  framing?: 'bust' | 'full' | 'seat' | 'corpse';
  /** Con `framing="seat"`: sentado o de pie; el cambio se anima. */
  seated?: boolean;
  /** Objeto equipado. */
  held?: HeldSkin;
  /** Solo la silla. */
  empty?: boolean;
}

export default function Character3D({ avatar, size, label, className = '', motion = 'static', facing, walking = false, framing = 'bust', seated = true, empty = false, held }: Character3DProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  // Lo que cambia a menudo se lee desde el bucle, sin reiniciarlo.
  const live = useRef({ avatar, facing, walking, seated, empty, held });
  live.current = { avatar, facing, walking, seated, empty, held };
  // Avance entre de pie (0) y sentado (1); sobrevive a los reinicios del bucle.
  const sit = useRef(seated ? 1 : 0);
  const redraw = useRef(() => {});

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const seed = Math.random() * 6;
    let frame = 0;
    let last = 0;
    let visible = true;
    let hover = false;
    let yaw = live.current.facing ?? (motion === 'turntable' ? 0 : 0.35);
    let drag: number | null = null;
    let spun = 0;

    const draw = (now: number) => {
      const t = now / 1000;
      const { avatar, facing, walking, seated, empty, held } = live.current;
      const goal = seated ? 1 : 0;
      sit.current = calm ? goal : sit.current + Math.max(-0.08, Math.min(0.08, goal - sit.current));
      const base = facing ?? 0.35;
      let target = base;
      if (motion === 'idle' && !calm && !walking) target = base + Math.sin(t * 0.7 + seed) * 0.28;
      if (motion === 'turntable') {
        if (drag === null && !calm) spun += 0.02;
        yaw = spun;
      } else if (hover && !calm) {
        yaw += 0.12;
      } else {
        // Gira suavemente hacia donde mira, por el camino más corto.
        const diff = Math.atan2(Math.sin(target - yaw), Math.cos(target - yaw));
        yaw += diff * 0.25;
      }
      drawCharacter(ctx, avatar, { yaw, walk: walking && !calm ? t * 11 : null, time: calm ? 0 : t, framing, sit: framing === 'seat' ? sit.current : undefined, empty, held });
    };

    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (!visible || now - last < 32) return; // ~30 cuadros por segundo y solo si se ve
      last = now;
      draw(now);
    };
    const animated = !calm && (motion !== 'static' || walking);
    const start = () => {
      if (!frame) frame = requestAnimationFrame(loop);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    redraw.current = () => {
      if (!frame) draw(performance.now());
    };
    redraw.current();
    if (animated) start();

    const watcher = 'IntersectionObserver' in window ? new IntersectionObserver(([entry]) => (visible = !!entry?.isIntersecting)) : null;
    watcher?.observe(el);

    const enter = () => {
      if (motion !== 'static' || calm) return;
      hover = true;
      start();
    };
    const leave = () => {
      if (motion !== 'static') return;
      hover = false;
      stop();
      yaw = live.current.facing ?? 0.35;
      draw(performance.now());
    };
    const down = (e: PointerEvent) => {
      if (motion !== 'turntable') return;
      drag = e.clientX;
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (drag === null) return;
      spun += (e.clientX - drag) * 0.015;
      drag = e.clientX;
      if (!frame) draw(performance.now());
    };
    const up = () => (drag = null);
    el.addEventListener('pointerenter', enter);
    el.addEventListener('pointerleave', leave);
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    return () => {
      stop();
      watcher?.disconnect();
      el.removeEventListener('pointerenter', enter);
      el.removeEventListener('pointerleave', leave);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
    };
    // Se reinicia cuando cambia el modo o si empieza/termina de caminar.
  }, [motion, framing, size, walking]);

  // Sin animación hay que repintar a mano cuando cambia el personaje o hacia dónde mira.
  useEffect(() => redraw.current(), [avatar, facing, seated, empty, held]);

  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const aspect = framing === 'corpse' ? 0.6 : ASPECT;
  return (
    <canvas
      ref={canvas}
      width={Math.round(size * ratio)}
      height={Math.round(size * aspect * ratio)}
      style={{ width: size, height: size * aspect, touchAction: motion === 'turntable' ? 'none' : undefined }}
      className={`${motion === 'turntable' ? 'cursor-grab active:cursor-grabbing' : ''} ${className}`}
      role="img"
      aria-label={label}
    />
  );
}
