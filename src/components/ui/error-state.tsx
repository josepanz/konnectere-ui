import type { ComponentProps, ReactNode } from 'react';
import { TriangleAlert } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Button } from './button';
import { useUiT } from '../../i18n/ui-t';

export interface ErrorStateProps extends Omit<ComponentProps<'div'>, 'title'> {
  title?: ReactNode;
  description?: ReactNode;
  /** Si se pasa, muestra el botón de reintento. */
  onRetry?: () => void;
  retryLabel?: string;
}

export function ErrorState({
  title,
  description,
  onRetry,
  retryLabel,
  className,
  ...props
}: ErrorStateProps) {
  const t = useUiT();
  return (
    <div
      data-slot="error-state"
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center gap-3 px-6 py-12 text-center',
        className,
      )}
      {...props}
    >
      <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <TriangleAlert className="size-6" aria-hidden />
      </div>
      <h3 className="text-base font-semibold">{title ?? t('errorState.title')}</h3>
      <p className="max-w-sm text-sm text-muted-foreground">
        {description ?? t('errorState.description')}
      </p>
      {onRetry ? (
        <Button variant="outline" onClick={onRetry}>
          {retryLabel ?? t('errorState.retry')}
        </Button>
      ) : null}
    </div>
  );
}
