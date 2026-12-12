/** Tokens de color semánticos. Cada uno se expone como `--knx-color-<nombre>`. */
export const COLOR_TOKENS = [
  'background',
  'foreground',
  'card',
  'card-foreground',
  'popover',
  'popover-foreground',
  'primary',
  'primary-foreground',
  'secondary',
  'secondary-foreground',
  'muted',
  'muted-foreground',
  'accent',
  'accent-foreground',
  'destructive',
  'destructive-foreground',
  'success',
  'success-foreground',
  'warning',
  'warning-foreground',
  'info',
  'info-foreground',
  'border',
  'input',
  'ring',
  'sidebar',
  'sidebar-foreground',
  'sidebar-accent',
  'sidebar-accent-foreground',
  'sidebar-border',
] as const;

/** Tokens no cromáticos (radios, tipografía, sombras, layout). Se exponen como `--knx-<nombre>`. */
export const BASE_TOKENS = [
  'radius',
  'font-sans',
  'font-mono',
  'shadow-sm',
  'shadow-md',
  'shadow-lg',
  'layout-sidebar-width',
  'layout-sidebar-collapsed-width',
  'layout-header-height',
  'layout-content-max-width',
] as const;

export type ColorTokenName = (typeof COLOR_TOKENS)[number];
export type BaseTokenName = (typeof BASE_TOKENS)[number];

/** Valores CSS por nombre de token de color (sin prefijo). */
export type ColorTokens = Partial<Record<ColorTokenName, string>>;
/** Valores CSS por nombre de token base (sin prefijo). */
export type BaseTokens = Partial<Record<BaseTokenName, string>>;

/** Nombre de la variable CSS de un token de color. */
export function colorVar(name: ColorTokenName): string {
  return `--knx-color-${name}`;
}

/** Nombre de la variable CSS de un token base. */
export function baseVar(name: BaseTokenName): string {
  return `--knx-${name}`;
}
