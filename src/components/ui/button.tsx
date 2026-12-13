import type { ComponentProps, MouseEvent } from 'react';
import { Slot } from 'radix-ui';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/cn';
import { Spinner } from './spinner';

export const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/90',
        destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
        outline: 'border border-input bg-background hover:bg-accent hover:text-accent-foreground',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        ghost: 'hover:bg-accent hover:text-accent-foreground',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        sm: 'h-8 px-3 text-xs',
        md: 'h-9 px-4',
        lg: 'h-11 px-6 text-base',
      },
    },
    defaultVariants: { variant: 'default', size: 'md' },
  },
);

export interface ButtonProps extends ComponentProps<'button'>, VariantProps<typeof buttonVariants> {
  /** Renderiza el hijo en lugar de `<button>` (composición con enlaces del router). */
  asChild?: boolean;
  /** Muestra un spinner y deshabilita el botón. */
  loading?: boolean;
}

function AsChildButton({
  classes,
  inactive,
  loading,
  onClick,
  children,
  ...rest
}: Omit<ComponentProps<'button'>, 'disabled' | 'className' | 'type'> & {
  classes: string;
  inactive: boolean;
  loading: boolean;
}) {
  return (
    <Slot.Root
      data-slot="button"
      className={cn(classes, inactive && 'pointer-events-none opacity-50')}
      aria-disabled={inactive || undefined}
      aria-busy={loading || undefined}
      data-disabled={inactive ? '' : undefined}
      tabIndex={inactive ? -1 : undefined}
      onClick={
        inactive ? (event: MouseEvent<HTMLButtonElement>) => event.preventDefault() : onClick
      }
      {...rest}
    >
      {loading ? <Spinner size="sm" /> : null}
      <Slot.Slottable>{children}</Slot.Slottable>
    </Slot.Root>
  );
}

export function Button({
  className,
  variant,
  size,
  asChild = false,
  loading = false,
  disabled,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size }), className);
  if (asChild) {
    return (
      <AsChildButton
        classes={classes}
        inactive={Boolean(disabled) || loading}
        loading={loading}
        {...props}
      >
        {children}
      </AsChildButton>
    );
  }
  return (
    <button
      data-slot="button"
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <Spinner size="sm" /> : null}
      {children}
    </button>
  );
}
