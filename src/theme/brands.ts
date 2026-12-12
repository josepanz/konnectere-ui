import { createBrand } from './brand';

function logo(initial: string, color: string): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="${color}"/>` +
    `<text x="16" y="22" font-family="sans-serif" font-size="18" font-weight="700" text-anchor="middle" fill="white">${initial}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/** Marca neutra índigo: usa los valores por defecto de `theme.css`. */
export const defaultBrand = createBrand({
  id: 'default',
  name: 'Predeterminada',
  logo: logo('K', '#4f46e5'),
});

/** Marca verde esmeralda. */
export const emeraldBrand = createBrand({
  id: 'emerald',
  name: 'Esmeralda',
  logo: logo('E', '#059669'),
  light: {
    primary: 'oklch(0.596 0.145 163.2)',
    'primary-foreground': 'oklch(0.985 0.01 165)',
    ring: 'oklch(0.596 0.145 163.2)',
    accent: 'oklch(0.962 0.044 156.7)',
    'accent-foreground': 'oklch(0.393 0.095 152.5)',
    sidebar: 'oklch(0.982 0.018 155.8)',
    'sidebar-accent': 'oklch(0.962 0.044 156.7)',
    'sidebar-accent-foreground': 'oklch(0.393 0.095 152.5)',
  },
  dark: {
    primary: 'oklch(0.696 0.17 162.5)',
    'primary-foreground': 'oklch(0.262 0.051 172.6)',
    ring: 'oklch(0.696 0.17 162.5)',
    accent: 'oklch(0.3 0.05 160)',
    'accent-foreground': 'oklch(0.962 0.044 156.7)',
    sidebar: 'oklch(0.2 0.025 165)',
    'sidebar-accent': 'oklch(0.3 0.05 160)',
    'sidebar-accent-foreground': 'oklch(0.962 0.044 156.7)',
  },
  base: { radius: '0.75rem' },
});

/** Marca corporativa sobria en tonos pizarra, con radios pequeños. */
export const slateCorporateBrand = createBrand({
  id: 'slate-corporate',
  name: 'Pizarra corporativa',
  logo: logo('S', '#334155'),
  light: {
    primary: 'oklch(0.372 0.044 257.3)',
    'primary-foreground': 'oklch(0.984 0.003 247.9)',
    ring: 'oklch(0.554 0.046 257.4)',
    accent: 'oklch(0.968 0.007 247.9)',
    'accent-foreground': 'oklch(0.279 0.041 260)',
    sidebar: 'oklch(0.279 0.041 260)',
    'sidebar-foreground': 'oklch(0.968 0.007 247.9)',
    'sidebar-accent': 'oklch(0.372 0.044 257.3)',
    'sidebar-accent-foreground': 'oklch(0.984 0.003 247.9)',
    'sidebar-border': 'oklch(0.372 0.044 257.3)',
  },
  dark: {
    primary: 'oklch(0.869 0.022 252.9)',
    'primary-foreground': 'oklch(0.208 0.042 265.8)',
    ring: 'oklch(0.704 0.04 256.8)',
    sidebar: 'oklch(0.208 0.042 265.8)',
    'sidebar-accent': 'oklch(0.279 0.041 260)',
    'sidebar-accent-foreground': 'oklch(0.984 0.003 247.9)',
  },
  base: { radius: '0.25rem', 'font-sans': 'ui-sans-serif, system-ui, "Segoe UI", sans-serif' },
});

/** Marcas de ejemplo incluidas. */
export const brands = [defaultBrand, emeraldBrand, slateCorporateBrand] as const;
