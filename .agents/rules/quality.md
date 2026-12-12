<!-- konnectere:keep -->

# Calidad

Definition of Done de todo cambio:

1. `pnpm lint` y `pnpm typecheck` sin errores.
2. `pnpm test` en verde con cobertura >= 80% de líneas en `src/components`; tests por rol de accesibilidad.
3. `pnpm build` (incluye `.d.ts`, CSS y presupuesto de bundle) y `pnpm build-storybook` en verde.
4. Story nueva o actualizada por cada componente tocado.
5. `node scripts/check-forbidden.mjs` sin coincidencias.
6. Commits convencionales; PR con descripción y checklist.

Los tests no dependen de red ni de servicios externos.
