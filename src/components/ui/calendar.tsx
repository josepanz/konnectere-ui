import type { ComponentProps } from 'react';
import { DayPicker, getDefaultClassNames } from 'react-day-picker';
import { es } from 'react-day-picker/locale';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/cn';
import { buttonVariants } from './button';

export type CalendarProps = ComponentProps<typeof DayPicker>;

/** Calendario (react-day-picker) estilizado con tokens; locale `es` por defecto. */
export function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  const defaults = getDefaultClassNames();
  return (
    <DayPicker
      locale={es}
      showOutsideDays={showOutsideDays}
      className={cn('p-3', className)}
      classNames={{
        root: cn('w-fit', defaults.root),
        months: 'relative flex flex-col gap-4 sm:flex-row',
        month: 'flex w-full flex-col gap-3',
        nav: 'absolute inset-x-0 top-0 flex w-full items-center justify-between',
        button_previous: cn(buttonVariants({ variant: 'ghost' }), 'size-8 p-0'),
        button_next: cn(buttonVariants({ variant: 'ghost' }), 'size-8 p-0'),
        month_caption: 'flex h-8 items-center justify-center text-sm font-medium',
        weekdays: 'flex',
        weekday: 'w-9 text-[0.8rem] font-normal text-muted-foreground',
        week: 'mt-1 flex w-full',
        day: 'size-9 p-0 text-center text-sm',
        day_button: cn(
          buttonVariants({ variant: 'ghost' }),
          'size-9 p-0 font-normal in-data-[selected=true]:bg-primary in-data-[selected=true]:text-primary-foreground in-data-[selected=true]:hover:bg-primary',
        ),
        today: 'rounded-md bg-accent text-accent-foreground',
        outside: 'text-muted-foreground opacity-60',
        disabled: 'text-muted-foreground opacity-50',
        hidden: 'invisible',
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation, className: chevronClass }) =>
          orientation === 'left' ? (
            <ChevronLeft className={cn('size-4', chevronClass)} aria-hidden />
          ) : (
            <ChevronRight className={cn('size-4', chevronClass)} aria-hidden />
          ),
      }}
      {...props}
    />
  );
}
