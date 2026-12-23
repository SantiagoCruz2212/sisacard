import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

/** Bloque gris que ocupa el lugar del contenido mientras llega. */
export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden className={`animate-pulse rounded-lg bg-hover motion-reduce:animate-none ${className}`} />;
}

/** Envuelve un grupo de bloques y avisa a los lectores de pantalla. */
export function SkeletonGroup({ children, className = '' }: { children: ReactNode; className?: string }) {
  const { t } = useTranslation();
  return (
    <div role="status" className={className}>
      <span className="sr-only">{t('common.loading')}</span>
      {children}
    </div>
  );
}

/** Filas de una lista o tabla. */
export function SkeletonRows({ count = 5, className = 'h-9' }: { count?: number; className?: string }) {
  return (
    <SkeletonGroup className="flex flex-col gap-2">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className={className} />
      ))}
    </SkeletonGroup>
  );
}

/** Rejilla de tarjetas (cajas, objetos, estadísticas). */
export function SkeletonCards({ count = 8, className = 'h-44' }: { count?: number; className?: string }) {
  return (
    <SkeletonGroup className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className={className} />
      ))}
    </SkeletonGroup>
  );
}
