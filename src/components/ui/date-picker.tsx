import { useState } from 'react';
import { CalendarIcon } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Button } from './button';
import { Calendar, type CalendarProps } from './calendar';
import { Popover, PopoverContent, PopoverTrigger } from './popover';
import { useUiT } from '../../i18n/ui-t';
import { useI18n } from '../../i18n/i18n-provider';

export interface DatePickerProps {
  value?: Date;
  onChange?: (date: Date | undefined) => void;
  placeholder?: string;
  disabled?: boolean;
  /** Formateador de la fecha mostrada. Por defecto `Intl` con el idioma activo de `I18nProvider` (`es` sin provider). */
  formatDate?: (date: Date) => string;
  /** Props extra para el calendario (por ejemplo `disabled`, `fromDate`). */
  calendarProps?: Omit<CalendarProps, 'mode' | 'selected' | 'onSelect'>;
  className?: string;
  id?: string;
  'aria-invalid'?: boolean;
}

export function DatePicker({
  value,
  onChange,
  placeholder,
  disabled,
  formatDate,
  calendarProps,
  className,
  id,
  'aria-invalid': invalid,
}: DatePickerProps) {
  const t = useUiT();
  const i18n = useI18n();
  const format =
    formatDate ??
    ((date: Date) => i18n.formatDate(date, { day: '2-digit', month: 'short', year: 'numeric' }));
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          variant="outline"
          disabled={disabled}
          aria-invalid={invalid}
          className={cn(
            'w-full justify-start font-normal aria-invalid:border-destructive',
            !value && 'text-muted-foreground',
            className,
          )}
        >
          <CalendarIcon className="size-4" aria-hidden />
          {value ? format(value) : (placeholder ?? t('datePicker.placeholder'))}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          {...calendarProps}
          mode="single"
          selected={value}
          defaultMonth={value}
          onSelect={(date) => {
            onChange?.(date);
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
