import type { HTMLAttributes, ReactNode } from 'react';

export function Page({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return <main className={`enter mx-auto max-w-5xl px-4 py-6 ${className}`} {...props} />;
}

export function PageHeader({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="flex items-center gap-2.5 text-2xl font-semibold">{title}</h1>
      <div className="flex items-center gap-2">{children}</div>
    </header>
  );
}

/** Contenido principal + columna lateral (chat). Una sola columna en pantallas chicas. */
export function SplitLayout({ main, side }: { main: ReactNode; side: ReactNode }) {
  return (
    <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_320px]">
      <div className="flex min-w-0 flex-col gap-6">{main}</div>
      {side}
    </div>
  );
}
