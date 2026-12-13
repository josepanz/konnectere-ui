# Guía de `@konnectere/ui`

Documentación técnica del design system de konnectere: componentes React 19 con Tailwind 4, tema por marcas y tokens CSS, para usar desde el shell y los micro frontends (MFE) del ecosistema.

- **Paquete:** `@josepanz/konnectere-ui`, versión **1.1.0** (según `package.json` del repo `konnectere-ui`).
- **Alias de importación en el código:** `@konnectere/ui`, mediante `npm:@josepanz/konnectere-ui@^1.1.0`.
- **Peers:** `react` y `react-dom` (19.2), `react-hook-form` (7.60) y `@tanstack/react-table` (9.3).
- **Idioma:** la UI está en español por defecto (voseo rioplatense en algunos textos) y trae `en`; ver [i18n-marca.md](./i18n-marca.md).

## Archivos de esta guía

| Archivo                                    | Para qué sirve                                                                                                                                                                                           | Cuándo leerlo                                             |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| [README.md](./README.md)                   | Este índice: versión, archivos y orden de lectura.                                                                                                                                                       | Primero.                                                  |
| [implementacion.md](./implementacion.md)   | Instalación desde GitHub Packages con el alias, `.npmrc`, importación de estilos, `ThemeProvider` en la raíz y un caso completo (`AppShell`, formulario y tabla).                                        | Al empezar un proyecto nuevo.                             |
| [i18n-marca.md](./i18n-marca.md)           | API de i18n (`I18nProvider`, `useT`, `useI18n`, `defineMessages`, `LocaleSwitcher`), textos del namespace `ui`, overrides y marca desde config (`brandFromConfig`, `applyBrand`).                        | Al traducir un MFE o cargar la marca desde configuración. |
| [referencia.md](./referencia.md)           | Cada export público de `src/index.ts`: cuándo usarlo, dónde (shell, MFE o BFF), tabla de props con tipo, default y fuente, y un ejemplo compilado. Incluye tokens, theming y las limitaciones conocidas. | Al usar un componente o revisar una prop.                 |
| [troubleshooting.md](./troubleshooting.md) | Errores que lanza el código del paquete (texto exacto, causa y solución) y síntomas silenciosos frecuentes.                                                                                              | Cuando algo no funciona.                                  |

## Orden de lectura sugerido

1. **implementacion.md §0-§3**: requisitos, registro, alias y estilos.
2. **implementacion.md §4**: `ThemeProvider` en la raíz.
3. **referencia.md §2**: tema, marcas y tokens (incluye el diagrama de flujo del theming).
4. **referencia.md §5-§11**: componentes, por familia, según lo que necesites.
5. **referencia.md, Limitaciones conocidas**: antes de depender de un comportamiento borde.
6. **troubleshooting.md** cuando aparezca un error.

## Cómo está hecha la documentación

- **Fuente única: el código.** Cada prop, opción, export y error tiene una ruta relativa al repo `konnectere-ui` y un rango de líneas aproximado. Los tests (`*.test.tsx`) y las stories (`*.stories.tsx`) se usaron como guía de uso real.
- **Ejemplos compilados.** Los bloques de código son archivos completos con sus imports. Se compilaron con `tsc` contra el `src/index.ts` del worktree de la rama `docs/guia-completa`. Sin errores. La sección [Verificación](./referencia.md#verificación) de la referencia detalla qué se verificó y qué no (no se ejecutaron tests ni el build).
- **Limitaciones explícitas.** Lo que el código no deja claro, o hace de forma que sorprende, se documenta en [referencia.md, Limitaciones conocidas](./referencia.md#limitaciones-conocidas) con su fuente, en lugar de suponer un comportamiento.

## Mantenimiento

Al cambiar la API pública (`src/index.ts`, `src/components/**`, `src/theme/**`) o la versión de `package.json`, actualizar:

- la versión en este índice y en `implementacion.md` (alias de instalación);
- las tablas de props y las fuentes de `referencia.md`;
- los errores de `troubleshooting.md` si cambió un `throw`.
