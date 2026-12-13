import type { ReactNode } from 'react';
import type { BaseTokens, ColorTokens } from './tokens';

/** Identidad visual intercambiable: nombre, logo y overrides parciales de tokens. */
export interface Brand {
  id: string;
  name: string;
  /** Logo como nodo React o como URL (también `data:`). */
  logo?: ReactNode | string;
  /** Título de la pestaña (`document.title`) al aplicar la marca con `applyBrand`. */
  title?: string;
  /** URL del logo para modo oscuro (si difiere de `logo`). */
  logoDarkUrl?: string;
  /** URL del favicon, aplicada por `applyBrand`. */
  faviconUrl?: string;
  /** URL de una hoja de estilos con la tipografía de la marca, cargada por `applyBrand`. */
  fontCssUrl?: string;
  /** Overrides de color para modo claro. */
  light?: ColorTokens;
  /** Overrides de color para modo oscuro. */
  dark?: ColorTokens;
  /** Overrides no cromáticos (radio, tipografía, sombras, layout), válidos en ambos modos. */
  base?: BaseTokens;
}

const ID_PATTERN = /^[a-z][a-z0-9-]*$/;

/** Crea y valida una marca. `id` en kebab-case minúsculas. */
export function createBrand(brand: Brand): Brand {
  if (!ID_PATTERN.test(brand.id)) {
    throw new Error(`Brand id inválido "${brand.id}": usar kebab-case minúsculas`);
  }
  if (brand.name.trim() === '') throw new Error('Brand name no puede estar vacío');
  return { ...brand };
}
