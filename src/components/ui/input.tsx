import type { ComponentProps } from 'react';
import { cn } from '../../lib/cn';

export interface InputProps extends ComponentProps<'input'> {
  /** Marca el campo como inválido (estilo y `aria-invalid`). */
  invalid?: boolean;
}

export function Input({ className, type = 'text', invalid, ...props }: InputProps) {
  return (
    <input
      data-slot="input"
      type={type}
      aria-invalid={invalid || props['aria-invalid']}
      className={cn(
        'flex h-9 w-full min-w-0 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors outline-none placeholder:text-muted-foreground file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive',
        className,
      )}
      {...props}
    />
  );
}
