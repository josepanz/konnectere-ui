import type { ComponentProps } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/cn';
import { useUiT } from '../../i18n/ui-t';

const spinnerVariants = cva(
  'inline-block animate-spin rounded-full border-current border-t-transparent',
  {
    variants: {
      size: { sm: 'size-3.5 border-2', md: 'size-5 border-2', lg: 'size-8 border-[3px]' },
    },
    defaultVariants: { size: 'md' },
  },
);

export interface SpinnerProps
  extends Omit<ComponentProps<'span'>, 'children'>, VariantProps<typeof spinnerVariants> {
  /** Texto accesible. Por defecto "Cargando". */
  label?: string;
}

export function Spinner({ className, size, label, ...props }: SpinnerProps) {
  const t = useUiT();
  return (
    <span
      data-slot="spinner"
      role="status"
      aria-label={label ?? t('common.loading')}
      className={cn(spinnerVariants({ size }), className)}
      {...props}
    />
  );
}
