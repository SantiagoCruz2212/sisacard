import type { ButtonHTMLAttributes } from 'react';

const variants = {
  primary: 'bg-primary text-on-primary font-medium hover:enabled:brightness-110',
  secondary: 'border border-line bg-card text-fg hover:enabled:bg-hover',
  ghost: 'bg-transparent text-muted hover:enabled:bg-hover hover:enabled:text-fg',
} as const;

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof variants;
}

export function Button({ variant = 'secondary', className = '', type = 'button', ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3.5 text-sm whitespace-nowrap transition-[background-color,filter,scale] duration-150 active:enabled:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
