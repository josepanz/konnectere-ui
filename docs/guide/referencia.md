# Referencia de API: `@konnectere/ui`

Referencia de cada export público de `src/index.ts` del paquete `@josepanz/konnectere-ui` (versión **1.1.0**, según `package.json`), consumido en el código como `@konnectere/ui` mediante el alias npm (ver [implementacion.md](./implementacion.md)).

Convenciones de esta referencia:

- **Fuente**: ruta relativa al repo `konnectere-ui` (raíz del paquete) y rango de líneas aproximado. Las rutas `src/components/ui/*.tsx` son el origen real; `index.ts` sólo reexporta.
- **Default**: valor de la desestructuración o de `cva`/`defaultProps` en el código. `—` significa sin default (la prop es opcional y no tiene efecto por defecto, o es obligatoria si la columna Tipo no tiene `?`).
- **Props nativas**: cuando un componente extiende `ComponentProps<'button'>`, `ComponentProps<'div'>`, etc., se heredan todas las props HTML del elemento; la tabla sólo lista las propias del componente.
- **Dónde**: todos los componentes son UI de presentación (React 19 + DOM, sin `fetch`, sin router, sin auth). Por eso se usan en **MFE** o en el **shell**, nunca en un **BFF**. Uso real observado (sólo lectura): `konnectere-shell/src/main.tsx` monta `ThemeProvider` y `TooltipProvider` en la raíz; `konnectere-shell/src/layouts/MainLayout.tsx` arma `AppShell` + `Sidebar` + `Topbar`; `konnectere-admin-web/src/components/list-table.tsx` usa `DataTable`.
- Los ejemplos están en bloques de código **verificados con tsc** (ver [Verificación](#verificación)). Cada bloque es un archivo completo con sus imports.

## Índice

1. [Entrada del paquete y CSS](#1-entrada-del-paquete-y-css)
2. [Tema, marcas y tokens](#2-tema-marcas-y-tokens)
3. [Utilidades y hooks](#3-utilidades-y-hooks)
4. [Iconos](#4-iconos)
5. [Componentes de acción y datos](#5-componentes-de-acción-y-datos)
6. [Campos de formulario](#6-campos-de-formulario)
7. [Navegación](#7-navegación)
8. [Overlays y feedback](#8-overlays-y-feedback)
9. [Formularios (react-hook-form)](#9-formularios-react-hook-form)
10. [DataTable](#10-datatable)
11. [Layout: shell, navegación y cabecera](#11-layout-shell-navegación-y-cabecera)
12. [Limitaciones conocidas](#limitaciones-conocidas)
13. [Verificación](#verificación)

---

## 1. Entrada del paquete y CSS

### 1.1 Exports del `package.json`

| Subpath          | Apunta a (dist)                       | Origen                                                           | Uso                                                                                                                     |
| ---------------- | ------------------------------------- | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `.`              | `dist/index.js` (+ `dist/index.d.ts`) | `package.json` `exports`                                         | Componentes, hooks, tema. ESM únicamente.                                                                               |
| `./styles.css`   | `dist/styles.css`                     | `src/styles/styles.css`                                          | CSS ya compilado (Tailwind + tokens + base + utilidades de los componentes). Para consumidores **sin** Tailwind propio. |
| `./theme.css`    | `dist/theme.css`                      | `src/styles/theme.css` (copia tal cual, `scripts/build-css.mjs`) | Tokens `--knx-*`, `@theme inline` y variante `dark`. Para consumidores **con** Tailwind 4.                              |
| `./brands/*.css` | `dist/brands/<id>.css`                | generado por `scripts/build-css.mjs`                             | CSS de marca sin JS. Sólo existen las 3 marcas incluidas: `default`, `emerald`, `slate-corporate`.                      |
| `./package.json` | `package.json`                        | `package.json`                                                   | Metadatos.                                                                                                              |

Sin subpath `./dist/...` público: cualquier import directo a `dist/` queda fuera del contrato.

### 1.2 Entrada de CSS

**Sin Tailwind propio** (`src/styles/styles.css`):

```css
/* Entrada de compilación: tokens + base + utilidades usadas por los componentes */
@import 'tailwindcss';
@import './theme.css';
@import './base.css';
@source '../components';
@source '../icons';
```

Por eso `styles.css` incluye el preflight de Tailwind y la capa `base` de `base.css` (fondo y tipografía de `body`, color de bordes). No conviene combinarlo con otro Tailwind en la misma app.

**Con Tailwind 4 propio** (`src/styles/theme.css` + `@source`): `theme.css` define el tema y el mapeo a utilidades, pero **no** incluye `base.css` ni el preflight. Ver [Limitaciones](#limitaciones-conocidas).

### 1.3 Script de build de CSS (`scripts/build-css.mjs`)

1. Compila `src/styles/styles.css` con el CLI de Tailwind (`node_modules/@tailwindcss/cli`) a `dist/styles.css` (minificado).
2. Copia `src/styles/theme.css` a `dist/theme.css`.
3. Importa `dist/theme/css.js` y `dist/theme/brands.js` y escribe `dist/brands/<id>.css` para cada marca de la lista `brands` (`src/theme/brands.ts:74`), con el encabezado `Usar con <html data-knx-brand="<id>">`.

Se ejecuta después de `vite build` y `tsc` (`package.json` script `build`). Sólo genera las marcas incluidas; una marca propia se genera en tiempo de ejecución con `brandToCss` (ver §2).

### 1.4 Variables de tema (`src/styles/theme.css`)

- `:root`: tokens de color en modo claro, `--knx-radius: 0.5rem`, fuentes, sombras, layout y `color-scheme: light`. Fuente: `src/styles/theme.css` (bloque `:root`).
- `.dark`: overrides de modo oscuro. Fuente: `src/styles/theme.css` (bloque `.dark`).
- `@media (prefers-color-scheme: dark) { :root:not(.light) { … } }`: modo oscuro automático cuando no hay clase `.light` ni `.dark` forzadas.
- `@custom-variant dark (&:where(.dark, .dark *))`: la variante `dark:` de Tailwind depende de la clase `.dark`.
- `@theme inline`: mapea `--color-*`, `--radius-*`, `--font-*` y `--shadow-*` a las variables `--knx-*`, de modo que `bg-primary`, `text-muted-foreground`, `rounded-lg`, `shadow-md`, etc. siguen la marca activa.

---

## 2. Tema, marcas y tokens

**Dónde:** el `ThemeProvider` va en la **raíz del shell**. Los MFE no lo montan: consumen el tema por CSS (`data-knx-brand` y clases en `<html>`) o por `useTheme()` si están dentro del mismo árbol React.

### 2.1 Flujo de theming

```mermaid
flowchart LR
  TP["ThemeProvider (props: brand, brands, mode)"] -->|"layout effect"| HTML["html: data-knx-brand = id"]
  TP -->|"classList"| CLS["html: clase light o dark"]
  TP -->|"inyecta"| STYLE["style id knx-brand-style"]
  STYLE --> BCSS["brandToCss: :root data-knx-brand, .light, .dark, media"]
  THEME["theme.css: --knx-* en :root y .dark"] -->|"sobrescribe"| BCSS
  HTML --> BCSS
  CLS --> BCSS
  THEME --> MAP["@theme inline: --color-*, --radius-*"]
  MAP --> UTIL["Utilidades: bg-primary, text-muted-foreground…"]
  UTIL --> COMP["Componentes (cva + cn)"]
  BCSS --> COMP
```

Orden de cascada: `theme.css` define los valores por defecto; `brandToCss` los sobrescribe con un selector de mayor especificidad (`:root[data-knx-brand="id"]`); la clase `light`/`dark` elige el bloque del modo.

### 2.2 `ThemeProvider` y `useTheme`

Fuente: `src/theme/theme-provider.tsx` (`ThemeProviderProps` líneas 30-41; `ThemeProvider` línea 77; `useTheme` línea 164).

| Nombre               | Tipo                            | Default                | Descripción                                                                                                                                                                              | Fuente                  |
| -------------------- | ------------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| `children`           | `ReactNode`                     | — (obligatoria)        | Contenido de la app.                                                                                                                                                                     | `theme-provider.tsx:31` |
| `brand`              | `Brand`                         | `defaultBrand`         | Marca inicial. Si `brands` no la incluye, se antepone a la lista. La persistida en `localStorage` tiene prioridad al montar (si su id existe); un cambio posterior de la prop se aplica. | `theme-provider.tsx:33` |
| `brands`             | `readonly Brand[]`              | `brands` (3 incluidas) | Marcas seleccionables (`setBrand`, `BrandSelector`).                                                                                                                                     | `theme-provider.tsx:35` |
| `mode`               | `'light' \| 'dark' \| 'system'` | `'system'`             | Modo inicial. El persistido tiene prioridad al montar; un cambio posterior de la prop se aplica.                                                                                         | `theme-provider.tsx:37` |
| `storageKey`         | `string`                        | `'knx:ui'`             | Prefijo de las claves: `<storageKey>:brand` y `<storageKey>:mode`.                                                                                                                       | `theme-provider.tsx:39` |
| `disablePersistence` | `boolean`                       | `false`                | No lee ni escribe `localStorage`.                                                                                                                                                        | `theme-provider.tsx:41` |

Valor que devuelve `useTheme()` (`ThemeContextValue`, `theme-provider.tsx:18-28`):

| Nombre         | Tipo                        | Descripción                                                                         |
| -------------- | --------------------------- | ----------------------------------------------------------------------------------- |
| `brand`        | `Brand`                     | Marca activa.                                                                       |
| `brands`       | `readonly Brand[]`          | Marcas disponibles (incluye la de `brand` si faltaba).                              |
| `mode`         | `ThemeMode`                 | Modo elegido: `'light' \| 'dark' \| 'system'`.                                      |
| `resolvedMode` | `ResolvedMode`              | Modo efectivo: `'light' \| 'dark'` (resuelve `system` con `prefers-color-scheme`).  |
| `setBrand`     | `(id: string) => void`      | Cambia la marca. Ignora ids desconocidos (sin error). Persiste si hay persistencia. |
| `setMode`      | `(mode: ThemeMode) => void` | Cambia el modo y lo persiste.                                                       |
| `toggleMode`   | `() => void`                | Pasa al modo opuesto al efectivo (`dark` ↔ `light`).                                |

Comportamiento verificado por lectura del código:

- Al montar aplica `data-knx-brand="<id>"` y la clase `light` o `dark` en `document.documentElement`, quitando antes ambas clases (`theme-provider.tsx`, layout effect de la línea ~ 'root.setAttribute').
- Inyecta un `<style id="knx-brand-style">` con `brandToCss` de **todas** las marcas disponibles y lo actualiza cuando cambia la lista.
- Escucha `prefers-color-scheme` con `matchMedia` sólo mientras está montado.
- `useTheme()` fuera del provider lanza error (ver [troubleshooting.md](./troubleshooting.md)).

Ejemplo:

```tsx
import { ThemeProvider, brands, emeraldBrand, useTheme } from '@konnectere/ui';

function ThemeControls() {
  const { brand, mode, resolvedMode, setBrand, setMode, toggleMode } = useTheme();
  return (
    <div>
      <p>
        Marca: {brand.name} · modo: {mode} (efectivo: {resolvedMode})
      </p>
      <button type="button" onClick={() => setBrand(emeraldBrand.id)}>
        Esmeralda
      </button>
      <button type="button" onClick={() => setMode('dark')}>
        Oscuro
      </button>
      <button type="button" onClick={toggleMode}>
        Alternar
      </button>
    </div>
  );
}

export function App() {
  return (
    <ThemeProvider brand={emeraldBrand} brands={brands} mode="system" storageKey="app:ui">
      <ThemeControls />
    </ThemeProvider>
  );
}
```

### 2.3 Marcas: `Brand`, `createBrand` y marcas incluidas

Fuente: `src/theme/brand.ts` (`Brand` línea 5; `createBrand` línea 21) y `src/theme/brands.ts`.

`Brand`:

| Nombre        | Tipo                  | Default | Descripción                                                                            | Fuente        |
| ------------- | --------------------- | ------- | -------------------------------------------------------------------------------------- | ------------- |
| `id`          | `string`              | —       | Identificador en kebab-case minúsculas (`^[a-z][a-z0-9-]*$`). Lo valida `createBrand`. | `brand.ts:6`  |
| `name`        | `string`              | —       | Nombre visible (selector de marca, logo). No puede ser vacío (tras `trim`).            | `brand.ts:7`  |
| `logo`        | `ReactNode \| string` | —       | Nodo React, o URL (también `data:`) que se renderiza como `<img>` en `BrandLogo`.      | `brand.ts:9`  |
| `title`       | `string`              | —       | Título de la pestaña; lo aplica `applyBrand`.                                          | `brand.ts`    |
| `logoDarkUrl` | `string`              | —       | Logo para modo oscuro (`BrandLogo` lo usa si existe).                                  | `brand.ts`    |
| `faviconUrl`  | `string`              | —       | Favicon; lo aplica `applyBrand`.                                                       | `brand.ts`    |
| `fontCssUrl`  | `string`              | —       | Hoja de estilos de la tipografía; la carga `applyBrand`.                               | `brand.ts`    |
| `light`       | `ColorTokens`         | —       | Overrides de color para modo claro.                                                    | `brand.ts:12` |
| `dark`        | `ColorTokens`         | —       | Overrides de color para modo oscuro.                                                   | `brand.ts:14` |
| `base`        | `BaseTokens`          | —       | Overrides no cromáticos (radio, tipografía, sombras, layout), válidos en ambos modos.  | `brand.ts:16` |

Para cargar una marca desde JSON de configuración (no confiable) usá `brandFromConfig` y `applyBrand`: ver [i18n-marca.md](./i18n-marca.md#9-marca-desde-configuración).

`createBrand(brand: Brand): Brand` valida `id` y `name` y devuelve una copia. Lanza error si fallan (ver troubleshooting). Es la única validación de `id`: un objeto `Brand` armado a mano no pasa por ella.

Marcas incluidas (`src/theme/brands.ts`):

| Export                | id                | name                | Descripción                                                          | Fuente         |
| --------------------- | ----------------- | ------------------- | -------------------------------------------------------------------- | -------------- |
| `defaultBrand`        | `default`         | Predeterminada      | Índigo neutra. No genera overrides (usa los valores de `theme.css`). | `brands.ts:11` |
| `emeraldBrand`        | `emerald`         | Esmeralda           | Verde esmeralda; `base.radius = 0.75rem`.                            | `brands.ts:18` |
| `slateCorporateBrand` | `slate-corporate` | Pizarra corporativa | Tonos pizarra; `base.radius = 0.25rem` y `font-sans` propio.         | `brands.ts:46` |
| `brands`              | —                 | —                   | Lista `[defaultBrand, emeraldBrand, slateCorporateBrand] as const`.  | `brands.ts:74` |

Ejemplo (marca propia y uso de `brandToCss`):

```tsx
import {
  BASE_TOKENS,
  BRAND_ATTRIBUTE,
  COLOR_TOKENS,
  brandToCss,
  createBrand,
  defaultBrand,
  slateCorporateBrand,
  type BaseTokenName,
  type ColorTokenName,
} from '@konnectere/ui';

export const oceanBrand = createBrand({
  id: 'ocean',
  name: 'Océano',
  logo: '/logo-ocean.svg',
  light: {
    primary: 'oklch(0.55 0.15 240)',
    'primary-foreground': 'oklch(0.99 0 0)',
    ring: 'oklch(0.55 0.15 240)',
  },
  dark: {
    primary: 'oklch(0.72 0.13 235)',
    'primary-foreground': 'oklch(0.15 0.02 250)',
  },
  base: { radius: '0.75rem', 'font-sans': '"Inter", system-ui, sans-serif' },
});

export const colorNames: readonly ColorTokenName[] = COLOR_TOKENS;
export const baseNames: readonly BaseTokenName[] = BASE_TOKENS;
export const oceanCss: string = brandToCss(oceanBrand);
export const brandAttribute: string = BRAND_ATTRIBUTE;
export const builtInIds: string[] = [defaultBrand, slateCorporateBrand].map((item) => item.id);
```

### 2.4 `brandToCss` y `BRAND_ATTRIBUTE`

Fuente: `src/theme/css.ts`.

- `BRAND_ATTRIBUTE = 'data-knx-brand'` (`css.ts:5`). Nombre del atributo del `<html>`.
- `brandToCss(brand: Brand): string` (`css.ts:41`): devuelve **sólo overrides**. Para `defaultBrand` devuelve cadena vacía. Estructura de salida:
  - `:root[data-knx-brand="<id>"] { … }` con `base` (variables `--knx-<name>`).
  - `:root[data-knx-brand="<id>"].light { … }` y `@media (prefers-color-scheme: light) { … :not(.dark) }` con `light` (variables `--knx-color-<name>`).
  - `:root[data-knx-brand="<id>"].dark { … }` y `@media (prefers-color-scheme: dark) { … :not(.light) }` con `dark`.
- Valida los valores (`assertSafe`, `css.ts:24-34`; regex `SAFE_VALUE` en `css.ts:7`): si un valor contiene `{`, `}`, `;`, `<` o `>`, lanza error. No valida el `id`.
- Es puro (sin DOM): sirve en build y en runtime. Funciona sin JS si se carga el CSS y se pone `data-knx-brand` a mano.

### 2.5 Tokens: `COLOR_TOKENS`, `BASE_TOKENS` y tipos

Fuente: `src/theme/tokens.ts`.

`COLOR_TOKENS` (`tokens.ts:2-34`), variable CSS `--knx-color-<name>`:

`background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `destructive`, `destructive-foreground`, `success`, `success-foreground`, `warning`, `warning-foreground`, `info`, `info-foreground`, `border`, `input`, `ring`, `sidebar`, `sidebar-foreground`, `sidebar-accent`, `sidebar-accent-foreground`, `sidebar-border`.

`BASE_TOKENS` (`tokens.ts:36-47`), variable CSS `--knx-<name>`:

`radius`, `font-sans`, `font-mono`, `shadow-sm`, `shadow-md`, `shadow-lg`, `layout-sidebar-width`, `layout-sidebar-collapsed-width`, `layout-header-height`, `layout-content-max-width`.

Tipos: `ColorTokenName` y `BaseTokenName` (uniones de los arrays), `ColorTokens = Partial<Record<ColorTokenName, string>>`, `BaseTokens = Partial<Record<BaseTokenName, string>>` (`tokens.ts:49-55`). Helpers internos `colorVar` y `baseVar` (`tokens.ts:58-64`, no exportados desde `index.ts`).

Ejemplo de uso de las listas y tipos:

`````tsx
import {
  BASE_TOKENS,
  BRAND_ATTRIBUTE,
  COLOR_TOKENS,
  brandToCss,
  createBrand,
  defaultBrand,
  slateCorporateBrand,
  type BaseTokenName,
  type ColorTokenName,
} from '@konnectere/ui';

export const oceanBrand = createBrand({
  id: 'ocean',
  name: 'Océano',
  logo: '/logo-ocean.svg',
  light: {
    primary: 'oklch(0.55 0.15 240)',
    'primary-foreground': 'oklch(0.99 0 0)',
    ring: 'oklch(0.55 0.15 240)',
  },
  dark: {
    primary: 'oklch(0.72 0.13 235)',
    'primary-foreground': 'oklch(0.15 0.02 250)',
  },
  base: { radius: '0.75rem', 'font-sans': '"Inter", system-ui, sans-serif' },
});

export const colorNames: readonly ColorTokenName[] = COLOR_TOKENS;
export const baseNames: readonly BaseTokenName[] = BASE_TOKENS;
export const oceanCss: string = brandToCss(oceanBrand);
export const brandAttribute: string = BRAND_ATTRIBUTE;
export const builtInIds: string[] = [defaultBrand, slateCorporateBrand].map((item) => item.id);
```` (el mismo archivo: las listas y tipos están en las primeras líneas de `brand.tsx`)

`index.ts` exporta `BASE_TOKENS`, `COLOR_TOKENS`, `BaseTokenName`, `BaseTokens`, `ColorTokenName`, `ColorTokens`. `BRAND_ATTRIBUTE` y `brandToCss` también.

---

## 3. Utilidades y hooks

Fuente: `src/lib/cn.ts`, `src/hooks/*.ts`. **Dónde:** MFE o shell (cualquiera).

### 3.1 `cn`

- **Cuándo:** combinar clases condicionales y resolver conflictos de Tailwind al extender estilos de un componente.
- **Firma:** `cn(...inputs: ClassValue[]): string` (`src/lib/cn.ts:5`). Usa `clsx` + `tailwind-merge` (dependencias del paquete).
- Sin props.

### 3.2 `useDebounce`

- **Cuándo:** retrasar un valor (búsqueda que dispara una petición).
- **Firma:** `useDebounce<T>(value: T, delay = 300): T` (`src/hooks/use-debounce.ts:4`).

| Parámetro | Tipo | Default | Descripción | Fuente |
| --- | --- | --- | --- | --- |
| `value` | `T` | — | Valor de entrada. | `use-debounce.ts:4` |
| `delay` | `number` | `300` | Milisegundos desde el último cambio. | `use-debounce.ts:4` |

### 3.3 `useDisclosure`

- **Cuándo:** estado booleano abierto/cerrado con acciones estables (diálogos, paneles).
- **Firma:** `useDisclosure(initial = false): Disclosure` (`src/hooks/use-disclosure.ts:12`).

`Disclosure` (`use-disclosure.ts:3-10`): `isOpen: boolean`, `open()`, `close()`, `toggle()`, `setOpen(value: boolean)`. Las acciones son estables (`useCallback`).

### 3.4 `useMediaQuery`

- **Cuándo:** reaccionar a una media query CSS desde JS.
- **Firma:** `useMediaQuery(query: string): boolean` (`src/hooks/use-media-query.ts:4`). Usa `useSyncExternalStore`. Devuelve `false` en entornos sin `matchMedia` (SSR incluido).

Ejemplo (los tres hooks y `cn`):

```tsx
import { useState } from 'react';
import { cn, useDebounce, useDisclosure, useMediaQuery } from '@konnectere/ui';

export function SearchBox({ compact }: { compact: boolean }) {
  const [query, setQuery] = useState('');
  const debounced = useDebounce(query, 400);
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const filters = useDisclosure(false);
  return (
    <div className={cn('flex flex-col gap-2', compact && 'gap-1', isDesktop && 'md:flex-row')}>
      <input value={query} onChange={(event) => setQuery(event.target.value)} />
      <p>Buscando: {debounced}</p>
      <button type="button" onClick={filters.toggle}>
        {filters.isOpen ? 'Ocultar filtros' : 'Filtros'}
      </button>
    </div>
  );
}
```

---

## 4. Iconos

Fuente: `src/icons/icon.tsx` y `src/icons/registry.ts`. **Dónde:** MFE o shell. El registro es global al módulo: se registran iconos una vez, en el arranque de la app (shell o MFE) y antes del primer render que los use.

### 4.1 `Icon`

- **Cuándo:** renderizar un icono por clave (por ejemplo `NavItem.icon` de un contrato de navegación), sin importar `lucide-react` en cada componente.
- **Firma:** `Icon({ name, size = 16, label, ...props })` (`src/icons/icon.tsx:18`).

| Nombre | Tipo | Default | Descripción | Fuente |
| --- | --- | --- | --- | --- |
| `name` | `IconName` | — (obligatoria) | Clave del registro (kebab-case). Clave desconocida: renderiza `CircleHelp` (no lanza). | `icon.tsx:7` |
| `size` | `number` | `16` | Ancho y alto en px. | `icon.tsx:9` |
| `label` | `string` | — | Etiqueta accesible. Sin `label` el icono es decorativo (`aria-hidden`). Con `label`: `role="img"` y `aria-label`. | `icon.tsx:11` |
| (resto) | `Omit<SVGProps<SVGSVGElement>, 'name'>` | — | Se reenvían al `<svg>`. | `icon.tsx:5` |

`IconProps` se exporta desde `index.ts`.

### 4.2 Registro: funciones y tipos

| Export | Firma | Descripción | Fuente |
| --- | --- | --- | --- |
| `IconComponent` (tipo) | `ComponentType<SVGProps<SVGSVGElement>>` | Forma de un icono registrable. | `registry.ts:76` |
| `registerIcons` | `(icons: Record<string, IconComponent>) => void` | Registra o reemplaza iconos. Las claves se normalizan a kebab-case minúsculas. | `registry.ts:159` |
| `getIcon` | `(name: string) => IconComponent \| undefined` | Resuelve por clave (normalizada). | `registry.ts:166` |
| `hasIcon` | `(name: string) => boolean` | Indica si la clave existe. | `registry.ts:171` |
| `listIcons` | `() => string[]` | Claves registradas, ordenadas. | `registry.ts:176` |
| `resetIcons` | `() => void` | Restaura el set por defecto (pensado para tests). | `registry.ts:181` |
| `DefaultIconName` (tipo) | `keyof` del set por defecto | Autocompletado de las claves incluidas. | `registry.ts:152` |
| `IconName` (tipo) | `DefaultIconName \| (string & {})` | Acepta cualquier string (claves registradas en runtime). | `registry.ts:154` |

Normalización (`normalizeIconKey`, `registry.ts:186`, no exportada): recorta espacios, inserta `-` entre minúscula/dígito y mayúscula (`camelCase` → `camel-case`), reemplaza espacios y `_` por `-` y pasa a minúsculas. Por eso `getIcon('Brand-Star')` resuelve `brand-star`.

Claves del set por defecto (`defaultIcons`, `registry.ts`, a partir de la línea 78): `activity`, `alert-triangle`, `arrow-left`, `arrow-right`, `bar-chart`, `bell`, `briefcase`, `building`, `calendar`, `check`, `check-circle`, `chevron-down`, `chevron-left`, `chevron-right`, `chevron-up`, `clipboard`, `clock`, `credit-card`, `dollar-sign`, `download`, `eye`, `eye-off`, `file`, `file-text`, `filter`, `folder`, `globe`, `help`, `home`, `inbox`, `info`, `key`, `layers`, `dashboard`, `link`, `list`, `lock`, `log-in`, `log-out`, `mail`, `map-pin`, `menu`, `monitor`, `moon`, `more`, `package`, `palette`, `pencil`, `phone`, `pie-chart`, `plus`, `refresh`, `search`, `settings`, `shield`, `shopping-cart`, `star`, `store`, `sun`, `table`, `tag`, `trash`, `trending-up`, `truck`, `upload`, `user`, `user-plus`, `users`, `x`, `x-circle`.

Ejemplo:

```tsx
import {
  Icon,
  getIcon,
  hasIcon,
  listIcons,
  registerIcons,
  resetIcons,
  type DefaultIconName,
  type IconComponent,
  type IconName,
} from '@konnectere/ui';

const Star: IconComponent = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M12 2l3 7h7l-5.5 4 2 7L12 16l-6.5 4 2-7L2 9h7z" />
  </svg>
);

registerIcons({ 'brand-star': Star });

export const defaultNames: string[] = listIcons();
export const hasUsers: boolean = hasIcon('users');
export const resolved: IconComponent | undefined = getIcon('Brand-Star');
export const usersKey: IconName = 'users';
export const typedKey: DefaultIconName = 'users';

export function IconDemo() {
  return (
    <>
      <Icon name="users" />
      <Icon name="brand-star" size={20} label="Destacado" />
      <Icon name="clave-inexistente" />
    </>
  );
}

export function resetRegistry(): void {
  resetIcons();
}
```

---

## 5. Componentes de acción y datos

Todos los componentes de `src/components/ui/` son presentacionales. **Dónde:** MFE o shell. Las props nativas del elemento base se reenvían salvo que la tabla diga lo contrario.

### 5.1 `Button` y `buttonVariants`

- **Cuándo:** acciones principales y secundarias. Para navegación con enlace, usar `asChild` sobre un `<a>` o un `Link` del router.
- **Fuente:** `src/components/ui/button.tsx` (`buttonVariants` línea 7; `ButtonProps` líneas 29-34; `Button` línea 36).

Extiende `ComponentProps<'button'>` y `VariantProps<typeof buttonVariants>`.

| Nombre | Tipo | Default | Descripción | Fuente |
| --- | --- | --- | --- | --- |
| `variant` | `'default' \| 'destructive' \| 'outline' \| 'secondary' \| 'ghost' \| 'link'` | `'default'` | Estilo visual. | `button.tsx:11-18` |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Alto y padding (`h-8`, `h-9`, `h-11`). | `button.tsx:19-23` |
| `asChild` | `boolean` | `false` | Renderiza el hijo (Radix `Slot`) en lugar de `<button>`. | `button.tsx:31` |
| `loading` | `boolean` | `false` | Muestra un `Spinner` `sm`, `disabled` y `aria-busy`. Con `asChild` se expresa con `aria-disabled`/`aria-busy` y el clic se cancela. | `button.tsx:33` |
| `type` | `'button' \| 'submit' \| 'reset'` | `'button'` | Tipo del `<button>` (sólo sin `asChild`). | `button.tsx:44` |

`buttonVariants` (`cva`) acepta `{ variant, size }` y devuelve la cadena de clases. Sirve para estilizar un enlace o un `<span>`.

```tsx
import { Button, Icon, IconButton, buttonVariants } from '@konnectere/ui';

export function Actions({
  saving,
  href,
  onDelete,
}: {
  saving: boolean;
  href: string;
  onDelete: () => void;
}) {
  return (
    <div className="flex gap-2">
      <Button type="submit" loading={saving}>
        Guardar
      </Button>
      <Button variant="outline" size="sm" asChild>
        <a href={href}>Ver detalle</a>
      </Button>
      <Button variant="destructive" onClick={onDelete}>
        Eliminar
      </Button>
      <IconButton aria-label="Eliminar fila" variant="ghost" size="sm" onClick={onDelete}>
        <Icon name="trash" />
      </IconButton>
      <span className={buttonVariants({ variant: 'link' })}>Enlace</span>
    </div>
  );
}
```

### 5.2 `IconButton`

- **Cuándo:** botón sólo de icono. `aria-label` es obligatorio por tipo.
- **Fuente:** `src/components/ui/icon-button.tsx` (`IconButtonProps` líneas 11-18; `IconButton` línea 20).

| Nombre | Tipo | Default | Descripción | Fuente |
| --- | --- | --- | --- | --- |
| `aria-label` | `string` | — (obligatoria) | Nombre accesible. Reemplaza el `aria-label` nativo (`Omit`). | `icon-button.tsx:17` |
| `variant` | `'default' \| 'destructive' \| 'outline' \| 'secondary' \| 'ghost' \| 'link'` | `'ghost'` | Igual que `Button`. | `icon-button.tsx:22` |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | `size-8`, `size-9`, `size-11`. | `icon-button.tsx:6-9` |
| `type` | `'button' \| 'submit' \| 'reset'` | `'button'` | Tipo del botón. | `icon-button.tsx:24` |

Extiende `ComponentProps<'button'>` (sin `aria-label`, que se redefine).

```tsx
import { Button, Icon, IconButton, buttonVariants } from '@konnectere/ui';

export function Actions({
  saving,
  href,
  onDelete,
}: {
  saving: boolean;
  href: string;
  onDelete: () => void;
}) {
  return (
    <div className="flex gap-2">
      <Button type="submit" loading={saving}>
        Guardar
      </Button>
      <Button variant="outline" size="sm" asChild>
        <a href={href}>Ver detalle</a>
      </Button>
      <Button variant="destructive" onClick={onDelete}>
        Eliminar
      </Button>
      <IconButton aria-label="Eliminar fila" variant="ghost" size="sm" onClick={onDelete}>
        <Icon name="trash" />
      </IconButton>
      <span className={buttonVariants({ variant: 'link' })}>Enlace</span>
    </div>
  );
}
```

El ejemplo anterior incluye `IconButton`. Para un ejemplo sólo de `IconButton` con tooltip, ver [§8 Tooltip](#86-tooltip-tooltipprovider-tooltiptrigger-tooltipcontent).

### 5.3 `Badge` y `badgeVariants`

- **Cuándo:** estado o etiqueta corta (por ejemplo, rol o estado de un registro).
- **Fuente:** `src/components/ui/badge.tsx` (`badgeVariants` línea 5; `BadgeProps` línea 23; `Badge` línea 25).

| Nombre | Tipo | Default | Descripción | Fuente |
| --- | --- | --- | --- | --- |
| `variant` | `'default' \| 'secondary' \| 'outline' \| 'destructive' \| 'success' \| 'warning' \| 'info'` | `'default'` | Color semántico. | `badge.tsx:9-17` |

Extiende `ComponentProps<'span'>`. `badgeVariants` es exportado.

```tsx
import { Badge, badgeVariants } from '@konnectere/ui';

export function Status({ state }: { state: 'ok' | 'warn' | 'fail' }) {
  const variant = state === 'ok' ? 'success' : state === 'warn' ? 'warning' : 'destructive';
  return <Badge variant={variant}>{state}</Badge>;
}

export const outlineClass: string = badgeVariants({ variant: 'outline' });
```

### 5.4 `Alert`, `AlertTitle`, `AlertDescription`

- **Cuándo:** mensaje estático dentro de la página (no un toast). Tiene `role="alert"` siempre.
- **Fuente:** `src/components/ui/alert.tsx` (`AlertProps` línea 21; `Alert` línea 23; `AlertTitle` línea 34; `AlertDescription` línea 44).

| Componente | Props propias | Default | Fuente |
| --- | --- | --- | --- |
| `Alert` | `variant?: 'default' \| 'info' \| 'success' \| 'warning' \| 'destructive'` | `'default'` | `alert.tsx:9-15, 21` |
| `AlertTitle` | (extiende `ComponentProps<'div'>`) | — | `alert.tsx:34` |
| `AlertDescription` | (extiende `ComponentProps<'div'>`) | — | `alert.tsx:44` |

```tsx
import { Alert, AlertDescription, AlertTitle } from '@konnectere/ui';

export function Notice() {
  return (
    <Alert variant="warning">
      <AlertTitle>Mantenimiento programado</AlertTitle>
      <AlertDescription>El servicio puede estar lento el sábado.</AlertDescription>
    </Alert>
  );
}
```

### 5.5 `Card` y subcomponentes

- **Cuándo:** agrupar contenido en una tarjeta.
- **Fuente:** `src/components/ui/card.tsx`.

| Componente | Props propias | Default | Descripción | Fuente |
| --- | --- | --- | --- | --- |
| `Card` | (extiende `ComponentProps<'div'>`) | — | Contenedor `data-slot="card"`. | `card.tsx:4` |
| `CardHeader` | (extiende `ComponentProps<'div'>`) | — | Cabecera. | `card.tsx:17` |
| `CardTitle` | `as?: 'h1' \| 'h2' \| 'h3' \| 'h4' \| 'h5' \| 'h6'` | `'h3'` | Nivel del encabezado. Extiende `ComponentProps<'h3'>`. | `card.tsx:27-32` |
| `CardDescription` | (extiende `ComponentProps<'p'>`) | — | Texto secundario. | `card.tsx:42` |
| `CardContent` | (extiende `ComponentProps<'div'>`) | — | Cuerpo. | `card.tsx:52` |
| `CardFooter` | (extiende `ComponentProps<'div'>`) | — | Pie. | `card.tsx:56` |

```tsx
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@konnectere/ui';

export function ProjectCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">Proyecto Norte</CardTitle>
        <CardDescription>Última actualización hace 2 días.</CardDescription>
      </CardHeader>
      <CardContent>
        <p>12 tareas abiertas.</p>
      </CardContent>
      <CardFooter className="justify-end gap-2">
        <Button variant="outline" size="sm">
          Cerrar
        </Button>
      </CardFooter>
    </Card>
  );
}
```

### 5.6 `Avatar`, `AvatarImage`, `AvatarFallback`, `getInitials`

- **Cuándo:** foto o iniciales de un usuario.
- **Fuente:** `src/components/ui/avatar.tsx` (`Avatar` línea 5; `AvatarImage` línea 15; `AvatarFallback` línea 25; `getInitials` línea 42).

| Export | Props / firma | Descripción | Fuente |
| --- | --- | --- | --- |
| `Avatar` | Props de `Radix Avatar.Root` | Contenedor `size-9` redondeado por defecto. | `avatar.tsx:5` |
| `AvatarImage` | Props de `Radix Avatar.Image` (`src`, `alt`, `onLoadingStatusChange`…) | Imagen; si falla o no carga, Radix muestra el fallback. | `avatar.tsx:15` |
| `AvatarFallback` | Props de `Radix Avatar.Fallback` (`delayMs`) | Iniciales o contenido alternativo. | `avatar.tsx:25` |
| `getInitials` | `(name: string) => string` | Hasta 2 iniciales en mayúscula de las primeras palabras (`'Ana María Pérez'` → `'AM'`). | `avatar.tsx:42-48` |

```tsx
import { Avatar, AvatarFallback, AvatarImage, getInitials } from '@konnectere/ui';

export function UserAvatar({ name, avatarUrl }: { name: string; avatarUrl?: string }) {
  return (
    <Avatar className="size-10">
      {avatarUrl ? <AvatarImage src={avatarUrl} alt={name} /> : null}
      <AvatarFallback>{getInitials(name)}</AvatarFallback>
    </Avatar>
  );
}

export const initials: string = getInitials('Ana María Pérez');
```

### 5.7 `Separator`

- **Cuándo:** divisor horizontal o vertical.
- **Fuente:** `src/components/ui/separator.tsx:5-10`.

| Nombre | Tipo | Default | Descripción | Fuente |
| --- | --- | --- | --- | --- |
| `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | Orientación. | `separator.tsx:7` |
| `decorative` | `boolean` | `true` | Si es decorativo, Radix lo oculta a lectores de pantalla. | `separator.tsx:8` |

Props de `Radix Separator.Root` restantes.

### 5.8 `Skeleton`

- **Cuándo:** placeholder de carga de un bloque.
- **Fuente:** `src/components/ui/skeleton.tsx:4`. Extiende `ComponentProps<'div'>`. Siempre `aria-hidden` y `animate-pulse`.

### 5.9 `Spinner`

- **Cuándo:** indicador de carga inline.
- **Fuente:** `src/components/ui/spinner.tsx` (`SpinnerProps` líneas 15-19; `Spinner` línea 21).

| Nombre | Tipo | Default | Descripción | Fuente |
| --- | --- | --- | --- | --- |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | `size-3.5`, `size-5`, `size-8`. | `spinner.tsx:9` |
| `label` | `string` | `'Cargando'` | Texto accesible (`aria-label`, `role="status"`). | `spinner.tsx:18` |

Extiende `Omit<ComponentProps<'span'>, 'children'>`.

```tsx
import { Separator, Skeleton, Spinner } from '@konnectere/ui';

export function Loading() {
  return (
    <div className="grid gap-2">
      <Skeleton className="h-4 w-1/2" />
      <Separator />
      <div className="flex gap-4">
        <Separator orientation="vertical" className="h-8" />
        <Spinner size="lg" label="Guardando cambios" />
      </div>
    </div>
  );
}
```

### 5.10 `EmptyState` y `ErrorState`

- **Cuándo:** estado vacío (sin datos) y estado de error con reintento.
- **Fuente:** `src/components/ui/empty-state.tsx` y `error-state.tsx`.

`EmptyState` (`empty-state.tsx:4-12`):

| Nombre | Tipo | Default | Descripción | Fuente |
| --- | --- | --- | --- | --- |
| `title` | `ReactNode` | — (obligatoria) | Título (`<h3>`). | `empty-state.tsx:6` |
| `description` | `ReactNode` | — | Texto de apoyo. | `empty-state.tsx:7` |
| `icon` | `ReactNode` | — | Icono dentro de un círculo. | `empty-state.tsx:5` |
| `action` | `ReactNode` | — | Acción principal (por ejemplo un `Button`). | `empty-state.tsx:9` |

Extiende `Omit<ComponentProps<'div'>, 'title'>`.

`ErrorState` (`error-state.tsx:6-21`), `role="alert"`:

| Nombre | Tipo | Default | Descripción | Fuente |
| --- | --- | --- | --- | --- |
| `title` | `ReactNode` | `'Algo salió mal'` | Título. | `error-state.tsx:15` |
| `description` | `ReactNode` | `'No pudimos completar la operación. Intentá de nuevo.'` | Texto. | `error-state.tsx:16` |
| `onRetry` | `() => void` | — | Si se pasa, muestra el botón de reintento (`variant="outline"`). | `error-state.tsx:9` |
| `retryLabel` | `string` | `'Reintentar'` | Texto del botón de reintento. | `error-state.tsx:18` |

Extiende `Omit<ComponentProps<'div'>, 'title'>`.

```tsx
import { Button, EmptyState, ErrorState, Icon } from '@konnectere/ui';

export function Empty({ onCreate }: { onCreate: () => void }) {
  return (
    <EmptyState
      icon={<Icon name="inbox" size={24} />}
      title="Sin contactos"
      description="Creá el primero para empezar."
      action={<Button onClick={onCreate}>Nuevo contacto</Button>}
    />
  );
}

export function Failure({ onRetry }: { onRetry: () => void }) {
  return (
    <ErrorState
      title="No pudimos cargar"
      description="Revisá tu conexión."
      onRetry={onRetry}
      retryLabel="Reintentar"
    />
  );
}
```

---

## 6. Campos de formulario

**Dónde:** MFE (formularios de negocio). Los campos son controlados por el padre (`value`/`onChange` o `react-hook-form`, ver §9).

### 6.1 `Input`

- **Cuándo:** texto de una línea. Con `type` nativo.
- **Fuente:** `src/components/ui/input.tsx` (`InputProps` líneas 4-7; `Input` línea 9).

| Nombre | Tipo | Default | Descripción | Fuente |
| --- | --- | --- | --- | --- |
| `invalid` | `boolean` | — | Marca el campo inválido: `aria-invalid="true"` y borde destructivo. | `input.tsx:6` |
| `type` | `string` | `'text'` | Tipo nativo del `<input>`. | `input.tsx:9` |

Extiende `ComponentProps<'input'>`.

### 6.2 `Textarea`

- **Fuente:** `src/components/ui/textarea.tsx` (`TextareaProps` líneas 4-6; `Textarea` línea 8). Mismo comportamiento de `invalid` que `Input`. Extiende `ComponentProps<'textarea'>`.

| Nombre | Tipo | Default | Descripción | Fuente |
| --- | --- | --- | --- | --- |
| `invalid` | `boolean` | — | Igual que `Input`. | `textarea.tsx:5` |

### 6.3 `Label`

- **Fuente:** `src/components/ui/label.tsx:5`. Props de `Radix Label.Root` (incluye `htmlFor`). Estilo `peer-disabled` y `group-data-[disabled]`.

### 6.4 `Checkbox`

- **Fuente:** `src/components/ui/checkbox.tsx:6-25`. Props de `Radix Checkbox.Root` (`checked: boolean \| 'indeterminate'`, `onCheckedChange`, `defaultChecked`, `disabled`, `required`, `name`, `value`). Muestra `Minus` si `checked === 'indeterminate'`, `Check` en otro caso. Sin props propias.

### 6.5 `Switch`

- **Fuente:** `src/components/ui/switch.tsx:5-18`. Props de `Radix Switch.Root` (`checked`, `defaultChecked`, `onCheckedChange`, `disabled`, `name`, `required`). Sin props propias.

### 6.6 `RadioGroup` y `RadioGroupItem`

- **Fuente:** `src/components/ui/radio-group.tsx` (`RadioGroup` línea 6; `RadioGroupItem` línea 19). Props de `Radix RadioGroup.Root` (`value`, `defaultValue`, `onValueChange`, `disabled`, `name`, `required`, `orientation`) y de `RadioGroupPrimitive.Item` (`value` obligatorio, `disabled`). `RadioGroup` es `grid gap-2` por defecto.

### 6.7 `Select` y subcomponentes

- **Cuándo:** elegir una opción de una lista corta (sin búsqueda). Con muchas opciones usar `Combobox`.
- **Fuente:** `src/components/ui/select.tsx`.

| Export | Props propias | Default | Descripción | Fuente |
| --- | --- | --- | --- | --- |
| `Select` | (alias de `Radix Select.Root`: `value`, `defaultValue`, `onValueChange`, `disabled`, `name`, `required`) | — | Raíz. | `select.tsx:6` |
| `SelectGroup` | (alias de `Radix Select.Group`) | — | Agrupa opciones. | `select.tsx:7` |
| `SelectValue` | (alias de `Radix Select.Value`: `placeholder`) | — | Texto mostrado. | `select.tsx:8` |
| `SelectTrigger` | (extiende `Radix Select.Trigger`) | — | Disparador; muestra `ChevronDown`. | `select.tsx:10-30` |
| `SelectContent` | `position?: 'popper' \| 'item-aligned'` | `'popper'` | Contenedor en portal. Con `popper` el ancho sigue al trigger. | `select.tsx:32-37` |
| `SelectLabel` | (extiende `Radix Select.Label`) | — | Encabezado de grupo. | `select.tsx:70` |
| `SelectItem` | (extiende `Radix Select.Item`: `value` obligatorio, no vacío; `disabled`) | — | Opción con indicador `Check`. | `select.tsx:79` |
| `SelectSeparator` | (extiende `Radix Select.Separator`) | — | Separador. | `select.tsx:103` |

```tsx
import { Input, Label, Textarea } from '@konnectere/ui';

export function ContactFields() {
  return (
    <div className="grid gap-3">
      <Label htmlFor="name">Nombre</Label>
      <Input id="name" name="name" placeholder="Ana" required />
      <Label htmlFor="email">Correo</Label>
      <Input id="email" type="email" invalid aria-describedby="email-error" />
      <Label htmlFor="notes">Notas</Label>
      <Textarea id="notes" rows={4} invalid={false} />
    </div>
  );
}
```

```tsx
import {
  Checkbox,
  Label,
  RadioGroup,
  RadioGroupItem,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
  Switch,
} from '@konnectere/ui';
import { useState } from 'react';

export function Preferences() {
  const [accepted, setAccepted] = useState(false);
  const [plan, setPlan] = useState('basic');
  const [country, setCountry] = useState<string | undefined>(undefined);
  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-2">
        <Checkbox
          id="terms"
          checked={accepted}
          onCheckedChange={(value) => setAccepted(value === true)}
        />
        <Label htmlFor="terms">Acepto los términos</Label>
      </div>
      <div className="flex items-center gap-2">
        <Switch id="notify" defaultChecked />
        <Label htmlFor="notify">Notificaciones</Label>
      </div>
      <RadioGroup value={plan} onValueChange={setPlan}>
        <div className="flex items-center gap-2">
          <RadioGroupItem id="plan-basic" value="basic" />
          <Label htmlFor="plan-basic">Básico</Label>
        </div>
        <div className="flex items-center gap-2">
          <RadioGroupItem id="plan-pro" value="pro" />
          <Label htmlFor="plan-pro">Pro</Label>
        </div>
      </RadioGroup>
      <Select value={country} onValueChange={setCountry}>
        <SelectTrigger aria-label="País">
          <SelectValue placeholder="Elegí un país" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>Región</SelectLabel>
            <SelectItem value="py">Paraguay</SelectItem>
            <SelectItem value="ar">Argentina</SelectItem>
          </SelectGroup>
          <SelectSeparator />
          <SelectItem value="other" disabled>
            Otro (próximamente)
          </SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
```

### 6.8 `Combobox`

- **Cuándo:** lista con búsqueda (Popover + `cmdk`).
- **Fuente:** `src/components/ui/combobox.tsx` (`ComboboxOption` línea 8; `ComboboxProps` líneas 14-27; `Combobox` línea 30).

`ComboboxOption` (tipo): `value: string`, `label: string`, `disabled?: boolean`.

| Nombre | Tipo | Default | Descripción | Fuente |
| --- | --- | --- | --- | --- |
| `options` | `readonly ComboboxOption[]` | — (obligatoria) | Opciones. El filtro de `cmdk` busca por `label` y por `value` (`keywords`). | `combobox.tsx:15` |
| `value` | `string` | — | Valor seleccionado (controlado). | `combobox.tsx:16` |
| `onValueChange` | `(value: string \| undefined) => void` | — | Recibe `undefined` al limpiar. | `combobox.tsx:17` |
| `placeholder` | `string` | `'Seleccionar…'` | Texto cuando no hay selección. | `combobox.tsx:34` |
| `searchPlaceholder` | `string` | `'Buscar…'` | Placeholder del buscador. | `combobox.tsx:35` |
| `emptyText` | `string` | `'Sin resultados'` | Texto sin coincidencias. | `combobox.tsx:36` |
| `disabled` | `boolean` | — | Deshabilita el disparador. | `combobox.tsx:21` |
| `clearable` | `boolean` | `true` | Volver a elegir la opción activa la limpia (`onValueChange(undefined)`). | `combobox.tsx:23, 38` |
| `className` | `string` | — | Clases del disparador. | `combobox.tsx:24` |
| `id` | `string` | — | `id` del disparador (para `<Label htmlFor>`). | `combobox.tsx:25` |
| `aria-invalid` | `boolean` | — | Borde destructivo y atributo en el disparador. | `combobox.tsx:26` |

```tsx
import { Combobox, type ComboboxOption } from '@konnectere/ui';
import { useState } from 'react';

const options: ComboboxOption[] = [
  { value: 'asu', label: 'Asunción' },
  { value: 'ccs', label: 'Ciudad del Este' },
  { value: 'old', label: 'Histórica', disabled: true },
];

export function CityPicker() {
  const [city, setCity] = useState<string | undefined>(undefined);
  return (
    <Combobox
      options={options}
      value={city}
      onValueChange={setCity}
      placeholder="Elegí una ciudad"
      searchPlaceholder="Buscar ciudad…"
      emptyText="Sin coincidencias"
      clearable
      aria-invalid={!city}
    />
  );
}
```

### 6.9 `DatePicker` y `Calendar`

- **Cuándo:** elegir una fecha. `Calendar` sólo, para un calendario embebido.
- **Fuente:** `src/components/ui/date-picker.tsx` (`DatePickerProps` líneas 8-20; `DatePicker` línea 25) y `src/components/ui/calendar.tsx` (`CalendarProps` línea 8; `Calendar` línea 11).

`DatePickerProps`:

| Nombre | Tipo | Default | Descripción | Fuente |
| --- | --- | --- | --- | --- |
| `value` | `Date` | — | Fecha seleccionada. | `date-picker.tsx:9` |
| `onChange` | `(date: Date \| undefined) => void` | — | Se llama al elegir un día y cierra el popover. | `date-picker.tsx:10` |
| `placeholder` | `string` | texto `ui` `datePicker.placeholder` (`'Seleccionar fecha'` en `es`) | Texto sin valor. | `date-picker.tsx` |
| `disabled` | `boolean` | — | Deshabilita el disparador. | `date-picker.tsx:12` |
| `formatDate` | `(date: Date) => string` | `formatDate` de `useI18n` con `{ day: '2-digit', month: 'short', year: 'numeric' }` (idioma activo) | Formato del texto mostrado. | `date-picker.tsx:14, 22-23` |
| `calendarProps` | `Omit<CalendarProps, 'mode' \| 'selected' \| 'onSelect'>` | — | Props extra del calendario (por ejemplo `disabled`; ver tipos de `react-day-picker`). | `date-picker.tsx:16` |
| `className` | `string` | — | Clases del disparador. | `date-picker.tsx:17` |
| `id` | `string` | — | `id` del disparador. | `date-picker.tsx:18` |
| `aria-invalid` | `boolean` | — | Borde destructivo. | `date-picker.tsx:19` |

`Calendar` (`CalendarProps = ComponentProps<typeof DayPicker>`, de `react-day-picker`): `locale` según el idioma activo de `I18nProvider` (`enUS` para `en*`, `es` en el resto; `calendar.tsx`), `showOutsideDays` por defecto `true` (`calendar.tsx:14`), `classNames` y `components.Chevron` propios que se pueden sobrescribir con `classNames`. Acepta las props de `DayPicker` (`mode`, `selected`, `onSelect`, `disabled`, `defaultMonth`…).

```tsx
import { Calendar, DatePicker, type CalendarProps } from '@konnectere/ui';
import { useState } from 'react';

export function DateFields() {
  const [start, setStart] = useState<Date | undefined>(undefined);
  const [day, setDay] = useState<Date | undefined>(new Date(2026, 0, 15));
  const calendarProps: Omit<CalendarProps, 'mode' | 'selected' | 'onSelect'> = {
    disabled: { before: new Date(2026, 0, 1) },
  };
  return (
    <div className="grid gap-4">
      <DatePicker
        value={start}
        onChange={setStart}
        placeholder="Fecha de inicio"
        calendarProps={calendarProps}
        aria-invalid={!start}
      />
      <DatePicker
        value={day}
        onChange={setDay}
        formatDate={(date) =>
          `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
        }
      />
      <Calendar mode="single" selected={day} onSelect={setDay} />
    </div>
  );
}
```

---

## 7. Navegación

**Dónde:** MFE o shell. `Tabs` y `Accordion` se usan dentro de páginas (MFE). `Breadcrumb` y `Pagination` también dentro de páginas o tablas.

### 7.1 `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent`

- **Fuente:** `src/components/ui/tabs.tsx` (`Tabs` línea 5; `TabsList` línea 15; `TabsTrigger` línea 28; `TabsContent` línea 41). Props de `Radix Tabs.*`: `Tabs` (`value`, `defaultValue`, `onValueChange`, `orientation`, `activationMode`); `TabsTrigger` (`value` obligatorio, `disabled`); `TabsContent` (`value` obligatorio, `forceMount`). Sin props propias.

### 7.2 `Accordion`, `AccordionItem`, `AccordionTrigger`, `AccordionContent`

- **Fuente:** `src/components/ui/accordion.tsx` (`Accordion` línea 6; `AccordionItem` línea 8; `AccordionTrigger` línea 21; `AccordionContent` línea 46).
- `Accordion` es alias de `Radix Accordion.Root`: `type: 'single' \| 'multiple'` (obligatorio), `collapsible` (sólo `single`), `value`, `defaultValue`, `onValueChange`.
- `AccordionContent` envuelve los hijos en un `<div className="pb-4">` (la clase `className` se aplica a ese div, no al contenedor Radix).

```tsx
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@konnectere/ui';

export function Sections() {
  return (
    <div className="grid gap-8">
      <Tabs defaultValue="general">
        <TabsList>
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="seguridad">Seguridad</TabsTrigger>
        </TabsList>
        <TabsContent value="general">Datos generales</TabsContent>
        <TabsContent value="seguridad">Contraseñas y sesiones</TabsContent>
      </Tabs>
      <Accordion type="single" collapsible defaultValue="faq-1">
        <AccordionItem value="faq-1">
          <AccordionTrigger>¿Qué es?</AccordionTrigger>
          <AccordionContent>Un design system.</AccordionContent>
        </AccordionItem>
        <AccordionItem value="faq-2">
          <AccordionTrigger>¿Cómo se instala?</AccordionTrigger>
          <AccordionContent>Ver la guía de implementación.</AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
```

### 7.3 `Breadcrumb` y subcomponentes

- **Fuente:** `src/components/ui/breadcrumb.tsx`.

| Export | Props propias | Default | Descripción | Fuente |
| --- | --- | --- | --- | --- |
| `Breadcrumb` | (extiende `ComponentProps<'nav'>`) | `aria-label="Migas de pan"` | Nav. | `breadcrumb.tsx:6-8` |
| `BreadcrumbList` | (extiende `ComponentProps<'ol'>`) | — | Lista. | `breadcrumb.tsx:10` |
| `BreadcrumbItem` | (extiende `ComponentProps<'li'>`) | — | Ítem. | `breadcrumb.tsx:23` |
| `BreadcrumbLink` | `asChild?: boolean` | `false` | Enlace; con `asChild` usa `Slot`. | `breadcrumb.tsx:33-46` |
| `BreadcrumbPage` | (extiende `ComponentProps<'span'>`) | — | Página actual (`aria-current="page"`). | `breadcrumb.tsx:48-59` |
| `BreadcrumbSeparator` | (extiende `ComponentProps<'li'>`) | `ChevronRight` si no hay hijos | Separador. | `breadcrumb.tsx:61-67` |
| `BreadcrumbEllipsis` | (extiende `ComponentProps<'span'>`) | — | Elipsis con texto oculto `Más`. | `breadcrumb.tsx:69-81` |

```tsx
import {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@konnectere/ui';

export function Trail() {
  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink href="/">Inicio</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbEllipsis />
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>Contactos</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}
```

### 7.4 `Pagination` y `getPageItems`

- **Cuándo:** paginación de una lista (cliente o servidor). Para tablas, `DataTable` ya incluye su paginación.
- **Fuente:** `src/components/ui/pagination.tsx` (`PaginationProps` línea 6; `getPageItems` línea 16; `Pagination` línea 33).

| Nombre | Tipo | Default | Descripción | Fuente |
| --- | --- | --- | --- | --- |
| `page` | `number` | — (obligatoria) | Página actual, base 1. | `pagination.tsx:8` |
| `pageCount` | `number` | — (obligatoria) | Total de páginas. | `pagination.tsx:9` |
| `onPageChange` | `(page: number) => void` | — (obligatoria) | Recibe la página nueva (anterior, número o siguiente). | `pagination.tsx:10` |
| `siblingCount` | `number` | `1` | Páginas visibles a cada lado de la actual. | `pagination.tsx:11-12, 37` |

Extiende `Omit<ComponentProps<'nav'>, 'onChange'>`. Textos fijos en español (`aria-label` "Paginación", "Página anterior", "Página siguiente", "Página N"), no configurables.

`getPageItems(page, pageCount, siblingCount = 1): (number | 'ellipsis')[]` (`pagination.tsx:16-31`): función pura que devuelve los ítems a mostrar.

```tsx
import { Pagination, getPageItems } from '@konnectere/ui';
import { useState } from 'react';

export function Paged() {
  const [page, setPage] = useState(1);
  const pageCount = 20;
  return (
    <>
      <Pagination page={page} pageCount={pageCount} onPageChange={setPage} siblingCount={1} />
      <p>{getPageItems(page, pageCount).join(' ')}</p>
    </>
  );
}
```

---

## 8. Overlays y feedback

**Dónde:** MFE (diálogos, menús y confirmaciones de una página) y shell (`Toaster` montado una vez en la raíz; `Sheet`/`Drawer` para menús laterales del shell). Todos usan portales de Radix, así que el contenido sale del árbol DOM del componente padre.

### 8.1 `Dialog` y subcomponentes

- **Cuándo:** formulario o contenido modal que bloquea la página.
- **Fuente:** `src/components/ui/dialog.tsx`.

| Export | Props propias | Default | Descripción | Fuente |
| --- | --- | --- | --- | --- |
| `Dialog` | alias de `Radix Dialog.Root` (`open`, `defaultOpen`, `onOpenChange`, `modal`) | — | Raíz. | `dialog.tsx:6` |
| `DialogTrigger` | alias de `Radix Dialog.Trigger` (`asChild`) | — | Disparador. | `dialog.tsx:7` |
| `DialogClose` | alias de `Radix Dialog.Close` (`asChild`) | — | Cierra el diálogo. | `dialog.tsx:8` |
| `DialogPortal` | alias de `Radix Dialog.Portal` | — | Exportado para composición manual. `DialogContent` ya lo incluye. | `dialog.tsx:9` |
| `DialogOverlay` | (extiende `Radix Dialog.Overlay`) | `fixed inset-0 z-50 bg-foreground/50` | Fondo. `DialogContent` ya lo renderiza. | `dialog.tsx:11-22` |
| `DialogContent` | `hideClose?: boolean` (+ props de `Radix Dialog.Content`, p. ej. `onEscapeKeyDown`, `onPointerDownOutside`) | `hideClose = false` | Contenido en portal con overlay. Incluye botón de cierre `X` con texto `Cerrar` (no configurable). `max-w-lg`. | `dialog.tsx:24-56` |
| `DialogHeader` | (extiende `ComponentProps<'div'>`) | — | Cabecera. | `dialog.tsx:58` |
| `DialogFooter` | (extiende `ComponentProps<'div'>`) | — | Pie: columna invertida en móvil, fila a la derecha desde `sm`. | `dialog.tsx:62` |
| `DialogTitle` | (extiende `Radix Dialog.Title`) | — | Título (`text-lg`). | `dialog.tsx:71` |
| `DialogDescription` | (extiende `Radix Dialog.Description`) | — | Descripción (`text-sm`). | `dialog.tsx:80` |

```tsx
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@konnectere/ui';
import { useState } from 'react';

export function EditDialog() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">Editar</Button>
      </DialogTrigger>
      <DialogContent hideClose={false}>
        <DialogHeader>
          <DialogTitle>Editar contacto</DialogTitle>
          <DialogDescription>Los cambios se guardan al confirmar.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancelar</Button>
          </DialogClose>
          <Button onClick={() => setOpen(false)}>Guardar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
```

### 8.2 `AlertDialog` y subcomponentes

- **Cuándo:** confirmación que requiere una decisión explícita (no se cierra con clic fuera).
- **Fuente:** `src/components/ui/alert-dialog.tsx`.

| Export | Props propias | Default | Descripción | Fuente |
| --- | --- | --- | --- | --- |
| `AlertDialog` | alias de `Radix AlertDialog.Root` (`open`, `onOpenChange`, `defaultOpen`) | — | Raíz. | `alert-dialog.tsx:6` |
| `AlertDialogTrigger` | alias de `Radix AlertDialog.Trigger` | — | Disparador. | `alert-dialog.tsx:7` |
| `AlertDialogContent` | (extiende `Radix AlertDialog.Content`) | `max-w-md` | Contenido en portal con overlay. Sin botón de cierre. | `alert-dialog.tsx:9-26` |
| `AlertDialogHeader` / `AlertDialogFooter` | (extienden `ComponentProps<'div'>`) | — | Cabecera y pie. | `alert-dialog.tsx:28, 32` |
| `AlertDialogTitle` / `AlertDialogDescription` | (extienden props de Radix) | — | Título y descripción. | `alert-dialog.tsx:41, 50` |
| `AlertDialogAction` | (extiende `Radix AlertDialog.Action`) | `buttonVariants()` (default) | Confirmar. Cierra al hacer clic. | `alert-dialog.tsx:62` |
| `AlertDialogCancel` | (extiende `Radix AlertDialog.Cancel`) | `buttonVariants({ variant: 'outline' })` | Cancelar. | `alert-dialog.tsx:69` |

```tsx
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Button,
  ConfirmDialog,
} from '@konnectere/ui';
import { useState } from 'react';

export function DeleteWithPrimitives({ onDelete }: { onDelete: () => void }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="destructive">Eliminar</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Eliminar el registro?</AlertDialogTitle>
          <AlertDialogDescription>Esta acción no se puede deshacer.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={onDelete}>Eliminar</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function DeleteWithConfirm({ remove }: { remove: (id: string) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  return (
    <ConfirmDialog
      trigger={<Button variant="destructive">Eliminar</Button>}
      open={open}
      onOpenChange={setOpen}
      title="¿Eliminar el registro?"
      description="Esta acción no se puede deshacer."
      confirmLabel="Eliminar"
      cancelLabel="Volver"
      tone="destructive"
      onConfirm={() => remove('123')}
    />
  );
}
```

### 8.3 `ConfirmDialog`

- **Cuándo:** confirmación lista para usar sobre `AlertDialog` (título, descripción, dos botones y estado de carga mientras `onConfirm` resuelve).
- **Fuente:** `src/components/ui/alert-dialog.tsx:81-148` (`ConfirmDialogProps` líneas 81-94).

| Nombre | Tipo | Default | Descripción | Fuente |
| --- | --- | --- | --- | --- |
| `trigger` | `ReactNode` | — | Elemento que abre el diálogo (se envuelve con `asChild`). Sin `trigger` se controla sólo con `open`. | `alert-dialog.tsx:83` |
| `open` | `boolean` | — | Si se pasa, el componente es **controlado**. | `alert-dialog.tsx:84` |
| `onOpenChange` | `(open: boolean) => void` | — | Se llama en cada cambio de apertura (también al confirmar). | `alert-dialog.tsx:85` |
| `title` | `ReactNode` | — (obligatoria) | Título. | `alert-dialog.tsx:86` |
| `description` | `ReactNode` | — | Descripción (si se omite, no se renderiza). | `alert-dialog.tsx:87` |
| `confirmLabel` | `string` | `'Confirmar'` | Texto del botón de confirmación. | `alert-dialog.tsx:88, 103` |
| `cancelLabel` | `string` | `'Cancelar'` | Texto del botón de cancelación. | `alert-dialog.tsx:89, 104` |
| `tone` | `'default' \| 'destructive'` | `'default'` | `destructive` pinta la confirmación con el token de peligro. | `alert-dialog.tsx:91, 105` |
| `onConfirm` | `() => void \| Promise<void>` | — (obligatoria) | Mientras se espera, ambos botones están deshabilitados; al resolver, el diálogo se cierra; si rechaza, queda abierto. | `alert-dialog.tsx` |
| `onError` | `(error: unknown) => void` | — | Recibe el error de `onConfirm` si lanza o rechaza. | `alert-dialog.tsx` |

Comportamiento: si `onConfirm` rechaza, el diálogo queda abierto, se desbloquea y el error va a `onError` (ver Limitaciones).

```tsx
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Button,
  ConfirmDialog,
} from '@konnectere/ui';
import { useState } from 'react';

export function DeleteWithPrimitives({ onDelete }: { onDelete: () => void }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="destructive">Eliminar</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Eliminar el registro?</AlertDialogTitle>
          <AlertDialogDescription>Esta acción no se puede deshacer.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={onDelete}>Eliminar</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function DeleteWithConfirm({ remove }: { remove: (id: string) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  return (
    <ConfirmDialog
      trigger={<Button variant="destructive">Eliminar</Button>}
      open={open}
      onOpenChange={setOpen}
      title="¿Eliminar el registro?"
      description="Esta acción no se puede deshacer."
      confirmLabel="Eliminar"
      cancelLabel="Volver"
      tone="destructive"
      onConfirm={() => remove('123')}
    />
  );
}
```

### 8.4 `Sheet`, `SheetContent`, `Drawer` (alias)

- **Cuándo:** panel lateral (filtros, detalle) o inferior. `Drawer*` son alias exactos de `Sheet*`: no hay gesto de arrastre; el "drawer móvil" es un `Sheet` con `side="bottom"`.
- **Fuente:** `src/components/ui/sheet.tsx` (`sheetVariants` línea 11; `SheetContentProps` línea 23; alias en líneas 70-79).

| Nombre | Tipo | Default | Descripción | Fuente |
| --- | --- | --- | --- | --- |
| `side` (en `SheetContent`) | `'right' \| 'left' \| 'top' \| 'bottom'` | `'right'` | Borde de anclaje. | `sheet.tsx:11-21, 23-26` |
| (resto de props) | props de `Radix Dialog.Content` | — | Igual que `DialogContent`, salvo que **no** existe `hideClose`: el botón de cierre siempre se renderiza (`sheet.tsx:34-39`). | `sheet.tsx:26-43` |

Exports: `Sheet`, `SheetTrigger`, `SheetClose`, `SheetContent`, `SheetHeader`, `SheetFooter` (`mt-auto`), `SheetTitle`, `SheetDescription`; y `Drawer`, `DrawerTrigger`, `DrawerClose`, `DrawerContent`, `DrawerHeader`, `DrawerFooter`, `DrawerTitle`, `DrawerDescription` (alias).

```tsx
import {
  Button,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@konnectere/ui';

export function FiltersSheet() {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline">Filtros</Button>
      </SheetTrigger>
      <SheetContent side="right">
        <SheetHeader>
          <SheetTitle>Filtros</SheetTitle>
          <SheetDescription>Refiná la lista.</SheetDescription>
        </SheetHeader>
        <p>Contenido de filtros.</p>
        <SheetFooter>
          <SheetClose asChild>
            <Button>Aplicar</Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

export function BottomDrawer() {
  return (
    <Drawer>
      <DrawerTrigger asChild>
        <Button>Acciones</Button>
      </DrawerTrigger>
      <DrawerContent side="bottom">
        <DrawerHeader>
          <DrawerTitle>Acciones</DrawerTitle>
          <DrawerDescription>Elegí una acción.</DrawerDescription>
        </DrawerHeader>
        <DrawerFooter>
          <DrawerClose asChild>
            <Button variant="outline">Cerrar</Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
```

### 8.5 `Popover`, `PopoverTrigger`, `PopoverAnchor`, `PopoverContent`

- **Cuándo:** panel flotante ligado a un disparador (ayuda contextual, selector ligero).
- **Fuente:** `src/components/ui/popover.tsx`.

| Export | Props propias | Default | Descripción | Fuente |
| --- | --- | --- | --- | --- |
| `Popover` | alias de `Radix Popover.Root` (`open`, `onOpenChange`, `defaultOpen`, `modal`) | — | Raíz. | `popover.tsx:5` |
| `PopoverTrigger` | alias de `Radix Popover.Trigger` (`asChild`) | — | Disparador. | `popover.tsx:6` |
| `PopoverAnchor` | alias de `Radix Popover.Anchor` (`asChild`) | — | Ancla alternativa al disparador. | `popover.tsx:7` |
| `PopoverContent` | `align?: 'start' \| 'center' \| 'end'`, `sideOffset?: number`, + props de `Radix Popover.Content` | `align = 'center'`, `sideOffset = 6` | Contenido en portal; `w-72`, `p-4`, `bg-popover`. | `popover.tsx:9-28` |

```tsx
import { Button, Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from '@konnectere/ui';

export function InfoPopover() {
  return (
    <Popover>
      <PopoverAnchor asChild>
        <div className="w-full" />
      </PopoverAnchor>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm">
          Ayuda
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={8} className="w-80">
        <p>Texto de ayuda.</p>
      </PopoverContent>
    </Popover>
  );
}
```

### 8.6 `Tooltip`, `TooltipProvider`, `TooltipTrigger`, `TooltipContent`

- **Cuándo:** texto breve sobre un control que sólo tiene icono.
- **Fuente:** `src/components/ui/tooltip.tsx`.

| Export | Props propias | Default | Descripción | Fuente |
| --- | --- | --- | --- | --- |
| `Tooltip` | `delayDuration?: number` + props de `Radix Tooltip.Root` (`open`, `onOpenChange`, `defaultOpen`) | `delayDuration = 200` | Raíz. **Envuelve su propio `TooltipPrimitive.Provider`** con ese `delayDuration` (`tooltip.tsx:8-17`). | `tooltip.tsx:8-17` |
| `TooltipProvider` | alias de `Radix Tooltip.Provider` (`delayDuration`, `skipDelayDuration`) | — | Provider global; ver Limitaciones sobre el anidado. | `tooltip.tsx:5` |
| `TooltipTrigger` | alias de `Radix Tooltip.Trigger` (`asChild`) | — | Disparador. | `tooltip.tsx:6` |
| `TooltipContent` | `sideOffset?: number` + props de `Radix Tooltip.Content` (`side`, `align`) | `sideOffset = 6` | Contenido en portal; `bg-foreground`, `text-background`, `max-w-xs`. | `tooltip.tsx:19-40` |

```tsx
import { IconButton, Icon, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@konnectere/ui';

export function Hints() {
  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip delayDuration={100}>
        <TooltipTrigger asChild>
          <IconButton aria-label="Actualizar">
            <Icon name="refresh" />
          </IconButton>
        </TooltipTrigger>
        <TooltipContent side="bottom">Actualizar datos</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
```

### 8.7 `DropdownMenu` y subcomponentes

- **Cuándo:** menú de acciones (fila de tabla, perfil, opciones).
- **Fuente:** `src/components/ui/dropdown-menu.tsx`.

| Export | Props propias | Default | Descripción | Fuente |
| --- | --- | --- | --- | --- |
| `DropdownMenu` | alias de `Radix DropdownMenu.Root` | — | Raíz. | `dropdown-menu.tsx:6` |
| `DropdownMenuTrigger` | alias de `Radix Trigger` (`asChild`) | — | Disparador. | `dropdown-menu.tsx:7` |
| `DropdownMenuGroup` / `DropdownMenuSub` / `DropdownMenuRadioGroup` | aliases de Radix | — | Agrupación, submenú y grupo de radio. | `dropdown-menu.tsx:8-10` |
| `DropdownMenuContent` | + props de `Radix Content`: `align`, `side` | `sideOffset = 6` | Contenido en portal (`min-w-40`). | `dropdown-menu.tsx:17-32` |
| `DropdownMenuItem` | `inset?: boolean` (`pl-8`), `variant?: 'default' \| 'destructive'` | `variant = 'default'` | Ítem; `variant` pinta el texto en destructivo (`data-variant`). | `dropdown-menu.tsx:34-51` |
| `DropdownMenuCheckboxItem` | props de `Radix CheckboxItem` (`checked`, `onCheckedChange`) | — | Ítem con check. | `dropdown-menu.tsx:53-68` |
| `DropdownMenuRadioItem` | props de `Radix RadioItem` (`value`) | — | Ítem de radio. | `dropdown-menu.tsx:70-85` |
| `DropdownMenuLabel` | `inset?: boolean` | — | Encabezado de sección. | `dropdown-menu.tsx:87-98` |
| `DropdownMenuSeparator` | props de `Radix Separator` | — | Separador. | `dropdown-menu.tsx:100-110` |
| `DropdownMenuShortcut` | (extiende `ComponentProps<'span'>`) | — | Atajo alineado a la derecha. | `dropdown-menu.tsx:112-119` |
| `DropdownMenuSubTrigger` | props de `Radix SubTrigger` | — | Disparador de submenú (`ChevronRight`). | `dropdown-menu.tsx:121-135` |
| `DropdownMenuSubContent` | props de `Radix SubContent` | — | Contenido de submenú en portal. | `dropdown-menu.tsx:137-146` |

```tsx
import {
  Button,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@konnectere/ui';
import { useState } from 'react';

export function RowMenu({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  const [showArchived, setShowArchived] = useState(false);
  const [density, setDensity] = useState('compact');
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm">
          Acciones
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Registro</DropdownMenuLabel>
        <DropdownMenuGroup>
          <DropdownMenuItem onSelect={onEdit}>
            Editar <DropdownMenuShortcut>Ctrl+E</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>Mover a</DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem>Archivo</DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuCheckboxItem checked={showArchived} onCheckedChange={setShowArchived}>
          Mostrar archivados
        </DropdownMenuCheckboxItem>
        <DropdownMenuRadioGroup value={density} onValueChange={setDensity}>
          <DropdownMenuRadioItem value="compact">Compacto</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="comfortable">Cómodo</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={onDelete}>
          Eliminar
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
```

### 8.8 `Toaster` y `toast`

- **Cuándo:** notificaciones efímeras tras una acción. `Toaster` se monta **una vez**, cerca de la raíz (shell). `toast` se puede llamar desde cualquier MFE que se ejecute en la misma página.
- **Fuente:** `src/components/ui/toast.tsx` (`ToasterProps` línea 4; `Toaster` línea 7; `toast` reexportado línea 26). Sonner es la implementación (`sonner` 2.0.8, dependencia del paquete).

| Nombre | Tipo | Default | Descripción | Fuente |
| --- | --- | --- | --- | --- |
| `ToasterProps` (tipo) | `ComponentProps<typeof Sonner>` | — | Todas las props de Sonner (`position`, `richColors`, `duration`, `closeButton`…). | `toast.tsx:4` |
| `toastOptions` (prop de `Toaster`) | `ToasterProps['toastOptions']` | — | Se combina con las clases por defecto (`toast`, `description`, `actionButton`, `cancelButton`). Las `classNames` del consumidor se agregan después y ganan. | `toast.tsx:7-20` |
| `toast` | función de Sonner (`toast(msg, opts)`, `toast.success`, `toast.error`…) | — | Reexportada sin cambios. | `toast.tsx:26` |

```tsx
import { Button, Toaster, toast, type ToasterProps } from '@konnectere/ui';

export const toasterProps: ToasterProps = { position: 'top-right', richColors: false };

export function Root() {
  return <Toaster {...toasterProps} />;
}

export function SaveButton() {
  return (
    <Button onClick={() => toast.success('Cambios guardados', { description: 'Hace un momento' })}>
      Guardar
    </Button>
  );
}

export function notifyDeleted(): void {
  toast('Registro eliminado', { action: { label: 'Deshacer', onClick: () => undefined } });
}
```

---

## 9. Formularios (react-hook-form)

**Dónde:** MFE (formularios de negocio). Requiere el peer `react-hook-form` (`^7.60.0`, `package.json`). La validación (resolver, reglas) la elige el consumidor: el paquete no depende de `zod`.

- **Fuente:** `src/components/form/form.tsx`. `index.ts` reexporta todo el barrel de `form/`.

### 9.1 `Form`, `FormField`, `FormItem`, `FormLabel`, `FormControl`, `FormDescription`, `FormMessage`

| Export | Props | Default | Descripción | Fuente |
| --- | --- | --- | --- | --- |
| `Form` | alias de `FormProvider` de react-hook-form (`{...form}` de `useForm`) | — | Proveedor. | `form.tsx:16` |
| `FormField` | `control`, `name`, `render({ field, fieldState, formState })`, `rules`, `defaultValue`, `shouldUnregister` (props de `Controller`) | — | Conecta un nombre del formulario con los hijos y guarda el nombre en contexto (`FormFieldContext`). | `form.tsx:29-38` |
| `FormItem` | (extiende `ComponentProps<'div'>`) | `grid gap-2` | Genera un `id` único (`useId`) para el campo. Debe envolver a los demás subcomponentes. | `form.tsx:59-66` |
| `FormLabel` | (extiende `Label`); `htmlFor` se fija al `formItemId` | — | Se pone en `text-destructive` si hay error (`data-error`). | `form.tsx:68-79` |
| `FormControl` | (extiende `Radix Slot`) | — | Aplica al hijo `id`, `aria-describedby` (incluye el mensaje si hay error) y `aria-invalid`. | `form.tsx:82-93` |
| `FormDescription` | (extiende `ComponentProps<'p'>`) | `text-sm text-muted-foreground` | Texto de ayuda con `id`. | `form.tsx:95-105` |
| `FormMessage` | (extiende `ComponentProps<'p'>`) | — | Muestra `error.message` si hay error (con `role="alert"`); si no, sus `children`. Devuelve `null` si no hay nada que mostrar. | `form.tsx:107-122` |

```tsx
import {
  Button,
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
  useFormField,
} from '@konnectere/ui';
import { useForm } from 'react-hook-form';

interface ContactValues {
  email: string;
  name: string;
}

function FieldState() {
  const { error, formItemId } = useFormField();
  return <span data-field={formItemId}>{error ? 'inválido' : 'válido'}</span>;
}

export function ContactForm({ onSubmit }: { onSubmit: (values: ContactValues) => void }) {
  const form = useForm<ContactValues>({ defaultValues: { email: '', name: '' } });
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="grid max-w-sm gap-4">
        <FormField
          control={form.control}
          name="email"
          rules={{
            required: 'El correo es obligatorio',
            pattern: { value: /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/, message: 'Correo inválido' },
          }}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Correo</FormLabel>
              <FormControl>
                <Input type="email" placeholder="ana@example.com" {...field} />
              </FormControl>
              <FormDescription>Lo usamos para avisarte.</FormDescription>
              <FormMessage />
              <FieldState />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="name"
          rules={{ required: 'El nombre es obligatorio' }}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nombre</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit">Enviar</Button>
      </form>
    </Form>
  );
}
```

### 9.2 `useFormField`

- **Cuándo:** un componente propio dentro de `FormItem` que necesita `id` o estado del campo.
- **Firma:** `useFormField()` (`form.tsx:41-57`). Devuelve `{ id, name, formItemId, formDescriptionId, formMessageId, ...estadoDelCampo }` (el estado viene de `getFieldState`: `error`, `invalid`, `isDirty`, `isTouched`…).
- **Lanza** `Error` si no está dentro de `FormField` **y** `FormItem` (`form.tsx:46-47`). Ver troubleshooting.

Sin props. El ejemplo de `FieldState` de `form.tsx` (§9.1) lo usa.

---

## 10. DataTable

**Dónde:** MFE (listados de negocio). `konnectere-admin-web` lo usa para sus listados (`src/components/list-table.tsx`). Basado en TanStack Table 9 (`@tanstack/react-table`, **peer** `^9.3.0`).

- **Fuente:** `src/components/data-table/data-table.tsx` (`dataTableFeatures` línea 39; `DataTableColumn` y `DataTableFeatures` líneas 58-59; `createDataTableColumns` línea 62; `DataTableProps` líneas 66-113; `DataTable` línea 204). Los subcomponentes internos (`DataTableToolbar`, `DataTableHead`, `DataTableBody`, `DataTablePagination`, `createSelectColumn`) están en `data-table-parts.tsx` y **no** se reexportan.

### 10.1 `DataTable`

| Nombre | Tipo | Default | Descripción | Fuente |
| --- | --- | --- | --- | --- |
| `columns` | `DataTableColumn<TData>[]` | — (obligatoria) | Definiciones de columnas. Deben tener identidad estable (módulo o `useMemo`). | `data-table.tsx:67` |
| `data` | `TData[]` | — (obligatoria) | Filas. En paginación de servidor es la página actual. | `data-table.tsx:68` |
| `getRowId` | `(row, index) => string` | — | Id estable por fila (recomendado con selección o paginación de servidor). | `data-table.tsx:70` |
| `loading` | `boolean` | — | Muestra `LoadingRows` (skeletons, `min(pageSize, 5)` filas) y `aria-busy`. | `data-table.tsx:71` |
| `error` | `ReactNode` | — | Si se define, reemplaza las filas por `ErrorState`. Sólo si es `string` se usa como descripción. | `data-table.tsx:73` |
| `onRetry` | `() => void` | — | Botón de reintento del estado de error. | `data-table.tsx:74` |
| `emptyTitle` | `ReactNode` | `'Sin resultados'` | Título del estado vacío. | `data-table.tsx:75, 265` |
| `emptyDescription` | `ReactNode` | — | Descripción del estado vacío. | `data-table.tsx:76` |
| `emptyAction` | `ReactNode` | — | Acción del estado vacío. | `data-table.tsx:77` |
| `searchable` | `boolean` | `false` | Muestra el buscador global (`Input type="search"`, `aria-label="Buscar"`). | `data-table.tsx:80` |
| `searchPlaceholder` | `string` | `'Buscar…'` | Placeholder del buscador. | `data-table.tsx:81, 246` |
| `searchValue` | `string` | — | Valor del buscador (controlado). Ver Limitaciones. | `data-table.tsx:83` |
| `onSearchChange` | `(value: string) => void` | — | Se llama al escribir. | `data-table.tsx:84` |
| `toolbar` | `ReactNode` | — | Contenido extra a la derecha de la barra. | `data-table.tsx:86` |
| `columnVisibility` | `boolean` | `false` | Muestra el menú "Columnas" para ocultar/mostrar. | `data-table.tsx:88` |
| `sorting` | `SortingState` | — | Orden (controlado). | `data-table.tsx:90` |
| `onSortingChange` | `(updater: Updater<SortingState>) => void` | — | Recibe el `updater` de TanStack (valor o función). | `data-table.tsx:91` |
| `manualSorting` | `boolean` | `false` | La tabla no reordena (orden en servidor). | `data-table.tsx:93` |
| `manualFiltering` | `boolean` | `false` | La tabla no filtra (filtro en servidor). Afecta al filtro global. | `data-table.tsx:94` |
| `disablePagination` | `boolean` | `false` | Sin paginación: muestra todas las filas (`pageSize = Number.MAX_SAFE_INTEGER`) y oculta la barra. | `data-table.tsx:97, 184-186, 272` |
| `pagination` | `PaginationState` (`{ pageIndex, pageSize }`) | — | Paginación controlada. | `data-table.tsx:98` |
| `onPaginationChange` | `(updater: Updater<PaginationState>) => void` | — | Cambios de página o de tamaño. | `data-table.tsx:99` |
| `manualPagination` | `boolean` | `false` | Paginación en servidor: `data` es la página actual. Requiere `rowCount`. | `data-table.tsx:101` |
| `rowCount` | `number` | — | Total de filas (servidor). Se usa en el resumen y en el número de páginas. | `data-table.tsx:102, 220` |
| `pageSizeOptions` | `number[]` | `[10, 20, 50]` | Opciones del selector "Filas". | `data-table.tsx:103, 115` |
| `initialPageSize` | `number` | primer valor de `pageSizeOptions` | Tamaño inicial (no controlado). | `data-table.tsx:104, 207` |
| `enableRowSelection` | `boolean` | `false` | Agrega columna de checkboxes al inicio. | `data-table.tsx:106, 221` |
| `rowSelection` | `RowSelectionState` | — | Selección (controlada). | `data-table.tsx:107` |
| `onRowSelectionChange` | `(updater: Updater<RowSelectionState>) => void` | — | Cambios de selección. | `data-table.tsx:108` |
| `className` | `string` | — | Clases del contenedor raíz. | `data-table.tsx:110` |
| `aria-label` | `string` | — | Nombre accesible de la `<table>`. | `data-table.tsx:112` |

Features registradas (`dataTableFeatures`, `data-table.tsx:39-56`): orden (`rowSortingFeature`, `sortFns` `alphanumeric`, `text`, `basic`, `datetime`), filtro de columna y global (`globalFilteringFeature`, filtro `includesString`), paginación de filas, selección de filas y visibilidad de columnas.

```tsx
import {
  Badge,
  DataTable,
  createDataTableColumns,
  dataTableFeatures,
  type DataTableColumn,
  type DataTableFeatures,
  type DataTableProps,
} from '@konnectere/ui';

interface User {
  id: string;
  name: string;
  role: 'admin' | 'user';
  createdAt: Date;
}

const helper = createDataTableColumns<User>();

// Declarar fuera del render (o con useMemo): las columnas deben tener identidad estable.
const columns: DataTableColumn<User>[] = helper.columns([
  helper.accessor('name', { header: 'Nombre' }),
  helper.accessor('role', {
    header: 'Rol',
    cell: (info) => <Badge variant="secondary">{info.getValue()}</Badge>,
  }),
  helper.accessor('createdAt', {
    header: 'Alta',
    cell: (info) => info.getValue().toLocaleDateString('es'),
  }),
]);

export const features: DataTableFeatures = dataTableFeatures;

export const usersTableProps: Partial<DataTableProps<User>> = {
  searchable: true,
  searchPlaceholder: 'Buscar usuarios…',
  columnVisibility: true,
};

export function UsersTable({
  users,
  loading,
  error,
  onRetry,
}: {
  users: User[];
  loading: boolean;
  error?: string;
  onRetry: () => void;
}) {
  return (
    <DataTable
      columns={columns}
      data={users}
      getRowId={(row) => row.id}
      searchable
      searchPlaceholder="Buscar usuarios…"
      columnVisibility
      enableRowSelection
      loading={loading}
      error={error}
      onRetry={onRetry}
      emptyTitle="Sin usuarios"
      emptyDescription="Invitá al primero."
      aria-label="Usuarios"
      pageSizeOptions={[10, 25]}
    />
  );
}
```

### 10.2 `createDataTableColumns`, `dataTableFeatures` y tipos

- `createDataTableColumns<TData>()` (`data-table.tsx:62-64`): devuelve `createColumnHelper` de TanStack con las features del paquete. Uso: `helper.columns([helper.accessor('name', { header: 'Nombre' })])`.
- `dataTableFeatures` (`data-table.tsx:39`): objeto de features de TanStack (`tableFeatures(...)`). Exportado para tipar o reutilizar.
- `DataTableFeatures` (`data-table.tsx:58`) = `typeof dataTableFeatures`. `DataTableColumn<TData>` (`data-table.tsx:59`) = `ColumnDef<DataTableFeatures, TData>`. Ambos exportados desde `index.ts`.

### 10.3 Modo servidor

Ejemplo con paginación, orden, búsqueda y selección controladas por el padre:

```tsx
import {
  DataTable,
  createDataTableColumns,
  type DataTableColumn,
} from '@konnectere/ui';
import type { PaginationState, RowSelectionState, SortingState } from '@tanstack/react-table';
import { useState } from 'react';

interface Invoice {
  id: string;
  number: string;
  total: number;
}

const helper = createDataTableColumns<Invoice>();
const columns: DataTableColumn<Invoice>[] = helper.columns([
  helper.accessor('number', { header: 'Número' }),
  helper.accessor('total', { header: 'Total' }),
]);

export function ServerInvoices({ rows, total }: { rows: Invoice[]; total: number }) {
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 20 });
  const [sorting, setSorting] = useState<SortingState>([]);
  const [search, setSearch] = useState('');
  const [selection, setSelection] = useState<RowSelectionState>({});
  return (
    <DataTable
      columns={columns}
      data={rows}
      getRowId={(row) => row.id}
      manualPagination
      manualSorting
      manualFiltering
      rowCount={total}
      pagination={pagination}
      onPaginationChange={setPagination}
      sorting={sorting}
      onSortingChange={setSorting}
      searchable
      searchValue={search}
      onSearchChange={setSearch}
      enableRowSelection
      rowSelection={selection}
      onRowSelectionChange={setSelection}
      pageSizeOptions={[20, 50]}
    />
  );
}
```

---

## 11. Layout: shell, navegación y cabecera

**Dónde:** el **shell** (`AppShell`, `Sidebar`, `Topbar`, `ThemeToggle`, `BrandSelector`, `UserMenu`, `CommandPalette`) arma la estructura de la aplicación. Los **MFE** usan `PageHeader` dentro de sus páginas y `useAppShell` sólo si viven dentro del `AppShell` del shell. La navegación se pasa como datos (`SidebarNavItem[]`), no como importación de un contrato: el paquete no importa `@konnectere/contracts`.

### 11.1 `AppShell` y `useAppShell`

- **Fuente:** `src/components/layout/app-shell.tsx` (`AppShellContextValue` línea 14; `useAppShell` línea 29; `AppShellProps` líneas 42-55; `AppShell` línea 99).

| Nombre | Tipo | Default | Descripción | Fuente |
| --- | --- | --- | --- | --- |
| `sidebar` | `ReactNode` | — (obligatoria) | Normalmente `<Sidebar />`. En escritorio va en un `<aside>` sticky; en móvil dentro de un `Sheet` izquierdo. | `app-shell.tsx:44` |
| `header` | `ReactNode` | — | Normalmente `<Topbar />`. | `app-shell.tsx:46` |
| `children` | `ReactNode` | — (obligatoria) | Contenido de la página (`<main>`, con `max-w` `--knx-layout-content-max-width`). | `app-shell.tsx:47` |
| `defaultCollapsed` | `boolean` | `false` | Estado inicial de colapso (no controlado). | `app-shell.tsx:49, 103` |
| `collapsed` | `boolean` | — | Colapso controlado. | `app-shell.tsx:51, 104` |
| `onCollapsedChange` | `(collapsed: boolean) => void` | — | Cambios de colapso (también los disparados desde el `Topbar`). | `app-shell.tsx:52` |
| `mobileMenuLabel` | `string` | `'Menú de navegación'` | Título accesible del panel móvil. | `app-shell.tsx:54, 106` |
| (resto) | `ComponentProps<'div'>` | — | Se aplican al contenedor raíz (`data-slot="app-shell"`). | `app-shell.tsx:42` |

Breakpoint: escritorio = `(min-width: 768px)` (`app-shell.tsx:112`), equivalente a `md`. Por debajo, la sidebar es un panel.

`useAppShell(): AppShellContextValue` (`app-shell.tsx:14-40`): `collapsed`, `setCollapsed`, `toggleCollapsed`, `mobileOpen`, `setMobileOpen`, `isMobile`. **Fuera de `AppShell` devuelve un estado inerte** (sidebar expandida, `isMobile: false`, acciones no-op).

```tsx
import { AppShell, Button, Sidebar, Topbar, useAppShell, type SidebarNavItem } from '@konnectere/ui';
import { useState, type ReactNode } from 'react';

export const navigation: SidebarNavItem[] = [
  { id: 'home', label: 'Inicio', path: '/', icon: 'home', order: 1 },
  { id: 'reports', label: 'Reportes', path: '/reports', icon: 'bar-chart', order: 2 },
];

function ShellToggle() {
  const { collapsed, toggleCollapsed, isMobile } = useAppShell();
  return (
    <Button variant="outline" size="sm" onClick={toggleCollapsed}>
      {isMobile ? 'Menú' : collapsed ? 'Expandir' : 'Colapsar'}
    </Button>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <AppShell
      sidebar={<Sidebar items={navigation} isActive={(path) => path === '/'} />}
      header={<Topbar />}
      collapsed={collapsed}
      onCollapsedChange={setCollapsed}
      mobileMenuLabel="Menú principal"
    >
      <ShellToggle />
      {children}
    </AppShell>
  );
}
```

### 11.2 `Sidebar`, `SidebarNavItem`, `prepareNavItems`, `SidebarLinkRenderProps`

- **Fuente:** `src/components/layout/sidebar.tsx` (`SidebarLinkRenderProps` líneas 9-16; `SidebarProps` líneas 18-37; `Sidebar` línea 64) y `src/components/layout/nav.ts` (`SidebarNavItem` líneas 2-10; `prepareNavItems` línea 18).

`SidebarNavItem` (forma mínima; `NavItem` de cualquier contrato es asignable):

| Nombre | Tipo | Descripción | Fuente |
| --- | --- | --- | --- |
| `id` | `string` | Clave de React y de `aria-controls` de grupos. | `nav.ts:3` |
| `label` | `string` | Texto visible. | `nav.ts:4` |
| `path` | `string` | Destino (`href` por defecto; lo que recibe `isActive`). | `nav.ts:5` |
| `icon` | `string` | Clave del registro de iconos (§4). Clave desconocida muestra el icono de ayuda. | `nav.ts:6-7` |
| `order` | `number` | Orden ascendente. Sin `order` van al final, en su orden original. | `nav.ts:8` |
| `children` | `SidebarNavItem[]` | Subitems. Se renderizan **dos niveles**; más profundidad genera un `console.warn` (ver Limitaciones). | `nav.ts:9` |

`prepareNavItems<T>(items, canSee = () => true): T[]` (`nav.ts:18-39`): filtra recursivamente con `canSee`, ordena por `order` y oculta grupos cuyos hijos quedan todos ocultos. Función pura, reutilizable (p. ej. para armar un menú fuera de `Sidebar`).

`SidebarLinkRenderProps<T>` (`sidebar.tsx:9-16`): `item`, `active`, `className`, `children` y `onClick` (debe invocarse al navegar: notifica `onNavigate` y cierra el panel móvil).

`SidebarProps<T>` (`sidebar.tsx:18-37`): extiende `Omit<ComponentProps<'nav'>, 'children'>`.

| Nombre | Tipo | Default | Descripción | Fuente |
| --- | --- | --- | --- | --- |
| `items` | `readonly T[]` | — (obligatoria) | Navegación. | `sidebar.tsx:22` |
| `canSee` | `(item: T) => boolean` | todos visibles | Permisos. Recursivo vía `prepareNavItems`. | `sidebar.tsx:23-24` |
| `isActive` | `(path: string) => boolean` | `() => false` | Ruta activa. Sin dependencia del router. | `sidebar.tsx:25-26, 67` |
| `renderLink` | `(props: SidebarLinkRenderProps<T>) => ReactNode` | `<a href={path}>` | Render del enlace (p. ej. `<Link>` del router). | `sidebar.tsx:27-28` |
| `onNavigate` | `(item: T) => void` | — | Se llama al navegar. | `sidebar.tsx:29-30` |
| `header` | `ReactNode` | — | Cabecera (p. ej. `<BrandLogo />`), altura `--knx-layout-header-height`. | `sidebar.tsx:31-32` |
| `footer` | `ReactNode` | — | Pie. | `sidebar.tsx:33-34` |
| `collapsed` | `boolean` | `useAppShell().collapsed` | Fuerza el modo colapsado. En colapsado, los ítems de primer nivel muestran tooltip y sólo icono. | `sidebar.tsx:35-36, 77` |

```tsx
import {
  Sidebar,
  prepareNavItems,
  type SidebarLinkRenderProps,
  type SidebarNavItem,
} from '@konnectere/ui';

interface Route extends SidebarNavItem {
  permission?: string;
  children?: Route[];
}

export const routes: Route[] = [
  { id: 'home', label: 'Inicio', path: '/', icon: 'home', order: 1 },
  {
    id: 'crm',
    label: 'CRM',
    path: '/crm',
    icon: 'users',
    order: 2,
    children: [
      { id: 'contacts', label: 'Contactos', path: '/crm/contacts', permission: 'crm.read' },
      { id: 'deals', label: 'Negocios', path: '/crm/deals', permission: 'crm.write' },
    ],
  },
  { id: 'settings', label: 'Ajustes', path: '/settings', icon: 'settings', order: 9, permission: 'admin' },
];

const granted = new Set(['crm.read']);
export const canSee = (item: Route): boolean => !item.permission || granted.has(item.permission);
export const visibleRoutes: Route[] = prepareNavItems(routes, canSee);

export function AppSidebar({ currentPath }: { currentPath: string }) {
  return (
    <Sidebar<Route>
      items={routes}
      canSee={canSee}
      isActive={(path) => path === currentPath || currentPath.startsWith(`${path}/`)}
      renderLink={({ item, className, children, onClick }: SidebarLinkRenderProps<Route>) => (
        // En una app real: <Link to={item.path} className={className} onClick={onClick}>
        <a href={item.path} className={className} onClick={onClick}>
          {children}
        </a>
      )}
      onNavigate={(item) => void item.id}
      header={<span className="font-semibold">Mi app</span>}
      footer={<span className="text-xs">v1.0</span>}
    />
  );
}
```

### 11.3 `Topbar`, `NotificationsBell`, `UserMenu`

- **Fuente:** `src/components/layout/topbar.tsx` (`TopbarProps` líneas 16-33; `Topbar` línea 36; `NotificationsBellProps` líneas 79-83; `UserMenuUser` línea 106; `UserMenuItem` línea 112; `UserMenuProps` líneas 118-124).

`Topbar` (extiende `Omit<ComponentProps<'header'>, 'children'>`): todos los slots son `ReactNode` opcionales.

| Nombre | Tipo | Default | Descripción | Fuente |
| --- | --- | --- | --- | --- |
| `logo` | `ReactNode` | — | Logo a la izquierda (p. ej. `<BrandLogo showName={false} />`). | `topbar.tsx:18` |
| `search` | `ReactNode` | — | Búsqueda global (ocupa el espacio central). | `topbar.tsx:20` |
| `notifications` | `ReactNode` | — | Campana (`NotificationsBell`). | `topbar.tsx:22` |
| `userMenu` | `ReactNode` | — | Menú de usuario (`UserMenu`). | `topbar.tsx:24` |
| `themeToggle` | `ReactNode` | — | `ThemeToggle`. | `topbar.tsx:26` |
| `brandSelector` | `ReactNode` | — | `BrandSelector`. | `topbar.tsx:28` |
| `actions` | `ReactNode` | — | Slot libre antes de los controles de la derecha. | `topbar.tsx:30` |
| `showMenuButton` | `boolean` | `true` | Botón que colapsa la sidebar (escritorio) o abre el panel (móvil). Sólo tiene efecto dentro de `AppShell`. | `topbar.tsx:32, 44, 58-65` |

`NotificationsBell` (`topbar.tsx:85-104`): `count` (default `0`; oculta la insignia si es 0; muestra `99+` si supera 99) y `onClick`. El `aria-label` cambia: `Notificaciones` o `Notificaciones (N sin leer)`.

`UserMenu` (`topbar.tsx:126-169`):

| Nombre | Tipo | Default | Descripción | Fuente |
| --- | --- | --- | --- | --- |
| `user` | `UserMenuUser` (`{ name: string; email?: string; avatarUrl?: string }`) | — (obligatoria) | Avatar (iniciales o imagen) y cabecera del menú. | `topbar.tsx:106-110, 119` |
| `items` | `UserMenuItem[]` (`{ id; label; onSelect: () => void }`) | `[]` | Entradas extra (perfil, ajustes). | `topbar.tsx:112-116, 121` |
| `onLogout` | `() => void` | — | Si se pasa, agrega una entrada destructiva al final. | `topbar.tsx:122` |
| `logoutLabel` | `string` | `'Cerrar sesión'` | Texto de la entrada de salida. | `topbar.tsx:123, 130` |

```tsx
import {
  Button,
  NotificationsBell,
  Topbar,
  UserMenu,
} from '@konnectere/ui';

export function AppHeader() {
  return (
    <Topbar
      search={<input type="search" aria-label="Buscar" className="h-9 w-full max-w-md rounded-md border px-3" />}
      actions={<Button size="sm" variant="outline">Crear</Button>}
      notifications={<NotificationsBell count={120} onClick={() => undefined} />}
      userMenu={
        <UserMenu
          user={{ name: 'Ana Pérez', email: 'ana@example.com' }}
          items={[{ id: 'profile', label: 'Mi perfil', onSelect: () => undefined }]}
          onLogout={() => undefined}
          logoutLabel="Salir"
        />
      }
    />
  );
}
```

### 11.4 `ThemeToggle`, `BrandSelector`, `BrandLogo`

- **Fuente:** `src/components/layout/theme-controls.tsx` (`ThemeToggle` línea 14; `BrandSelector` línea 42) y `src/components/layout/brand-logo.tsx` (`BrandLogoProps` líneas 5-8; `BrandLogo` línea 11).
- **Requieren** `ThemeProvider` arriba (usan `useTheme`).

| Export | Props | Descripción |
| --- | --- | --- |
| `ThemeToggle` | ninguna | `IconButton` (`aria-label="Cambiar tema"`) con menú Claro / Oscuro / Sistema. Icono según `resolvedMode`. |
| `BrandSelector` | ninguna | `Select` (`aria-label="Marca"`, `w-44`) con las marcas de `useTheme().brands`. Llama `setBrand`. |
| `BrandLogo` | `showName?: boolean` (default `true`); extiende `ComponentProps<'span'>` | Logo de la marca activa: si `brand.logo` es string, `<img>` (`alt` vacío si `showName`, o el nombre si no); si es nodo, lo renderiza tal cual. Muestra `brand.name` con `showName`. |

```tsx
import { BrandLogo, BrandSelector, ThemeToggle } from '@konnectere/ui';

export function ThemeControls() {
  return (
    <div className="flex items-center gap-2">
      <BrandLogo />
      <BrandSelector />
      <ThemeToggle />
    </div>
  );
}

export const compactLogo = <BrandLogo showName={false} className="size-8" />;
```

### 11.5 `PageHeader`

- **Cuándo:** título, descripción, migas y acciones al inicio de una página (MFE).
- **Fuente:** `src/components/layout/page-header.tsx` (`PageHeaderCrumb` líneas 12-16; `PageHeaderProps` líneas 18-24; `PageHeader` línea 26).

| Nombre | Tipo | Default | Descripción | Fuente |
| --- | --- | --- | --- | --- |
| `title` | `ReactNode` | — (obligatoria) | Título en `<h1>` (truncado). | `page-header.tsx:19` |
| `description` | `ReactNode` | — | Texto de apoyo. | `page-header.tsx:20` |
| `breadcrumbs` | `PageHeaderCrumb[]` (`{ label: string; href?: string }`) | — | Migas. El último sin `href` (o cualquiera sin `href`) se muestra como `BreadcrumbPage`. | `page-header.tsx:12-16, 21` |
| `actions` | `ReactNode` | — | Botones a la derecha. | `page-header.tsx:23` |
| (resto) | `Omit<ComponentProps<'div'>, 'title'>` | — | Contenedor raíz. | `page-header.tsx:18` |

```tsx
import { Button, PageHeader } from '@konnectere/ui';

export function ContactsHeader() {
  return (
    <PageHeader
      title="Contactos"
      description="Personas y empresas."
      breadcrumbs={[{ label: 'CRM', href: '/crm' }, { label: 'Contactos' }]}
      actions={
        <>
          <Button variant="outline">Exportar</Button>
          <Button>Nuevo</Button>
        </>
      }
    />
  );
}
```

### 11.6 `CommandPalette`

- **Cuándo:** paleta de acciones y navegación (Ctrl/Cmd + K).
- **Fuente:** `src/components/layout/command-palette.tsx` (`CommandPaletteItem` líneas 5-13; `CommandPaletteProps` líneas 15-23; `CommandPalette` línea 26).

`CommandPaletteItem`: `id: string`, `label: string`, `group?: string` (agrupa por encabezado; `''` sin encabezado), `keywords?: string[]` (términos extra de búsqueda), `icon?: ReactNode`, `onSelect: () => void`.

`CommandPaletteProps`:

| Nombre | Tipo | Default | Descripción | Fuente |
| --- | --- | --- | --- | --- |
| `open` | `boolean` | — (obligatoria) | Estado del diálogo (controlado). | `command-palette.tsx:16` |
| `onOpenChange` | `(open: boolean) => void` | — (obligatoria) | Cambios de apertura. | `command-palette.tsx:17` |
| `items` | `readonly CommandPaletteItem[]` | — (obligatoria) | Comandos. | `command-palette.tsx:18` |
| `placeholder` | `string` | `'Escribí un comando o buscá…'` | Placeholder del buscador. | `command-palette.tsx:30` |
| `emptyText` | `string` | `'Sin resultados'` | Texto sin coincidencias. | `command-palette.tsx:31` |
| `enableShortcut` | `boolean` | `true` | Registra `keydown` en `document` para Ctrl/Cmd + K (alterna `open`). | `command-palette.tsx:22, 32, 34-44` |

Al elegir un ítem: primero `onOpenChange(false)`, luego `item.onSelect()` (`command-palette.tsx:77-80`). Usa el título `Paleta de comandos` (sólo lectores de pantalla).

```tsx
import { Button, CommandPalette, Icon, type CommandPaletteItem } from '@konnectere/ui';
import { useState } from 'react';

export function Palette({ onNavigate }: { onNavigate: (path: string) => void }) {
  const [open, setOpen] = useState(false);
  const items: CommandPaletteItem[] = [
    {
      id: 'home',
      label: 'Inicio',
      group: 'Ir a',
      keywords: ['dashboard'],
      icon: <Icon name="home" />,
      onSelect: () => onNavigate('/'),
    },
    {
      id: 'contacts',
      label: 'Contactos',
      group: 'Ir a',
      icon: <Icon name="users" />,
      onSelect: () => onNavigate('/crm/contacts'),
    },
    { id: 'new', label: 'Nuevo contacto', group: 'Acciones', onSelect: () => onNavigate('/crm/contacts/new') },
  ];
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Buscar (Ctrl+K)
      </Button>
      <CommandPalette open={open} onOpenChange={setOpen} items={items} placeholder="Escribí un comando…" />
    </>
  );
}
```

---

## Limitaciones conocidas

Comportamientos observados **por lectura del código** (no ejecutados en esta guía). Cada uno indica la fuente.

1. **Sidebar sólo renderiza dos niveles.** `Sidebar` pinta los hijos de un grupo con `link(child, 1)` y no recurre. `prepareNavItems` sí conserva niveles más profundos, pero ahora `Sidebar` emite un `console.warn` cuando el árbol visible supera `SIDEBAR_MAX_DEPTH` (2; `navDepth` calcula la profundidad), de modo que los nietos ya no se pierden sin aviso.
2. **`Button` con `asChild` y `disabled`/`loading`.** Corregido: con `asChild` el hijo recibe `aria-disabled`, `data-disabled`, `tabIndex=-1`, `aria-busy` (con `loading`), un `Spinner` y el clic se cancela (`preventDefault`, sin llamar a `onClick`). Al no ser un `<button>`, no existe el atributo `disabled` nativo.
3. **`ConfirmDialog` y errores de `onConfirm`.** Corregido: si `onConfirm` lanza o rechaza, el diálogo queda abierto, los botones se reactivan y no hay promesa sin manejar. El error se entrega a la prop opcional `onError`; sin ella se descarta.
4. **`ThemeProvider` y cambios de `brand`/`mode`.** Corregido: la prop sigue siendo el valor inicial (la persistida tiene prioridad al montar), pero un cambio posterior de `brand` o `mode` se aplica al estado y se persiste como `setBrand`/`setMode`.
5. **Estado controlado sin manejador deja el valor congelado.** `useControllable` usa `controlled ?? state` (`src/components/data-table/data-table.tsx:130-131`): si pasás `searchValue`, `pagination`, `sorting` o `rowSelection` sin el `onChange` correspondiente, la tabla no cambia.
6. **`DataTable.error` sólo muestra descripción si es `string`.** Con un nodo, `ErrorState` usa el texto por defecto (`src/components/data-table/data-table-parts.tsx:238`).
7. **Contador de selección global.** `selectedCount` suma todas las filas con `true` en `rowSelection`, no sólo las de la página (`data-table.tsx:239`); el texto dice "seleccionada(s)" sin aclarar el alcance.
8. **Paginación de servidor depende de `rowCount`.** Sin `rowCount` el resumen y el número de páginas usan las filas recibidas (`data-table-parts.tsx:302`, `data-table.tsx:220`).
9. **`Sheet`/`Drawer` no tienen `hideClose`.** `SheetContent` siempre renderiza el botón de cierre (`src/components/ui/sheet.tsx:34-39`). `Drawer` no implementa arrastre (son alias).
10. **Textos en español fijos, sin API de i18n.** Entre otros: `Cerrar` (diálogo, sólo lectura para pantalla), `Más` (elipsis de migas), `Paginación`, `Página anterior`/`siguiente`/`N`, `Filas`, `Anterior`, `Siguiente`, `Buscar`, `Columnas`, `Columnas visibles`, `Seleccionar todas las filas`, `Navegación principal`, `Migas de pan`, `Paleta de comandos`, `Cambiar tema`, `Marca`, `Notificaciones`. Algunos se pueden sobrescribir por props (`label` de `Spinner`, `title`/`description`/`retryLabel` de `ErrorState`, y cualquier atributo de `Breadcrumb`, `Sidebar` o `Breadcrumb` porque sus props se reenvían después del valor por defecto); el resto no.
11. **`Tooltip` crea su propio `Provider`.** `Tooltip` anida un `TooltipPrimitive.Provider` con su `delayDuration` (`src/components/ui/tooltip.tsx:12-16`). Por eso el `TooltipProvider` externo no agrupa los tiempos de espera entre tooltips.
12. **`brandToCss` no valida el `id`.** `createBrand` sí (`src/theme/brand.ts:22`), pero un objeto `Brand` armado a mano llega a `brandToCss` sin validar, y el id se inserta en un selector (`src/theme/css.ts:42`).
13. **`theme.css` no incluye `base.css`.** Con Tailwind propio, `body` no recibe `background-color`/`color`/`font-family` del paquete ni la regla de color de borde de `base.css` (`src/styles/styles.css` las importa, `src/styles/theme.css` no). Ver §1.2.
14. **`build-css` sólo genera las 3 marcas incluidas.** Una marca propia necesita `brandToCss` en runtime o un paso de build propio (§1.3).
15. **`CommandPalette` usa el `label` como `value` de `cmdk`** (`command-palette.tsx:75`). Dos ítems con el mismo texto pueden colisionar en la selección (no verificado en ejecución).
16. **`BreadcrumbPage` usa `role="link"` y `aria-disabled`** (`src/components/ui/breadcrumb.tsx:51-53`). Es semánticamente discutible: un elemento que no es enlace no debería tener `role="link"`.
17. **`data-slot` no es uniforme.** La documentación de `README.md` dice que todos los componentes exponen `data-slot`; por ejemplo `DialogTitle`, `AlertDialogTitle` y `SelectLabel` no lo tienen.
18. **`useFormField` fuera de `Form` lanza TypeError, no el error del paquete.** Llama `useFormContext()` y desestructura `getFieldState` antes de la comprobación de `FormField`/`FormItem` (`src/components/form/form.tsx:44-47`). `useFormContext` devuelve `null` fuera de `Form` (react-hook-form `useFormContext = () => React.useContext(HookFormContext)`), así que el mensaje propio sólo aparece cuando hay `Form` pero falta `FormField` o `FormItem`.
19. **`SidebarEntry` abre el grupo sólo al montar.** `initiallyOpen` se evalúa una vez (`sidebar.tsx:164`): si `isActive` cambia después, el grupo no se abre solo.
20. **README y `.npmrc`: no es una contradicción.** pnpm 12 ignora `${VAR}` en credenciales del `.npmrc` de proyecto (avisa `Ignored project-level auth setting`), así que la línea `_authToken=${NODE_AUTH_TOKEN}` del repo no autentica con pnpm; en CI la credencial llega por el `.npmrc` de usuario que escribe `actions/setup-node` (`registry-url`). El README es correcto.

---

## Verificación

Qué se verificó y cómo (ninguna cifra de esta guía se tomó sin leer el código):

- **Exports**: se listaron con `grep "^export"` sobre `src/` (excluyendo tests y stories) y se cruzaron con los barrels (`components/*/index.ts`, `src/index.ts`).
- **Ejemplos de esta referencia y de implementacion.md**: 36 archivos `.tsx` en `scratchpad/verify/examples/`, compilados con `tsc` 7.0.2 del `node_modules` del repo original (sólo lectura, mediante un enlace de directorio en la carpeta de scratch). `@konnectere/ui` se resuelve con `paths` hacia `src/index.ts` **del worktree** (`docs/guia-completa`). Resultado: **sin errores**. Se comprobó la sensibilidad del chequeo con un error deliberado (detectado).
- **Única excepción**: el `import '@konnectere/ui/styles.css'` (sólo en el ejemplo de entrada de `implementacion.md`) se resolvió con una declaración `declare module` de verificación, porque `dist/` no existe sin build.
- **Props y defaults**: leídos de la desestructuración y de los `cva` de cada archivo; los tipos heredados de Radix, cmdk, sonner y react-day-picker se describen por nombre, no se transcribieron.

Qué **no** se verificó:

- Ejecución de tests (`vitest`), `build`, `lint`, Storybook y `build-css`: habrían escrito `dist/`, `coverage/` o caché dentro del worktree, fuera del alcance permitido.
- Comportamiento en navegador de las limitaciones 1-11 (inferidas del código).
- `pnpm install` contra el registry privado.
`````
