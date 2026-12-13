import type { Preview } from '@storybook/react-vite';
import { useEffect } from 'react';
import { brands } from '../src/theme/brands';
import { ThemeProvider, useTheme, type ThemeMode } from '../src/theme/theme-provider';
import { I18nProvider } from '../src/i18n';
import '../src/styles/styles.css';

/** Sincroniza los globals de la toolbar con el ThemeProvider. */
function GlobalsSync({ brand, mode }: { brand: string; mode: ThemeMode }) {
  const theme = useTheme();
  useEffect(() => theme.setBrand(brand), [brand]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => theme.setMode(mode), [mode]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

const preview: Preview = {
  globalTypes: {
    brand: {
      description: 'Marca activa',
      toolbar: {
        title: 'Marca',
        icon: 'paintbrush',
        items: brands.map((brand) => ({ value: brand.id, title: brand.name })),
        dynamicTitle: true,
      },
    },
    mode: {
      description: 'Modo de color',
      toolbar: {
        title: 'Modo',
        icon: 'mirror',
        items: [
          { value: 'light', title: 'Claro' },
          { value: 'dark', title: 'Oscuro' },
          { value: 'system', title: 'Sistema' },
        ],
        dynamicTitle: true,
      },
    },
    locale: {
      description: 'Idioma',
      toolbar: {
        title: 'Idioma',
        icon: 'globe',
        items: [
          { value: 'es', title: 'Español' },
          { value: 'en', title: 'English' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { brand: 'default', mode: 'light', locale: 'es' },
  decorators: [
    (Story, context) => (
      <I18nProvider disablePersistence locale={String(context.globals['locale'] ?? 'es')}>
        <ThemeProvider disablePersistence storageKey="knx:storybook">
          <GlobalsSync
            brand={String(context.globals['brand'] ?? 'default')}
            mode={(context.globals['mode'] ?? 'light') as ThemeMode}
          />
          <div className="bg-background p-4 text-foreground">
            <Story />
          </div>
        </ThemeProvider>
      </I18nProvider>
    ),
  ],
  parameters: {
    layout: 'fullscreen',
    controls: { matchers: { color: /(background|color)$/i, date: /Date$/i } },
    a11y: { test: 'todo' },
  },
  tags: ['autodocs'],
};

export default preview;
