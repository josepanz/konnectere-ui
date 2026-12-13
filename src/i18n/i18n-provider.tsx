import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createFormatters, type Formatters } from './format';
import {
  BUILT_IN_LOCALES,
  FALLBACK_LOCALE,
  getCatalog,
  registeredLocales,
  type Locale,
} from './messages';
import { translate, type MessageParams, type OverridesMap } from './translate';

/** Clave de `localStorage` donde se guarda el idioma elegido. */
export const LOCALE_STORAGE_KEY = 'knx_locale';

export interface I18nProviderProps {
  children: ReactNode;
  /**
   * Idioma por defecto de la app (típicamente `DEFAULT_LOCALE` de la config). La elección guardada
   * en `localStorage` tiene prioridad al montar; si la prop cambia después, se aplica.
   */
  locale?: Locale;
  /** Idioma de respaldo para claves faltantes. Por defecto `es`. */
  fallbackLocale?: Locale;
  /** Textos que reemplazan a los del catálogo: `{ [locale]: { [ns]: { clave: texto } } }`. */
  overrides?: OverridesMap;
  /** Idiomas seleccionables. Por defecto: `es`, `en`, los de los overrides y los registrados. */
  supportedLocales?: readonly Locale[];
  /** Se llama al cambiar el idioma con `setLocale`. */
  onLocaleChange?: (locale: Locale) => void;
  /** No lee ni escribe `localStorage` ni usa `navigator.language`. */
  disablePersistence?: boolean;
}

export interface I18nContextValue extends Formatters {
  locale: Locale;
  fallbackLocale: Locale;
  overrides: OverridesMap;
  setLocale: (locale: Locale) => void;
  supportedLocales: readonly Locale[];
}

const EMPTY_OVERRIDES: OverridesMap = {};

const defaultFormatters = createFormatters(FALLBACK_LOCALE);
const DEFAULT_VALUE: I18nContextValue = {
  locale: FALLBACK_LOCALE,
  fallbackLocale: FALLBACK_LOCALE,
  overrides: EMPTY_OVERRIDES,
  setLocale: () => undefined,
  supportedLocales: BUILT_IN_LOCALES,
  ...defaultFormatters,
};

const I18nContext = createContext<I18nContextValue>(DEFAULT_VALUE);

function readStored(): string | null {
  try {
    return window.localStorage.getItem(LOCALE_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStored(locale: Locale): void {
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    /* almacenamiento no disponible: se ignora */
  }
}

/** Devuelve el locale soportado equivalente a `candidate` (exacto o por idioma base), si existe. */
export function matchLocale(
  candidate: string | null | undefined,
  supported: readonly Locale[],
): Locale | undefined {
  if (!candidate) return undefined;
  const lower = candidate.toLowerCase();
  const exact = supported.find((item) => item.toLowerCase() === lower);
  if (exact) return exact;
  const base = lower.split('-')[0];
  return supported.find((item) => item.toLowerCase() === base);
}

export interface ResolveLocaleInput {
  supported: readonly Locale[];
  /** Elección guardada del usuario. */
  stored?: string | null;
  /** `DEFAULT_LOCALE` de la config. */
  configured?: string | null;
  /** `navigator.languages`. */
  navigatorLanguages?: readonly string[];
}

/** Resolución: elección guardada, config, `navigator.language` (si está soportado) y `es`. */
export function resolveLocale(input: ResolveLocaleInput): Locale {
  const { supported, stored, configured, navigatorLanguages = [] } = input;
  return (
    matchLocale(stored, supported) ??
    matchLocale(configured, supported) ??
    navigatorLanguages.map((item) => matchLocale(item, supported)).find(Boolean) ??
    FALLBACK_LOCALE
  );
}

/** Provider único de i18n. Lo monta el shell; en standalone/dev lo monta cada MFE. */
export function I18nProvider({
  children,
  locale: configured,
  fallbackLocale = FALLBACK_LOCALE,
  overrides = EMPTY_OVERRIDES,
  supportedLocales,
  onLocaleChange,
  disablePersistence = false,
}: I18nProviderProps) {
  const supported = useMemo<readonly Locale[]>(
    () =>
      supportedLocales ?? [
        ...new Set([...BUILT_IN_LOCALES, ...Object.keys(overrides), ...registeredLocales()]),
      ],
    [supportedLocales, overrides],
  );
  const [locale, setLocaleState] = useState<Locale>(() =>
    resolveLocale({
      supported,
      stored: disablePersistence ? null : readStored(),
      configured,
      navigatorLanguages:
        disablePersistence || typeof navigator === 'undefined' ? [] : (navigator.languages ?? []),
    }),
  );

  // Un cambio posterior de la prop `locale` se aplica durante el render (patrón "derivar estado").
  const [previousConfigured, setPreviousConfigured] = useState(configured);
  if (previousConfigured !== configured) {
    setPreviousConfigured(configured);
    const next = matchLocale(configured, supported);
    if (next) setLocaleState(next);
  }

  useEffect(() => {
    document.documentElement.setAttribute('lang', locale);
  }, [locale]);

  const onChangeRef = useRef(onLocaleChange);
  useEffect(() => {
    onChangeRef.current = onLocaleChange;
  });

  const setLocale = useCallback(
    (next: Locale) => {
      const match = matchLocale(next, supported);
      if (!match) return;
      setLocaleState(match);
      if (!disablePersistence) writeStored(match);
      onChangeRef.current?.(match);
    },
    [supported, disablePersistence],
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      fallbackLocale,
      overrides,
      setLocale,
      supportedLocales: supported,
      ...createFormatters(locale),
    }),
    [locale, fallbackLocale, overrides, setLocale, supported],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

/** Idioma actual, `setLocale`, idiomas soportados y formateadores `Intl`. Funciona sin provider (`es`). */
export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}

export type TFunction = (key: string, params?: MessageParams) => string;

const warned = new Set<string>();

/**
 * Dev = `process.env.NODE_ENV !== 'production'`. El bundler del consumidor reemplaza ese literal; si
 * `process` no existe y nadie lo reemplazó, se considera producción (sin warnings).
 */
function isDevelopment(): boolean {
  try {
    return process.env.NODE_ENV !== 'production';
  } catch {
    return false;
  }
}

function warnMissing(ns: string, key: string, locale: Locale): void {
  if (!isDevelopment()) return;
  const id = `${locale}:${ns}:${key}`;
  if (warned.has(id)) return;
  warned.add(id);
  console.warn(`[i18n] Falta la clave "${key}" en el namespace "${ns}" (${locale})`);
}

/**
 * Traductor de un namespace. Interpola `{nombre}`; con `count` numérico elige `clave.one|other|...`.
 * Clave faltante: idioma de respaldo y, si tampoco está, la propia clave (con `console.warn` en dev).
 */
export function useT(ns: string): TFunction {
  const { locale, fallbackLocale, overrides } = useI18n();
  return useCallback(
    (key, params) => {
      const found = translate(
        { catalog: getCatalog(ns), overrides, ns, locale, fallback: fallbackLocale },
        key,
        params,
      );
      if (found !== undefined) return found;
      warnMissing(ns, key, locale);
      return key;
    },
    [ns, locale, fallbackLocale, overrides],
  );
}
