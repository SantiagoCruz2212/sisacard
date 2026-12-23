import { forwardRef, type InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, className = '', ...props },
  ref,
) {
  const field = (
    <input
      ref={ref}
      className={`w-full min-h-10 rounded-lg border border-line bg-card px-3 text-[15px] text-fg placeholder:text-muted focus:border-primary ${className}`}
      {...props}
    />
  );
  if (!label) return field;
  return (
    <label className="mb-3 block text-sm text-muted">
      {label}
      <div className="mt-1">{field}</div>
      {error && <p className="mt-1 text-bad">{error}</p>}
    </label>
  );
});
