import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { cn } from '../lib/cn';
import { useI18n, useT } from './i18n-provider';
import type { Locale } from './messages';

export interface LocaleSwitcherProps {
  className?: string;
  /** Nombres a mostrar por idioma. Por defecto, el nombre nativo vía `Intl.DisplayNames`. */
  labels?: Record<Locale, string>;
  /** `aria-label` del selector. Por defecto, el texto `ui` del idioma activo. */
  'aria-label'?: string;
}

function nativeName(locale: Locale): string {
  try {
    const name = new Intl.DisplayNames([locale], { type: 'language' }).of(locale);
    if (name && name !== locale) return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);
  } catch {
    /* código inválido: se muestra tal cual */
  }
  return locale;
}

/** Selector de idioma (para el menú de usuario del shell). Persiste la elección vía `useI18n`. */
export function LocaleSwitcher({
  className,
  labels,
  'aria-label': ariaLabel,
}: LocaleSwitcherProps) {
  const { locale, setLocale, supportedLocales } = useI18n();
  const t = useT('ui');
  return (
    <Select value={locale} onValueChange={setLocale}>
      <SelectTrigger
        data-slot="locale-switcher"
        className={cn('h-9 w-40', className)}
        aria-label={ariaLabel ?? t('localeSwitcher.label')}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {supportedLocales.map((item) => (
          <SelectItem key={item} value={item}>
            {labels?.[item] ?? nativeName(item)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
