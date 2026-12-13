// Utilidades
export { cn } from './lib/cn';
export { useDebounce } from './hooks/use-debounce';
export { useDisclosure, type Disclosure } from './hooks/use-disclosure';
export { useMediaQuery } from './hooks/use-media-query';

// Tema y marcas
export { createBrand, type Brand } from './theme/brand';
export { brands, defaultBrand, emeraldBrand, slateCorporateBrand } from './theme/brands';
export { BRAND_ATTRIBUTE, brandToCss } from './theme/css';
export { BrandConfigError, brandFromConfig } from './theme/brand-config';
export { BRAND_STYLE_ATTRIBUTE, applyBrand } from './theme/apply-brand';
export {
  ThemeProvider,
  useTheme,
  type ResolvedMode,
  type ThemeContextValue,
  type ThemeMode,
  type ThemeProviderProps,
} from './theme/theme-provider';
export {
  BASE_TOKENS,
  COLOR_TOKENS,
  type BaseTokenName,
  type BaseTokens,
  type ColorTokenName,
  type ColorTokens,
} from './theme/tokens';

// i18n
export * from './i18n';

// Iconos
export { Icon, type IconProps } from './icons/icon';
export {
  getIcon,
  hasIcon,
  listIcons,
  registerIcons,
  resetIcons,
  type DefaultIconName,
  type IconComponent,
  type IconName,
} from './icons/registry';

// Componentes
export * from './components/ui';
export * from './components/form';
export * from './components/data-table';
export * from './components/layout';
