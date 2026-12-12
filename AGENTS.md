<!-- konnectere:keep -->

# AGENTS.md — konnectere-ui

Design system del ecosistema **Konnectere** (React 19 + Tailwind 4 + Radix). Es una librería, no una app: la consumen
`konnectere-shell` y los MFEs con el alias `@konnectere/ui`. Este archivo es el punto de entrada para cualquier agente.
Las reglas detalladas viven en `.agents/`.

## Antes de tocar código

1. Leer `.agents/rules/*.md`, en especial `ui-library.md`.
2. Trabajar en una rama `feature/*` o `bugfix/*` desde `develop`.
3. Si el cambio altera la API pública, tratarlo como cambio de contrato (semver) y anotarlo en el PR.

## Reglas no negociables

- TypeScript estricto, ESM, nunca `any` (usar `unknown` + narrowing).
- **Accesibilidad**: teclado, roles ARIA, nombres accesibles; tests por rol.
- **Tokens obligatorios**: nada de colores hardcodeados; sólo utilidades semánticas y variables `--knx-*`.
- **API estable**: lo exportado desde `src/index.ts` sigue semver; breaking change = `feat!`.
- pnpm únicamente. Node >= 24.
- Identificadores en inglés; documentación y textos de UI en español.
- Sin secretos, hosts ni credenciales reales en el repositorio.
- Conventional Commits, sin trailers de coautoría.
- Definition of Done: `pnpm lint`, `pnpm typecheck`, `pnpm test` (cobertura >= 80% en `src/components`), `pnpm build`
  y `pnpm build-storybook` en verde.

## Mapa de `.agents/`

| Carpeta     | Contenido                                                                  |
| ----------- | -------------------------------------------------------------------------- |
| `rules/`    | Reglas permanentes del repo (incluye `ui-library.md`)                      |
| `agents/`   | Roles especializados (code-reviewer, test-writer, refactor-safe, explorer) |
| `commands/` | Flujos reutilizables (branch, commit, check)                               |
| `skills/`   | Procedimientos OpenSpec (propose, apply, archive)                          |

Fuente canónica de reglas del ecosistema: `konnectere-platform/docs/agents/RULES.md`.
