<!-- konnectere:keep -->

# Reglas de la librería de UI

1. **Accesibilidad primero**: todo componente interactivo se opera con teclado, tiene nombre accesible y respeta
   roles/estados ARIA (los primitivos de Radix ya los traen; no los rompas). Un botón sólo de ícono exige `aria-label`.
   Cada componente nuevo lleva un test que consulta por rol (`getByRole`), no por clase.
2. **Tokens obligatorios**: nada de colores, radios ni sombras hardcodeados. Usar utilidades semánticas
   (`bg-primary`, `text-muted-foreground`, `border-border`, `rounded-md`...) que salen de `--knx-*`. ESLint prohíbe
   literales hex en `src/`. Para algo nuevo, agregar un token en `src/theme/tokens.ts` **y** en `src/styles/theme.css`
   (hay un test que verifica que coincidan).
3. **API estable**: los componentes exportados desde `src/index.ts` son API pública y siguen semver. Renombrar o quitar
   una prop, o cambiar el significado de una variante, es `feat!`/`BREAKING CHANGE`. Preferir props opcionales con
   default. No exponer detalles de Radix o de TanStack que no sean parte del contrato documentado.
4. **Sin acoplar al router ni al shell**: la UI no importa `react-router` ni `@konnectere/contracts`. Navegación por
   props (`isActive`, `renderLink`, `onNavigate`).
5. **Composición**: `ref` como prop (React 19), `className` mezclado con `cn()`, `data-slot` en cada raíz,
   variantes con `cva`.
6. **Cada componente nuevo** trae: story en Storybook (con controles), test, export en el `index.ts` de su carpeta y
   fila en la tabla de componentes del README.
7. **Presupuesto de bundle**: `bundle-budget.json`; `pnpm build` falla si se excede.
8. Textos de UI en español, configurables por props cuando sean visibles al usuario.
