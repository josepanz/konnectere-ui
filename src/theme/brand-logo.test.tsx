import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BrandLogo } from '../components/layout/brand-logo';
import { brandFromConfig } from './brand-config';
import { ThemeProvider } from './theme-provider';

describe('BrandLogo con logoDarkUrl', () => {
  const brand = brandFromConfig({
    id: 'acme',
    name: 'Acme',
    logoUrl: 'https://x.test/light.svg',
    logoDarkUrl: 'https://x.test/dark.svg',
  });

  it.each([
    ['light', 'https://x.test/light.svg'],
    ['dark', 'https://x.test/dark.svg'],
  ] as const)('en modo %s usa el logo correspondiente', (mode, src) => {
    render(
      <ThemeProvider disablePersistence brand={brand} brands={[brand]} mode={mode}>
        <BrandLogo showName={false} />
      </ThemeProvider>,
    );
    expect(screen.getByRole('img', { name: 'Acme' })).toHaveAttribute('src', src);
  });
});
