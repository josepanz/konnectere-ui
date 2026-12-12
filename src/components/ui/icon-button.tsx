import type { ComponentProps } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/cn';
import { buttonVariants } from './button';

const iconButtonSize = cva('', {
  variants: { size: { sm: 'size-8', md: 'size-9', lg: 'size-11' } },
  defaultVariants: { size: 'md' },
});

export interface IconButtonProps
  extends
    Omit<ComponentProps<'button'>, 'aria-label'>,
    Pick<VariantProps<typeof buttonVariants>, 'variant'>,
    VariantProps<typeof iconButtonSize> {
  /** Obligatorio: un botón de sólo icono necesita nombre accesible. */
  'aria-label': string;
}

export function IconButton({
  className,
  variant = 'ghost',
  size,
  type = 'button',
  ...props
}: IconButtonProps) {
  return (
    <button
      data-slot="icon-button"
      type={type}
      className={cn(buttonVariants({ variant }), 'px-0', iconButtonSize({ size }), className)}
      {...props}
    />
  );
}
