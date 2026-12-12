import type { Preview } from '@storybook/react-vite';
import { useEffect } from 'react';
import { brands } from '../src/theme/brands';
import { ThemeProvider, useTheme, type ThemeMode } from '../src/theme/theme-provider';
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
  },
  initialGlobals: { brand: 'default', mode: 'light' },
  decorators: [
    (Story, context) => (
      <ThemeProvider disablePersistence storageKey="knx:storybook">
        <GlobalsSync
          brand={String(context.globals['brand'] ?? 'default')}
          mode={(context.globals['mode'] ?? 'light') as ThemeMode}
        />
        <div className="bg-background p-4 text-foreground">
          <Story />
        </div>
      </ThemeProvider>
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
