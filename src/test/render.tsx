import { render, type RenderOptions, type RenderResult } from '@testing-library/react';
import type { ReactElement } from 'react';
import { ThemeProvider } from '../theme/theme-provider';

/** Render envuelto en `ThemeProvider` (sin persistencia). */
export function renderWithTheme(ui: ReactElement, options?: RenderOptions): RenderResult {
  return render(ui, {
    wrapper: ({ children }) => <ThemeProvider disablePersistence>{children}</ThemeProvider>,
    ...options,
  });
}
