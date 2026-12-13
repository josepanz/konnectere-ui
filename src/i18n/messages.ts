/** Código de idioma BCP-47 (`es`, `en`, `pt-BR`...). */
export type Locale = string; // eslint-disable-line sonarjs/redundant-type-aliases -- nombre público de la API

/** Mensajes de un namespace para un idioma: claves planas `seccion.clave`. */
export type Messages = Record<string, string>;

/** Catálogo de un namespace: sus mensajes por idioma. */
export interface MessageCatalog {
  readonly ns: string;
  readonly messages: Readonly<Record<Locale, Messages>>;
}

/** Idioma por defecto del sistema. */
export const FALLBACK_LOCALE: Locale = 'es';
/** Idiomas incluidos en `ui` (cada MFE puede sumar otros con `defineMessages`). */
export const BUILT_IN_LOCALES: readonly Locale[] = ['es', 'en'];

// El registro vive en `globalThis` para que dos copias del paquete (p. ej. shell y MFE) compartan catálogos.
const REGISTRY_KEY = Symbol.for('konnectere.i18n.registry');
type Registry = Map<string, Record<Locale, Messages>>;

function registry(): Registry {
  const holder = globalThis as unknown as Record<symbol, Registry | undefined>;
  holder[REGISTRY_KEY] ??= new Map();
  return holder[REGISTRY_KEY];
}

/**
 * Registra los mensajes de un namespace (`crm`, `admin`, `auth`, `ui`...). Llamar una vez al cargar
 * el módulo. Registrar de nuevo el mismo namespace combina los idiomas (el último gana por clave).
 */
export function defineMessages(
  ns: string,
  messages: Readonly<Record<Locale, Messages>>,
): MessageCatalog {
  if (ns.trim() === '') throw new Error('defineMessages: el namespace no puede estar vacío');
  const current = registry();
  const merged: Record<Locale, Messages> = { ...current.get(ns) };
  for (const [locale, entries] of Object.entries(messages)) {
    merged[locale] = { ...merged[locale], ...entries };
  }
  current.set(ns, merged);
  return { ns, messages: merged };
}

/** Mensajes registrados de un namespace (vacío si no existe). */
export function getCatalog(ns: string): Readonly<Record<Locale, Messages>> {
  return registry().get(ns) ?? {};
}

/** Idiomas que algún namespace registrado define. */
export function registeredLocales(): Locale[] {
  const found = new Set<Locale>();
  for (const byLocale of registry().values()) {
    for (const locale of Object.keys(byLocale)) found.add(locale);
  }
  return [...found];
}
