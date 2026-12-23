import { useEffect, useRef } from 'react';
import { drawWeapon } from '@/shared/three/renderer';
import type { HeldSkin } from '@/shared/three/weapons';

/** Imagen fija del objeto en 3D (hay decenas en la ruleta y el inventario). */
export default function Skin3D({ skinId, wear, seed, className = '' }: HeldSkin & { className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (ctx) drawWeapon(ctx, { skinId, wear, seed });
  }, [skinId, wear, seed]);
  return <canvas ref={canvas} width={300} height={180} className={`object-contain ${className}`} aria-hidden="true" />;
}
