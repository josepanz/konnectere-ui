import type { ComponentProps } from 'react';
import { Toaster as Sonner, toast } from 'sonner';

export type ToasterProps = ComponentProps<typeof Sonner>;

/** Contenedor de toasts (sonner) con estilos de tokens. Montar una vez cerca de la raíz. */
export function Toaster({ toastOptions, ...props }: ToasterProps) {
  return (
    <Sonner
      className="toaster group"
      toastOptions={{
        ...toastOptions,
        classNames: {
          toast: 'group toast border bg-popover text-popover-foreground shadow-md',
          description: 'text-muted-foreground',
          actionButton: 'bg-primary text-primary-foreground',
          cancelButton: 'bg-muted text-muted-foreground',
          ...toastOptions?.classNames,
        },
      }}
      {...props}
    />
  );
}

export { toast };
