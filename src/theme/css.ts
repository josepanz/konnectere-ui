import type { Brand } from './brand';
import { baseVar, colorVar, type BaseTokenName, type ColorTokenName } from './tokens';

/** Atributo del `<html>` que selecciona la marca activa. */
export const BRAND_ATTRIBUTE = 'data-knx-brand';

const SAFE_VALUE = /^[^{};<>]*$/;

function declarations(
  colors: Brand['light'],
  base: Brand['base'] | undefined,
  indent: string,
): string {
  const lines: string[] = [];
  for (const [name, value] of Object.entries(colors ?? {})) {
    if (value !== undefined) lines.push(`${indent}${colorVar(name as ColorTokenName)}: ${value};`);
  }
  for (const [name, value] of Object.entries(base ?? {})) {
    if (value !== undefined) lines.push(`${indent}${baseVar(name as BaseTokenName)}: ${value};`);
  }
  return lines.join('\n');
}

function assertSafe(brand: Brand): void {
  const values = [
    ...Object.values(brand.light ?? {}),
    ...Object.values(brand.dark ?? {}),
    ...Object.values(brand.base ?? {}),
  ];
  for (const value of values) {
    if (typeof value === 'string' && !SAFE_VALUE.test(value)) {
      throw new Error(`Valor de token inválido en la marca "${brand.id}": ${value}`);
    }
  }
}

/**
 * Genera el CSS de una marca (sólo overrides). Funciona sin JS: basta con
 * `<html data-knx-brand="<id>">` y, opcionalmente, la clase `light`/`dark`.
 */
export function brandToCss(brand: Brand): string {
  assertSafe(brand);
  const root = `:root[${BRAND_ATTRIBUTE}="${brand.id}"]`;
  const blocks: string[] = [];
  const base = declarations(undefined, brand.base, '  ');
  if (base) blocks.push(`${root} {\n${base}\n}`);
  const light = declarations(brand.light, undefined, '  ');
  if (light) {
    blocks.push(`${root}.light {\n${light}\n}`);
    const nested = declarations(brand.light, undefined, '    ');
    blocks.push(
      `@media (prefers-color-scheme: light) {\n  ${root}:not(.dark) {\n${nested}\n  }\n}`,
    );
  }
  const dark = declarations(brand.dark, undefined, '  ');
  if (dark) {
    blocks.push(`${root}.dark {\n${dark}\n}`);
    const nested = declarations(brand.dark, undefined, '    ');
    blocks.push(
      `@media (prefers-color-scheme: dark) {\n  ${root}:not(.light) {\n${nested}\n  }\n}`,
    );
  }
  return blocks.length > 0 ? `${blocks.join('\n\n')}\n` : '';
}
