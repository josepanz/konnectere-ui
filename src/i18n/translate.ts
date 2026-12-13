import type { Locale, Messages } from './messages';

export type MessageParams = Record<string, string | number>;
export type OverridesMap = Readonly<Record<Locale, Readonly<Record<string, Messages>>>>;

/** `pt-BR` → `pt`. */
export function baseLocale(locale: Locale): Locale {
  return locale.split('-')[0] ?? locale;
}

/** Cadena de búsqueda: locale exacto, idioma base, fallback exacto y fallback base, sin repetir. */
export function localeChain(locale: Locale, fallback: Locale): Locale[] {
  return [...new Set([locale, baseLocale(locale), fallback, baseLocale(fallback)])];
}

function interpolate(template: string, params: MessageParams | undefined): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name];
    return value === undefined ? match : String(value);
  });
}

export interface TranslateSource {
  catalog: Readonly<Record<Locale, Messages>>;
  overrides: OverridesMap;
  ns: string;
  locale: Locale;
  fallback: Locale;
}

function lookup(source: TranslateSource, chain: Locale[], key: string): string | undefined {
  for (const locale of chain) {
    const value = source.overrides[locale]?.[source.ns]?.[key] ?? source.catalog[locale]?.[key];
    if (value !== undefined) return value;
  }
  return undefined;
}

/**
 * Resuelve una clave: overrides y catálogo siguiendo la cadena de idiomas. Con `params.count`
 * numérico elige `key.<categoría>` (`Intl.PluralRules`) y cae a `key.other`.
 * Devuelve `undefined` si la clave no existe en ningún idioma.
 */
export function translate(
  source: TranslateSource,
  key: string,
  params?: MessageParams,
): string | undefined {
  const { locale } = source;
  const chain = localeChain(locale, source.fallback);
  let template: string | undefined;
  const count = params?.['count'];
  if (typeof count === 'number') {
    const category = pluralCategory(locale, count);
    template = lookup(source, chain, `${key}.${category}`) ?? lookup(source, chain, `${key}.other`);
  }
  template ??= lookup(source, chain, key);
  return template === undefined ? undefined : interpolate(template, params);
}

function pluralCategory(locale: Locale, count: number): Intl.LDMLPluralRule {
  try {
    return new Intl.PluralRules(locale).select(count);
  } catch {
    return 'other';
  }
}
