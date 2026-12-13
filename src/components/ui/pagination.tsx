import type { ComponentProps } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/cn';
import { buttonVariants } from './button';
import { useUiT } from '../../i18n/ui-t';

export interface PaginationProps extends Omit<ComponentProps<'nav'>, 'onChange'> {
  /** Página actual, base 1. */
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  /** Páginas visibles a cada lado de la actual. Por defecto 1. */
  siblingCount?: number;
}

/** Calcula los elementos a mostrar: números y `'ellipsis'`. */
export function getPageItems(
  page: number,
  pageCount: number,
  siblingCount = 1,
): (number | 'ellipsis')[] {
  const total = siblingCount * 2 + 5;
  if (pageCount <= total) return Array.from({ length: pageCount }, (_, i) => i + 1);
  const left = Math.max(page - siblingCount, 2);
  const right = Math.min(page + siblingCount, pageCount - 1);
  const items: (number | 'ellipsis')[] = [1];
  if (left > 2) items.push('ellipsis');
  for (let p = left; p <= right; p += 1) items.push(p);
  if (right < pageCount - 1) items.push('ellipsis');
  items.push(pageCount);
  return items;
}

export function Pagination({
  page,
  pageCount,
  onPageChange,
  siblingCount = 1,
  className,
  ...props
}: PaginationProps) {
  const t = useUiT();
  const items = getPageItems(page, pageCount, siblingCount);
  const itemClass = (active: boolean) =>
    cn(buttonVariants({ variant: active ? 'outline' : 'ghost', size: 'sm' }), 'min-w-8 px-2');
  return (
    <nav
      data-slot="pagination"
      aria-label={t('pagination.label')}
      className={cn('flex items-center gap-1', className)}
      {...props}
    >
      <button
        type="button"
        className={itemClass(false)}
        aria-label={t('pagination.previous')}
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        <ChevronLeft className="size-4" aria-hidden />
      </button>
      {items.map((item, index) =>
        item === 'ellipsis' ? (
          <span key={`e${index}`} aria-hidden className="px-1 text-muted-foreground">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            className={itemClass(item === page)}
            aria-label={t('pagination.page', { page: item })}
            aria-current={item === page ? 'page' : undefined}
            onClick={() => onPageChange(item)}
          >
            {item}
          </button>
        ),
      )}
      <button
        type="button"
        className={itemClass(false)}
        aria-label={t('pagination.next')}
        disabled={page >= pageCount}
        onClick={() => onPageChange(page + 1)}
      >
        <ChevronRight className="size-4" aria-hidden />
      </button>
    </nav>
  );
}
