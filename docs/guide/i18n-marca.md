# i18n y marca desde configuración: `@konnectere/ui`

Guía de la API de internacionalización (`I18nProvider`, `useT`, `useI18n`, `defineMessages`, `LocaleSwitcher`) y de la marca cargada desde configuración (`brandFromConfig`, `applyBrand`). Disponible desde la versión **1.1.0**. Fuentes: `src/i18n/*` y `src/theme/brand-config.ts`, `src/theme/apply-brand.ts`.

## 1. Conceptos

- **Locale:** código BCP-47 (`es`, `en`, `pt-BR`). Incluidos en `ui`: `es` (default) y `en`.
- **Namespace:** cada paquete registra sus textos bajo un nombre propio (`ui`, `shell`, `auth`, `admin`, `crm`, `content`). Las claves son planas: `seccion.clave`.
- **Un solo provider:** lo monta el shell. En desarrollo o standalone, cada MFE monta el suyo.
- **Sin provider todo funciona en `es`:** `useT`, `useI18n` y los componentes de `ui` no fallan si falta el provider; usan el idioma `es` y `setLocale` no hace nada.
- **Sin dependencias nuevas:** todo se apoya en `Intl` (`PluralRules`, `DateTimeFormat`, `NumberFormat`, `RelativeTimeFormat`, `DisplayNames`).

## 2. API (firmas exactas)

```ts
type Locale = string;
type Messages = Record<string, string>;
interface MessageCatalog {
  readonly ns: string;
  readonly messages: Readonly<Record<Locale, Messages>>;
}

function defineMessages(ns: string, messages: Readonly<Record<Locale, Messages>>): MessageCatalog;

interface I18nProviderProps {
  children: ReactNode;
  locale?: Locale; // idioma por defecto de la app (DEFAULT_LOCALE); la elección guardada gana al montar
  fallbackLocale?: Locale; // default 'es'
  overrides?: Record<Locale, Record<string, Messages>>; // { [locale]: { [ns]: { clave: texto } } }
  supportedLocales?: readonly Locale[]; // default: es, en, los de overrides y los registrados
  onLocaleChange?: (locale: Locale) => void;
  disablePersistence?: boolean; // sin localStorage ni navigator (tests, Storybook)
}
function I18nProvider(props: I18nProviderProps): JSX.Element;

type TFunction = (key: string, params?: Record<string, string | number>) => string;
function useT(ns: string): TFunction;

interface I18nContextValue {
  locale: Locale;
  fallbackLocale: Locale;
  overrides: OverridesMap;
  setLocale: (locale: Locale) => void;
  supportedLocales: readonly Locale[];
  formatDate: (value: Date | number | string, options?: Intl.DateTimeFormatOptions) => string;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
  formatRelative: (
    value: Date | number | string,
    options?: { now?: Date | number | string; numeric?: Intl.RelativeTimeFormatNumeric },
  ) => string;
}
function useI18n(): I18nContextValue;

function LocaleSwitcher(props: {
  className?: string;
  labels?: Record<Locale, string>; // por defecto, nombre nativo vía Intl.DisplayNames
  'aria-label'?: string; // por defecto, ui: localeSwitcher.label
}): JSX.Element;

// Helpers de resolución (los usa el provider; útiles para el bootstrap del shell)
const LOCALE_STORAGE_KEY = 'knx_locale';
function resolveLocale(input: {
  supported: readonly Locale[];
  stored?: string | null;
  configured?: string | null;
  navigatorLanguages?: readonly string[];
}): Locale;
function matchLocale(
  candidate: string | null | undefined,
  supported: readonly Locale[],
): Locale | undefined;
```

Tipos auxiliares exportados: `MessageParams`, `OverridesMap`, `DateInput`, `Formatters`, `ResolveLocaleInput`.

## 3. Resolución del idioma

1. Elección guardada en `localStorage['knx_locale']` (si está soportada).
2. `locale` del provider (típicamente `DEFAULT_LOCALE` de la config).
3. `navigator.languages` (la primera soportada; `en-US` coincide con `en`).
4. `es`.

`setLocale(l)` ignora idiomas no soportados, guarda la elección, setea `<html lang>` y llama a `onLocaleChange`. Si la prop `locale` cambia después del montaje, el nuevo valor se aplica.

## 4. Traducir: `useT`

```tsx
import { defineMessages, useT } from '@konnectere/ui';

export const crmMessages = defineMessages('crm', {
  es: {
    'contacts.title': 'Contactos',
    'contacts.count.one': '{count} contacto',
    'contacts.count.other': '{count} contactos',
    greeting: 'Hola {name}',
  },
  en: {
    'contacts.title': 'Contacts',
    'contacts.count.one': '{count} contact',
    'contacts.count.other': '{count} contacts',
    greeting: 'Hello {name}',
  },
});

export function ContactsHeader({ total, name }: { total: number; name: string }) {
  const t = useT('crm');
  return (
    <header>
      <h1>{t('contacts.title')}</h1>
      <p>{t('greeting', { name })}</p>
      <p>{t('contacts.count', { count: total })}</p>
    </header>
  );
}
```

