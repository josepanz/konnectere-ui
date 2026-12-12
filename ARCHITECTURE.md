# Arquitectura de konnectere-ui

## Capas

```
src/
  lib/            cn() (clsx + tailwind-merge)
  hooks/          useMediaQuery, useDisclosure, useDebounce
  theme/          tokens.ts (nombres), brand.ts (Brand, createBrand), brands.ts (3 marcas), css.ts (brandToCss),
                  theme-provider.tsx (ThemeProvider/useTheme)
  icons/          registry.ts (IconRegistry), icon.tsx (<Icon name />)
  styles/         theme.css (tokens + @theme), base.css, styles.css (entrada de compilación)
  components/
    ui/           primitivos (Radix + cva)
    form/         integración react-hook-form
    data-table/   TanStack Table 9
    layout/       AppShell, Sidebar, Topbar, PageHeader, CommandPalette, controles de tema
```

## Decisiones

- **Tokens como variables CSS** (`--knx-*`) mapeadas a utilidades de Tailwind 4 con `@theme inline`. Los componentes
  sólo usan utilidades semánticas; cambiar de marca es cambiar variables, no recompilar.
- **Marca = datos** (`Brand`): overrides parciales por modo + `base`. El `ThemeProvider` emite el CSS de todas las
  marcas en un `<style>` y selecciona con `data-knx-brand` y la clase `light`/`dark` (especificidad calculada para que
  el override de una marca no pise el otro modo). `brandToCss` es puro y se usa también en build (`dist/brands/*.css`).
- **Build**: Vite library mode, sólo ESM, `preserveModules` (tree-shaking por archivo) y dependencias externas. Los
  `.d.ts` los emite `tsc` 7 (`tsconfig.build.json`) porque el plugin de d.ts depende de la API JS de TypeScript.
  `styles.css` se compila con el CLI de Tailwind; `theme.css` se publica tal cual para consumidores con Tailwind.
- **Agnóstica del router y del contrato**: `Sidebar` recibe `canSee`, `isActive`, `renderLink`; sus items son
  estructuralmente compatibles con `NavItem` de `@konnectere/contracts` sin importarlo.
- **Peers acotados**: `react`, `react-dom`, `react-hook-form`, `@tanstack/react-table`. El resto va como dependencia
  para que el consumidor no tenga que alinear versiones de Radix, lucide, etc.
- **Accesibilidad**: Radix aporta foco, teclado y ARIA; los tests consultan por rol.
- **Versionado**: semver estricto sobre lo exportado de `src/index.ts`; semantic-release por rama (ver CONTRIBUTING).
