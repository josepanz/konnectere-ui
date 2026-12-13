# Troubleshooting: `@konnectere/ui`

Errores y síntomas de `@konnectere/ui` (versión 1.1.0). Cada entrada indica si el mensaje sale del código del paquete, la causa y la solución. Lo que no está en el código se marca como tal.

El paquete no tiene `console.warn` ni `console.error` en `src/`: los fallos de runtime son **excepciones** (sección A) o **síntomas silenciosos** (sección C).

## A. Errores lanzados por el código del paquete

### A1. `useTheme debe usarse dentro de <ThemeProvider>`

- **Origen:** `src/theme/theme-provider.tsx:166` (`useTheme`).
- **Cuándo ocurre:** se llama `useTheme()` fuera de `ThemeProvider`. También la llaman los componentes que dependen del tema: `BrandLogo`, `BrandSelector` y `ThemeToggle` (`src/components/layout/brand-logo.tsx:12`, `theme-controls.tsx:15, 43`).
- **Causa típica:** un `Topbar` o `Sidebar` con `<BrandLogo />` se renderiza en un árbol que no tiene `ThemeProvider` arriba (por ejemplo, un test o un MFE montado aparte).
- **Solución:** montar `ThemeProvider` en la raíz (ver [implementacion.md §4](./implementacion.md#4-themeprovider-en-la-raíz)). En tests, envolver el componente con `ThemeProvider`.

### A2. `useFormField debe usarse dentro de <FormField> y <FormItem>`

- **Origen:** `src/components/form/form.tsx:47`.
- **Cuándo ocurre:** `useFormField`, `FormLabel`, `FormControl`, `FormDescription` o `FormMessage` se renderizan fuera de un `FormField` **y** un `FormItem` (el contexto de cada uno es `null`).
- **Solución:** poner los subcomponentes dentro del `render` de `FormField` y dentro de un `FormItem`:

  ```tsx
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
  ```

- **Caso especial (fuera de `Form`):** si además no hay `<Form {...form}>` en el árbol, el primer error que aparece **no** es el del paquete. `useFormField` llama `useFormContext()` y desestructura `getFieldState` antes de la comprobación de contexto (`form.tsx:44-47`). `useFormContext` devuelve `null` fuera de `Form` (react-hook-form), así que aparece un `TypeError` de desestructuración. Solución: envolver el formulario con `<Form {...form}>`.

### A3. `Brand id inválido "<id>": usar kebab-case minúsculas`

- **Origen:** `src/theme/brand.ts:23` (`createBrand`).
- **Cuándo ocurre:** `createBrand({ id })` con un id que no cumple `^[a-z][a-z0-9-]*$` (`brand.ts:18`). Ejemplos inválidos: `Ocean`, `mi_marca`, `1marca`, `ocean ` (con espacio).
- **Solución:** usar kebab-case minúsculas que empiece con letra, p. ej. `ocean`, `ocean-2`. Este error ocurre al cargar el módulo (`createBrand` se llama al nivel de módulo), así que la app no arranca.

### A4. `Brand name no puede estar vacío`

- **Origen:** `src/theme/brand.ts:25`.
- **Cuándo ocurre:** `createBrand({ name })` con un nombre vacío o sólo con espacios (`name.trim() === ''`).
- **Solución:** poner un nombre visible no vacío. Igual que A3, ocurre al cargar el módulo.

### A5. `Valor de token inválido en la marca "<id>": <valor>`

- **Origen:** `src/theme/css.ts:32`, dentro de `brandToCss` (`assertSafe`, `css.ts:24-34`).
- **Cuándo ocurre:** algún valor de `light`, `dark` o `base` contiene `{`, `}`, `;`, `<` o `>` (`SAFE_VALUE = /^[^{};<>]*$/`, `css.ts:7`). Ejemplo: `primary: 'oklch(0.5 0.1 240); --x: 1'`.
- **Dónde se propaga:** `ThemeProvider` llama `brandToCss` en un efecto de layout (`theme-provider.tsx`). El paquete no tiene error boundary propio: el error sube por el árbol de React y puede desmontar la aplicación.
- **Solución:** quitar esos caracteres. Para una lista de fuentes, usar comas y comillas, no `;`. Si el valor viene de un origen no confiable (una configuración remota), validarlo antes de `createBrand`.

### A5b. Errores de i18n y marca desde configuración

`BrandConfigError`, `Brand "..." inválida: URL no permitida` y los síntomas de claves sin traducir están en [i18n-marca.md, sección 10](./i18n-marca.md#10-troubleshooting).

### A6. Errores de `throw` en scripts de build (no runtime)

- `scripts/check-bundle-size.mjs:98, 106, 182` (`bundle-budget.json` mal formado, o un argumento desconocido). Son del build del paquete, no del consumidor.

## B. Errores que no emite el paquete pero aparecen al consumirlo

Estos no están en `src/`. Se listan porque el síntoma es habitual.

- **Fallo de instalación (HTTP 401, 403 o 404 contra el registry).** Falta el mapeo del scope `@josepanz` o el token no tiene `read:packages`. Revisar [implementacion.md §1](./implementacion.md#1-configurar-el-registro-privado-npmrc). El token no se escribe en el `.npmrc` del proyecto.
- **Peer dependencies no instaladas.** pnpm avisa si faltan `react`, `react-dom`, `react-hook-form` o `@tanstack/react-table` en las versiones del rango. Instalarlos según [implementacion.md §2](./implementacion.md#2-instalar-el-paquete-con-el-alias).
- **Error de Node al cargar el paquete desde CommonJS** (`require()` de un módulo ESM). El paquete es sólo ESM (`package.json` `"type": "module"`). Usar `import` o migrar el consumidor a ESM.
- **Aviso de versión de Node.** El paquete declara `engines.node >=24`. Usar Node 24 o superior.
- **Error al importar `@konnectere/ui/styles.css` o `/theme.css`** (no resuelto): el paquete no está instalado con el alias, o el bundler no soporta el campo `exports`. Verificar `pnpm ls @konnectere/ui`.

## C. Síntomas sin error

### C1. Un icono aparece como un signo de ayuda

- **Causa (código):** `Icon` resuelve la clave con `getIcon`. Si no existe, renderiza `CircleHelp` sin avisar (`src/icons/icon.tsx:18-19`).
- **Causas habituales:** la clave no está registrada (`registerIcons`) o está mal escrita; o se registró **después** del primer render (`Icon` resuelve en cada render, así que el icono aparece en el siguiente).
- **Solución:** llamar `registerIcons({ ... })` en el arranque de la app, antes de montar el árbol. Las claves se normalizan (`Brand-Star` = `brand-star`). Para ver lo que hay registrado, `listIcons()`.

### C2. Un `toast` no aparece

- **Causa:** no hay `<Toaster />` montado. `toast` es la función de Sonner: sin `Toaster` no hay contenedor.
- **Solución:** montar `Toaster` una sola vez en la raíz (ver [implementacion.md §4](./implementacion.md#4-themeprovider-en-la-raíz)).

### C3. Los componentes no tienen estilos o cambian mal de color

- **Opción A (`styles.css`):** falta `import '@konnectere/ui/styles.css'` en el punto de entrada.
- **Opción B (Tailwind 4):** `@source` no apunta al `dist` del paquete, así que Tailwind no genera las clases de los componentes. La ruta es relativa al archivo CSS. Otra causa: `@import '@konnectere/ui/theme.css'` antes de `@import 'tailwindcss'`. Ver [implementacion.md §3](./implementacion.md#3-importar-los-estilos).
- **Tokens sin efecto:** el valor de `--knx-*` lo pisa otro CSS de la app con mayor especificidad, o el `<html>` no tiene la clase `light`/`dark`/atributo esperado (ver C4 y C5).
- **Bordes o tipografía de `body` distintos** con Opción B: `theme.css` no incluye `base.css` (limitación 13 en [referencia.md](./referencia.md#limitaciones-conocidas)).

### C4. El modo oscuro no se activa

- **Causa:** el modo lo define la clase `.dark` en `<html>`, que pone `ThemeProvider`. Si no hay `ThemeProvider`, sólo aplica `prefers-color-scheme`. Si hay clase `light`, el modo oscuro automático se desactiva (`theme.css`: `:root:not(.light)`).
- **Solución:** montar `ThemeProvider` o poner `dark` en `<html>` a mano.

### C5. La marca no cambia (o cambia al recargar y no al elegirla)

- **Persistencia:** la marca y el modo guardados en `localStorage` (claves `knx:ui:brand` y `knx:ui:mode`, o `<storageKey>:brand` y `<storageKey>:mode`) **tienen prioridad** sobre las props iniciales (`src/theme/theme-provider.tsx:89-95`). Para restablecer, borrar esas claves o usar `disablePersistence`.
- **Cambio de la prop `brand` después del montaje:** se aplica y se persiste (limitación 4, corregida). La persistida tiene prioridad sólo al montar.
- **Marca por CSS sin JS:** el atributo `data-knx-brand` tiene que estar en `<html>` (`src/theme/css.ts:5`). Sin él, la marca no aplica.
- **`setBrand` con un id desconocido:** se ignora sin error (`theme-provider.tsx`, `setBrand`). Verificar que el id esté en `brands`.

### C6. Un ítem de navegación no aparece en `Sidebar`

- **Causas en el código:**
  - `canSee` devuelve `false` para el ítem (o para su padre, si el padre queda sin hijos visibles, se oculta el grupo; `src/components/layout/nav.ts:18-39`).
  - El ítem está a **tres o más niveles** de profundidad: `prepareNavItems` lo conserva, pero `Sidebar` sólo renderiza dos niveles y emite un `console.warn` (limitación 1).
- **Orden:** los ítems sin `order` van al final, en el orden original (`nav.ts:26-37`). Un `order` menor sube.

### C7. Un `Button` con `asChild` parece no deshabilitarse con `loading` o `disabled`

- **Causa:** un enlace no tiene `disabled` nativo. `Button` aplica `aria-disabled`, `tabIndex=-1`, estilos y cancela el clic (limitación 2, corregida).
- **Solución:** si se ve activo, revisar que la versión de `@konnectere/ui` incluya el arreglo.

### C8. Un diálogo de confirmación no cierra tras confirmar

- **Causa:** `onConfirm` lanzó o rechazó. El diálogo queda abierto, los botones se reactivan y el error va a `onError` (limitación 3).
- **Solución:** pasar `onError` y mostrar un `toast.error` o un estado de error.

### C9. La búsqueda o la paginación de `DataTable` no responden

- **Causa:** pasaste `searchValue`, `pagination`, `sorting` o `rowSelection` (controlados) sin el `onChange` correspondiente. `useControllable` usa el valor controlado y el cambio no llega a ningún estado (`src/components/data-table/data-table.tsx:130-131`). Limitación 5.
- **Solución:** pasar también `onSearchChange`, `onPaginationChange`, `onSortingChange` o `onRowSelectionChange`, o no controlar esa parte.

### C10. `DataTable` muestra un mensaje de error genérico

- **Causa:** `error` no es `string`. Con un nodo, `ErrorState` usa su texto por defecto (`data-table-parts.tsx:238`). Limitación 6.
- **Solución:** pasar `error` como `string` para la descripción.

### C11. En paginación de servidor, el total o el número de páginas es incorrecto

- **Causa:** falta `rowCount`. Sin él, el resumen y el número de páginas usan las filas recibidas (`data-table-parts.tsx:302`).
- **Solución:** pasar `rowCount` con el total del servidor, junto con `manualPagination`.

### C12. El contador de "seleccionadas" incluye filas de otras páginas

- **Causa:** `selectedCount` suma todas las filas con `true` en `rowSelection` (`data-table.tsx:239`). Limitación 7.
- **Solución:** filtrar la selección por página en la aplicación si hace falta el conteo de la página visible.

### C13. Los tooltips tardan lo mismo cada vez que se pasa el mouse de uno a otro

- **Causa:** cada `Tooltip` crea su propio provider (`src/components/ui/tooltip.tsx:12-16`), así que no hay "saltar" el retardo entre tooltips. Limitación 11.

### C14. Las fechas aparecen con un día de diferencia

- **Causa (JS, no del paquete):** convertir a texto con `toISOString()` usa UTC; en zonas al este de UTC una fecha a medianoche local cae en el día anterior en UTC. El formateador por defecto de `DatePicker` usa `Intl` y es correcto en la zona local.
- **Solución:** si pasás `formatDate`, formateá con `getFullYear`, `getMonth` y `getDate` (ver [referencia.md §6.9](./referencia.md#69-datepicker-y-calendar)).

### C15. Un `CommandPalette` no selecciona el ítem esperado

- **Causa probable (no verificada en ejecución):** `CommandPalette` usa el `label` como `value` de `cmdk` (`src/components/layout/command-palette.tsx:75`). Dos ítems con el mismo texto se confunden. Limitación 15.
- **Solución:** labels únicos dentro de la lista, o diferenciarlos con `keywords`.

### C16. `useFormField` o `FormMessage` no muestran el error

- **Causa:** el campo no tiene `rules` ni `resolver` (el paquete no valida por sí mismo), o el error está en otro `name`. `FormMessage` sólo muestra `error.message` del campo del `FormField` que lo contiene (`src/components/form/form.tsx:107-122`).
- **Solución:** agregar `rules` o un `resolver` de `@hookform/resolvers` (por ejemplo con zod) en `useForm`.

## Dónde buscar más

- Props y defaults de cada componente: [referencia.md](./referencia.md).
- Limitaciones documentadas con su fuente: [referencia.md §Limitaciones conocidas](./referencia.md#limitaciones-conocidas).