Reglas de `t(key, params?)`:

- **Interpolación:** `{nombre}` se reemplaza por `params.nombre`. Un parámetro ausente deja el `{nombre}` visible.
- **Plurales:** si `params.count` es un número, busca `key.<categoría>` con `Intl.PluralRules` (`one`, `other`, `few`, `many`...) y cae a `key.other`; si tampoco existe, usa `key`. En `es` y `en` alcanza con `one` y `other`.
- **Clave faltante:** busca en el idioma pedido, en su idioma base (`pt-BR` → `pt`), en `fallbackLocale` y, si no está, devuelve la propia clave. En desarrollo emite un `console.warn` por clave (una vez).
- **Registrar antes de renderizar:** llamá `defineMessages` al cargar el módulo del MFE. Registrar dos veces el mismo namespace combina los idiomas (el último gana por clave). El registro vive en `globalThis`, así que shell y MFE con copias separadas de `ui` comparten catálogos.

## 5. Formateo: `useI18n`

```tsx
const { locale, formatDate, formatNumber, formatRelative } = useI18n();
formatDate(new Date(), { dateStyle: 'long' }); // por defecto { dateStyle: 'medium' }
formatNumber(1234.5, { style: 'currency', currency: 'USD' });
formatRelative(Date.now() - 3 * 3600_000); // "hace 3 horas" / "3 hours ago"
```

`formatDate` y `formatRelative` devuelven `''` ante una fecha inválida. `formatRelative` elige la unidad (segundos a años) y usa `numeric: 'auto'` ("ayer", "now").

## 6. Overrides: renombrar textos sin recompilar

El operador puede reemplazar textos de cualquier namespace. El shell carga el JSON (`I18N_OVERRIDES_URL`) y lo pasa al provider:

```json
{ "es": { "crm": { "contacts.title": "Clientes", "contacts.count.other": "{count} clientes" } } }
```

```tsx
<I18nProvider locale="es" overrides={overrides}>
  <App />
</I18nProvider>
```

Los overrides tienen prioridad sobre el catálogo del mismo idioma. Los idiomas que aparecen sólo en overrides pasan a ser seleccionables. Pasá un objeto estable (`useMemo` o constante): un objeto nuevo en cada render invalida los traductores memoizados.

## 7. `LocaleSwitcher`

Selector de idioma pensado para el menú de usuario del shell. Lista `supportedLocales` con su nombre nativo ("Español", "English") y persiste la elección.

```tsx
<UserMenu user={user} items={[]} />
<LocaleSwitcher />
```

## 8. Textos internos de `ui` (namespace `ui`)

Todo texto propio de los componentes pasa por el namespace `ui` (`es`/`en`): cierre de diálogos, `Spinner`, `ConfirmDialog`, `ErrorState`, `Combobox`, `DatePicker` y `Calendar` (locale de `react-day-picker`), `Pagination`, `Breadcrumb`, `DataTable` (búsqueda, columnas, selección, paginación, plurales), `AppShell`, `Sidebar`, `CommandPalette`, `Topbar`, `NotificationsBell`, `UserMenu`, `ThemeToggle`, `BrandSelector`.

Las props de texto de los componentes (`placeholder`, `emptyText`, `confirmLabel`, `retryLabel`, `logoutLabel`, `mobileMenuLabel`, `title`...) siguen existiendo y, si se pasan, ganan sobre la traducción. Para cambiar un texto de `ui` en toda la app, usá un override: `{ "es": { "ui": { "common.noResults": "Nada por acá" } } }`.

Claves de `ui` (idénticas en `es` y `en`; la paridad la verifica un test): `common.close|loading|noResults|search`, `alertDialog.confirm|cancel`, `breadcrumb.label|more`, `combobox.placeholder`, `datePicker.placeholder`, `errorState.title|description|retry`, `pagination.label|previous|next|page`, `dataTable.*`, `appShell.menu|navigation`, `commandPalette.title|description|placeholder`, `topbar.*`, `theme.*`, `localeSwitcher.label`.

## 9. Marca desde configuración

### 9.1 Forma del JSON

```json
{
  "id": "acme",
  "name": "Acme",
  "title": "Acme Portal",
  "logoUrl": "https://cdn.acme.example/logo.svg",
  "logoDarkUrl": "/assets/logo-dark.svg",
  "faviconUrl": "https://cdn.acme.example/favicon.png",
  "fontCssUrl": "https://fonts.acme.example/inter.css",
  "light": { "primary": "oklch(0.55 0.2 260)", "primary-foreground": "#ffffff" },
  "dark": { "primary": "oklch(0.7 0.15 260)" },
  "base": { "radius": "0.5rem", "font-sans": "\"Inter\", system-ui, sans-serif" }
}
```

Sólo `id` y `name` son obligatorios. `light`/`dark` aceptan los nombres de `COLOR_TOKENS`; `base`, los de `BASE_TOKENS`.

