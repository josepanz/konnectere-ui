import type { Locale } from './messages';

export type DateInput = Date | number | string;

function toDate(value: DateInput): Date {
  return value instanceof Date ? value : new Date(value);
}

export interface Formatters {
  formatDate: (value: DateInput, options?: Intl.DateTimeFormatOptions) => string;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
  formatRelative: (
    value: DateInput,
    options?: { now?: DateInput; numeric?: Intl.RelativeTimeFormatNumeric },
  ) => string;
}

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['week', 7 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
  ['second', 1],
];

/** Formateadores `Intl` ligados a un idioma. Un valor inválido devuelve cadena vacía. */
export function createFormatters(locale: Locale): Formatters {
  return {
    formatDate(value, options = { dateStyle: 'medium' }) {
      const date = toDate(value);
      return Number.isNaN(date.getTime())
        ? ''
        : new Intl.DateTimeFormat(locale, options).format(date);
    },
    formatNumber(value, options) {
      return new Intl.NumberFormat(locale, options).format(value);
    },
    formatRelative(value, options = {}) {
      const target = toDate(value).getTime();
      const now = toDate(options.now ?? Date.now()).getTime();
      if (Number.isNaN(target) || Number.isNaN(now)) return '';
      const seconds = Math.round((target - now) / 1000);
      const abs = Math.abs(seconds);
      const [unit, size] = UNITS.find(([, span]) => abs >= span) ?? ['second', 1];
      const rtf = new Intl.RelativeTimeFormat(locale, { numeric: options.numeric ?? 'auto' });
      return rtf.format(Math.trunc(seconds / size), unit);
    },
  };
}
