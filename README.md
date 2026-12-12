# konnectere-ui

[![CI](https://github.com/josepanz/konnectere-ui/actions/workflows/ci.yml/badge.svg)](https://github.com/josepanz/konnectere-ui/actions/workflows/ci.yml)
[![Release](https://github.com/josepanz/konnectere-ui/actions/workflows/release.yml/badge.svg)](https://github.com/josepanz/konnectere-ui/actions/workflows/release.yml)
![node](https://img.shields.io/badge/node-%3E%3D24-339933)
![license](https://img.shields.io/badge/license-MIT-blue)

> **English (short):** configurable design system (React 19, Tailwind CSS 4, Radix) for the Konnectere micro-frontend
> platform: swappable brands, light/dark theming, an icon registry keyed by `NavItem.icon`, form/data-table helpers and
> the layout primitives the shell consumes. Private package published to GitHub Packages as
> `@josepanz/konnectere-ui` and consumed through the pnpm alias `@konnectere/ui`.

Design system de **Konnectere**. Todo lo visual del ecosistema sale de aquí: los MFEs y el shell no definen
colores ni componentes base propios. Marcas intercambiables, modo claro/oscuro, accesibilidad (Radix) y tokens CSS.

## Instalación

Paquete **privado** (GitHub Packages). Ver [ADR 0006](https://github.com/josepanz/konnectere-platform/blob/master/docs/adr/0006-scope-npm-alias.md).

`.npmrc` del consumidor:

```ini
@josepanz:registry=https://npm.pkg.github.com
```

Credencial en `~/.npmrc` (token con `read:packages`; pnpm 12 ignora tokens con `${VAR}` en `.npmrc` de proyecto):

```ini
//npm.pkg.github.com/:_authToken=<TOKEN>
```

`package.json` del consumidor (alias, el código importa `@konnectere/ui`):

```json
{
  "dependencies": {
    "@konnectere/ui": "npm:@josepanz/konnectere-ui@^1.0.0",
    "react": "^19.2.0",
    "react-dom": "^19.2.0",
    "react-hook-form": "^7.60.0",
    "@tanstack/react-table": "^9.3.0"
  }
}
```

Peers: `react`, `react-dom`, `react-hook-form` (formularios) y `@tanstack/react-table` (DataTable). Son dependencias
propias (no peers) `radix-ui`, `lucide-react`, `sonner`, `cmdk`, `react-day-picker`, `class-variance-authority`,
`clsx` y `tailwind-merge`: `lucide-react` va como dependencia porque el registro de iconos importa un set fijo
de íconos por nombre (tree-shakeable) y el consumidor no debe versionarlo.

## CSS

### Sin Tailwind (recomendado para MFEs simples)

```ts
import '@konnectere/ui/styles.css'; // tokens + base + utilidades ya compiladas de los componentes
```

`styles.css` incluye el preflight de Tailwind. No lo combines con tu propio Tailwind (usá la opción siguiente).

### Con Tailwind 4

```css
/* app.css */
@import 'tailwindcss';
@import '@konnectere/ui/theme.css'; /* variables --knx-*, @theme y variante dark */
@source '../node_modules/@konnectere/ui/dist'; /* para que Tailwind vea las clases de los componentes */
```

Con `theme.css` podés usar las utilidades semánticas en tu propio código: `bg-primary`, `text-muted-foreground`,
`border-border`, `rounded-lg`, `shadow-md`, `font-sans`, etc. (todas leen `--knx-*`, así que siguen la marca activa).
Si `node_modules` no está bajo la raíz de tu CSS, ajustá la ruta del `@source`.

### Tokens

| Grupo  | Variables                                                                                                                                                                                                                                                                                                          |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Color  | `--knx-color-{background,foreground,card,card-foreground,popover,popover-foreground,primary,primary-foreground,secondary,secondary-foreground,muted,muted-foreground,accent,accent-foreground,destructive,destructive-foreground,success,warning,info,border,input,ring}` (+ `-foreground` de estado) y `sidebar*` |
| Forma  | `--knx-radius`, `--knx-font-sans`, `--knx-font-mono`, `--knx-shadow-{sm,md,lg}`                                                                                                                                                                                                                                    |
| Layout | `--knx-layout-sidebar-width`, `--knx-layout-sidebar-collapsed-width`, `--knx-layout-header-height`, `--knx-layout-content-max-width`                                                                                                                                                                               |

Modo oscuro: clase `.dark` en `<html>` o `prefers-color-scheme: dark` (salvo que haya clase `.light`).

## ThemeProvider y marcas

```tsx
import { ThemeProvider, emeraldBrand, brands } from '@konnectere/ui';

<ThemeProvider brand={emeraldBrand} brands={brands} mode="system">
  <App />
</ThemeProvider>;
```

- `brand`: marca inicial; `brands`: lista seleccionable (por defecto las 3 de ejemplo); `mode`: `'light' | 'dark' | 'system'`.
- Marca y modo se **persisten** en `localStorage` (`knx:ui:brand`, `knx:ui:mode`; `storageKey` y `disablePersistence`
  lo configuran) y el valor persistido tiene prioridad sobre las props iniciales.
- Aplica `data-knx-brand="<id>"` y la clase `light`/`dark` en `<html>` y mantiene un `<style id="knx-brand-style">` con
  los tokens de todas las marcas, de modo que cambiar de marca no recompila nada.
- `useTheme()` devuelve `{ brand, brands, mode, resolvedMode, setBrand(id), setMode(mode), toggleMode() }`.
- Marcas incluidas: `defaultBrand` (índigo neutra), `emeraldBrand`, `slateCorporateBrand`.

### Crear una marca nueva

```ts
import { createBrand } from '@konnectere/ui';

export const oceanBrand = createBrand({
  id: 'ocean', // kebab-case minúsculas
  name: 'Océano',
  logo: '/logo-ocean.svg', // URL (o data:) o un ReactNode
  light: {
    primary: 'oklch(0.55 0.15 240)',
    'primary-foreground': 'oklch(0.99 0 0)',
    ring: 'oklch(0.55 0.15 240)',
  },
  dark: { primary: 'oklch(0.72 0.13 235)', 'primary-foreground': 'oklch(0.15 0.02 250)' },
  base: { radius: '0.75rem', 'font-sans': '"Inter", system-ui, sans-serif' },
});
```

Todo es **parcial**: lo que no definas hereda de `theme.css`. Claves de `light`/`dark`: `ColorTokenName`
(ej. `primary`, `sidebar-accent`); claves de `base`: `BaseTokenName` (ej. `radius`, `shadow-md`,
`layout-sidebar-width`). Los valores se validan (no pueden contener `{ } ; < >`).

### Marca sin JS: `brand.css`

`brandToCss(brand)` devuelve el CSS de una marca; el build publica las de ejemplo en
`@konnectere/ui/brands/<id>.css`. Para una marca propia:

```ts
import { writeFileSync } from 'node:fs';
import { brandToCss } from '@konnectere/ui';
writeFileSync('ocean.css', brandToCss(oceanBrand));
```

```html
<link rel="stylesheet" href="ocean.css" />
<html data-knx-brand="ocean" class="dark"></html>
```

## Registro de iconos

`NavItem.icon` del contrato `@konnectere/contracts` es una **clave** de este registro.

```tsx
import { Icon, registerIcons, listIcons, type IconName } from '@konnectere/ui';
import { Rocket } from 'lucide-react';

registerIcons({ rocket: Rocket, 'my-icon': MyCustomSvg }); // antes del primer render; claves en kebab-case

<Icon name="users" />;
<Icon name="rocket" size={20} label="Lanzamiento" />; // con label deja de ser decorativo
```

- Set por defecto (`listIcons()`): `home`, `users`, `user`, `settings`, `dashboard`, `bar-chart`, `calendar`, `mail`,
  `bell`, `search`, `shield`, `lock`, `key`, `file-text`, `folder`, `building`, `briefcase`, `credit-card`,
  `shopping-cart`, `truck`, `package`, `tag`, `trash`, `pencil`, `plus`, `check`, `x`, `chevron-*`, `log-out`, `sun`,
  `moon`... (ver `src/icons/registry.ts`).
- Una clave desconocida renderiza un ícono de ayuda (nunca rompe). `IconName` autocompleta las claves por defecto y
  admite cualquier `string` registrado.

## Componentes

Todos aceptan `className` (se mezcla con `cn()`), `ref` como prop (React 19) y exponen `data-slot`.

| Grupo       | Componentes                                                                                                                                                                           |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Acciones    | `Button` (variantes, `loading`, `asChild`), `IconButton`                                                                                                                              |
| Campos      | `Input`, `Textarea`, `Label`, `Checkbox`, `RadioGroup`, `Switch`, `Select`, `Combobox` (búsqueda), `DatePicker` + `Calendar`                                                          |
| Datos       | `Badge`, `Avatar` (+ `getInitials`), `Card`, `Separator`, `Skeleton`, `Spinner`, `EmptyState`, `ErrorState`, `Alert`                                                                  |
| Overlays    | `Tooltip`, `Popover`, `DropdownMenu`, `Dialog`, `AlertDialog` + `ConfirmDialog`, `Sheet`/`Drawer`, `Toaster` + `toast` (sonner)                                                       |
| Navegación  | `Tabs`, `Accordion`, `Breadcrumb`, `Pagination`                                                                                                                                       |
| Formularios | `Form`, `FormField`, `FormItem`, `FormLabel`, `FormControl`, `FormDescription`, `FormMessage`, `useFormField` (react-hook-form; el resolver, por ejemplo zod, lo elige quien consume) |
| Tablas      | `DataTable`, `createDataTableColumns`, `dataTableFeatures` (TanStack Table 9)                                                                                                         |
| Layout      | `AppShell`, `useAppShell`, `Sidebar`, `prepareNavItems`, `Topbar`, `NotificationsBell`, `UserMenu`, `ThemeToggle`, `BrandSelector`, `BrandLogo`, `PageHeader`, `CommandPalette`       |
| Utilidades  | `cn`, `useMediaQuery`, `useDisclosure`, `useDebounce`                                                                                                                                 |

### Formularios con zod

```tsx
const form = useForm<Values>({ resolver: zodResolver(schema) }); // @hookform/resolvers + zod (a cargo del consumidor)
<Form {...form}>
  <FormField
    control={form.control}
    name="email"
    render={({ field }) => (
      <FormItem>
        <FormLabel>Correo</FormLabel>
        <FormControl>
          <Input {...field} />
        </FormControl>
        <FormMessage />
      </FormItem>
    )}
  />
</Form>;
```

### DataTable

```tsx
const columns = createDataTableColumns<User>();
const defs = columns.columns([columns.accessor('name', { header: 'Nombre' })]); // estable (módulo o useMemo)

<DataTable
  columns={defs}
  data={users}
  searchable
  columnVisibility
  enableRowSelection
  loading={isLoading}
  error={err}
/>;
```

Servidor: `manualPagination` + `manualSorting` + `manualFiltering`, `rowCount`, y estado controlado
(`pagination`/`onPaginationChange`, `sorting`/`onSortingChange`, `searchValue`/`onSearchChange`,
`rowSelection`/`onRowSelectionChange`). `columns` y `data` deben tener identidad estable.

### Shell: `AppShell`, `Sidebar`, `Topbar`

```tsx
<ThemeProvider>
  <AppShell
    sidebar={
      <Sidebar
        items={navigation} // NavItem[] del contrato (anidados, order, icon por clave)
        canSee={(item) => hasPermission(item.permission)}
        isActive={(path) => location.pathname.startsWith(path)}
        renderLink={({ item, className, children }) => (
          <Link to={item.path} className={className}>
            {children}
          </Link>
        )}
        header={<BrandLogo />}
      />
    }
    header={
      <Topbar
        brandSelector={<BrandSelector />}
        themeToggle={<ThemeToggle />}
        userMenu={<UserMenu user={user} onLogout={logout} />}
      />
    }
  >
    <Outlet />
  </AppShell>
</ThemeProvider>
```

La UI no depende de `react-router` ni de `@konnectere/contracts`: `Sidebar` es genérico sobre cualquier objeto con
`{ id, label, path, icon?, order?, children? }` (el `NavItem` del contrato calza). Items sin `order` van al final; un
grupo con todos los hijos ocultos por `canSee` se oculta. En móvil (< `md`) la sidebar se abre como panel.

## Scripts

| Script                               | Qué hace                                                                         |
| ------------------------------------ | -------------------------------------------------------------------------------- |
| `pnpm build`                         | Vite (ESM, `preserveModules`) + `.d.ts` (`tsc`) + CSS + presupuesto de bundle    |
| `pnpm lint` / `typecheck` / `test`   | ESLint, `tsc --noEmit`, Vitest con cobertura v8 (umbral 80% en `src/components`) |
| `pnpm storybook` / `build-storybook` | Storybook 11 con globals de marca y modo, addon a11y                             |
| `pnpm verify`                        | Todo lo anterior + términos prohibidos                                           |

Entorno local con GitHub Packages: `NODE_AUTH_TOKEN=$(gh auth token)` y token en `~/.npmrc` (no en el repo).

## Ecosistema

| Repo                                                                     | Rol                                                     |
| ------------------------------------------------------------------------ | ------------------------------------------------------- |
| [konnectere-platform](https://github.com/josepanz/konnectere-platform)   | Contratos, configs, plantillas, ADRs, reglas de agentes |
| [konnectere-ui](https://github.com/josepanz/konnectere-ui)               | Design system (este repo)                               |
| [konnectere-shell](https://github.com/josepanz/konnectere-shell)         | Host React que compone los MFEs                         |
| [konnectere-auth-web](https://github.com/josepanz/konnectere-auth-web)   | MFE de autenticación                                    |
| [konnectere-auth-bff](https://github.com/josepanz/konnectere-auth-bff)   | BFF OIDC                                                |
| [konnectere-admin-web](https://github.com/josepanz/konnectere-admin-web) | MFE de administración                                   |
| [konnectere-admin-bff](https://github.com/josepanz/konnectere-admin-bff) | BFF de administración                                   |
| [konnectere-crm-web](https://github.com/josepanz/konnectere-crm-web)     | MFE de CRM                                              |
| [konnectere-crm-bff](https://github.com/josepanz/konnectere-crm-bff)     | BFF de CRM                                              |

Arquitectura: [ARCHITECTURE.md](./ARCHITECTURE.md). Contribuir: [CONTRIBUTING.md](./CONTRIBUTING.md).

## Licencia

MIT © 2026 José Panza.

## CI

El workflow `CI` corre lint, typecheck, tests con cobertura, build y `build-storybook`, y publica el Storybook estático
como artifact (`storybook`). El workflow `Release` (semantic-release) publica en GitHub Packages: `master` = `latest`,
`qa` = `rc`, `develop` = `dev`. El install usa el secret `PACKAGES_TOKEN` (lectura de los paquetes del platform) y la
publicación usa `GITHUB_TOKEN` con `packages: write`.