### 9.2 `brandFromConfig(input: unknown): Brand`

Valida estrictamente JSON no confiable y devuelve una `Brand` (`logoUrl` pasa a `brand.logo`). Si hay problemas lanza `BrandConfigError` con `issues: readonly string[]` (todos los hallazgos juntos). Reglas:

| Campo                                  | Regla                                                                                                                                                                     |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| claves                                 | sólo las del shape; `$schema` se ignora; cualquier otra se rechaza                                                                                                        |
| `id`                                   | kebab-case en minúsculas, hasta 60 caracteres                                                                                                                             |
| `name`, `title`                        | texto no vacío (80 / 120 caracteres), sin caracteres de control                                                                                                           |
| `light`, `dark`                        | tokens conocidos; valor `#hex` (3, 4, 6 u 8 dígitos), `oklch()`, `oklab()`, `rgb()`, `rgba()`, `hsl()` o `hsla()`, con caracteres numéricos/básicos, hasta 200 caracteres |
| `base`                                 | tokens conocidos; valor sin `;` `{` `}` `<` `>` `\`, sin `url(`, `@import`, `expression(`, `/*` ni `javascript:`                                                          |
| `logoUrl`, `logoDarkUrl`, `faviconUrl` | `https:`, ruta relativa al origen (`/x`, nunca `//host`) o `data:image/`                                                                                                  |
| `fontCssUrl`                           | `https:` o ruta relativa al origen (no `data:`)                                                                                                                           |

Exports adicionales: `isSafeCssColor(value)`, `isSafeBaseValue(value)`, `isSafeUrl(value, { allowDataImage })`.

### 9.3 `applyBrand(brand: Brand, doc: Document = document): void`

Aplica la marca al documento sin esperar a React (para el bootstrap del shell, antes de montar):

- inyecta el CSS de `brandToCss(brand)` en un único `<style data-knx-brand-style>` (se reemplaza en cada llamada);
- setea `data-knx-brand="<id>"` en `<html>`;
- `document.title` si hay `title`;
- favicon: reutiliza el `<link rel~="icon">` existente o crea uno;
- `fontCssUrl` como `<link rel="stylesheet" data-knx-brand-font>` (se quita si la nueva marca no lo define).

Es idempotente y revalida URLs y tokens (lanza `Error` si una `Brand` armada a mano trae valores inseguros). Constante exportada: `BRAND_STYLE_ATTRIBUTE = 'data-knx-brand-style'`.

### 9.4 Integración con `ThemeProvider`

`applyBrand` y `ThemeProvider` usan el mismo selector (`:root[data-knx-brand="<id>"]`), así que conviven: aplicá la marca en el bootstrap y pasala también al provider para tener selector, modo claro/oscuro y `BrandLogo`.

```tsx
const brand = brandFromConfig(window.__KNX_ENV__?.BRAND);
applyBrand(brand);
createRoot(el).render(
  <ThemeProvider brand={brand} brands={[brand]}>
    <App />
  </ThemeProvider>,
);
```

`BrandLogo` usa `brand.logoDarkUrl` en modo oscuro cuando existe.

### 9.5 Bootstrap seguro

```ts
let brand = defaultBrand;
try {
  brand = brandFromConfig(await loadBrandJson());
} catch (error) {
  console.error('Marca inválida, se usa la predeterminada', error);
}
applyBrand(brand);
```

Un error de validación nunca debe dejar la pantalla rota: registrá el error y usá `defaultBrand`.

## 10. Troubleshooting

| Síntoma                                                 | Causa y solución                                                                                                                                                                                           |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Se ve la clave (`crm.title`) en pantalla                | La clave no existe en el idioma ni en el de respaldo, o el namespace no se registró antes del render. Revisá el `console.warn` (sólo en desarrollo) y que `defineMessages` se ejecute al cargar el módulo. |
| El idioma no cambia al elegirlo                         | Falta `I18nProvider` (sin provider el idioma queda en `es`), o el idioma no está en `supportedLocales`.                                                                                                    |
| El `<html lang>` o el idioma vuelven a `es` al recargar | `disablePersistence` activo, o `localStorage` bloqueado.                                                                                                                                                   |
| Los overrides no se aplican                             | El JSON debe ser `{ [locale]: { [namespace]: { clave: texto } } }`; para plurales usá `clave.one`/`clave.other`.                                                                                           |
| `BrandConfigError: Config de marca inválida: ...`       | Mirá `error.issues`: cada elemento indica el campo y la regla incumplida.                                                                                                                                  |
| `Valor de token inválido en la marca`                   | Un `Brand` armado a mano pasó por `brandToCss` con `;`, `{`, `}`, `<` o `>` en un token. Usá `brandFromConfig`.                                                                                            |
| `Brand "faviconUrl" inválida: URL no permitida`         | `applyBrand` sólo acepta `https:`, `/ruta` o `data:image/` (la fuente no admite `data:`).                                                                                                                  |
