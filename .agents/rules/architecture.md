<!-- konnectere:keep -->

# Arquitectura

- Polyrepo: este repo se integra por paquete npm versionado (`@josepanz/konnectere-ui`, alias `@konnectere/ui`).
- Capas: `@konnectere/ui` <- MFE <- shell. Un MFE nunca importa de otro MFE; la UI sale de aquí.
- La UI es agnóstica del dominio y del router: recibe datos y callbacks por props.
- Tema: tokens CSS `--knx-*` + `ThemeProvider` (marca y modo). `NavItem.icon` del contrato es una clave del registro de iconos (`registerIcons`).
- Estructura: `src/theme` (tokens, marcas), `src/icons`, `src/components/{ui,form,data-table,layout}`, `src/hooks`, `src/styles`.
