import { act, render, renderHook, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createBrand } from './brand';
import { brands, emeraldBrand } from './brands';
import { brandToCss } from './css';
import { ThemeProvider, useTheme } from './theme-provider';
import { BASE_TOKENS, COLOR_TOKENS } from './tokens';

describe('createBrand', () => {
  it('valida id y nombre', () => {
    expect(() => createBrand({ id: 'Bad Id', name: 'x' })).toThrow(/id inválido/);
    expect(() => createBrand({ id: 'ok', name: ' ' })).toThrow(/name/);
    expect(createBrand({ id: 'ok-1', name: 'Ok' }).id).toBe('ok-1');
  });
});

describe('brandToCss', () => {
  it('genera bloques claro/oscuro y base', () => {
    const css = brandToCss(emeraldBrand);
    expect(css).toContain(':root[data-knx-brand="emerald"].light');
    expect(css).toContain(':root[data-knx-brand="emerald"].dark');
    expect(css).toContain('prefers-color-scheme: dark');
    expect(css).toContain('--knx-color-primary:');
    expect(css).toContain('--knx-radius: 0.75rem;');
  });
  it('la marca por defecto no genera overrides', () => {
    expect(brandToCss(brands[0])).toBe('');
  });
  it('rechaza valores que inyectan CSS', () => {
    const evil = createBrand({
      id: 'evil',
      name: 'Evil',
      light: { primary: 'red; } body { x: y' },
    });
    expect(() => brandToCss(evil)).toThrow(/inválido/);
  });
});

describe('theme.css', () => {
  const css = readFileSync(resolve(import.meta.dirname, '../styles/theme.css'), 'utf8');
  it('define todos los tokens declarados', () => {
    for (const name of COLOR_TOKENS) expect(css).toContain(`--knx-color-${name}:`);
    for (const name of BASE_TOKENS) {
      expect(css).toContain(`--knx-${name}:`);
    }
  });
});

function Probe() {
  const { brand, mode, resolvedMode, setBrand, setMode, toggleMode } = useTheme();
  return (
    <div>
      <span data-testid="state">{`${brand.id}|${mode}|${resolvedMode}`}</span>
      <button onClick={() => setBrand('emerald')}>brand</button>
      <button onClick={() => setBrand('nope')}>bad</button>
      <button onClick={() => setMode('dark')}>dark</button>
      <button onClick={toggleMode}>toggle</button>
    </div>
  );
}

describe('ThemeProvider', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.className = '';
    document.documentElement.removeAttribute('data-knx-brand');
  });
  afterEach(() => document.getElementById('knx-brand-style')?.remove());

  it('aplica cambios posteriores de las props brand y mode', () => {
    const { rerender } = render(
      <ThemeProvider mode="light" disablePersistence>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('state')).toHaveTextContent('default|light|light');
    rerender(
      <ThemeProvider brand={emeraldBrand} mode="dark" disablePersistence>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('state')).toHaveTextContent('emerald|dark|dark');
    expect(document.documentElement).toHaveAttribute('data-knx-brand', 'emerald');
    expect(document.documentElement).toHaveClass('dark');
  });

  it('aplica marca y modo al <html> e inyecta el <style>', () => {
    render(
      <ThemeProvider mode="light">
        <Probe />
      </ThemeProvider>,
    );
    expect(document.documentElement).toHaveAttribute('data-knx-brand', 'default');
    expect(document.documentElement).toHaveClass('light');
    expect(document.getElementById('knx-brand-style')?.textContent).toContain('emerald');
  });

  it('cambia y persiste marca y modo', () => {
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    act(() => screen.getByText('brand').click());
    act(() => screen.getByText('dark').click());
    expect(screen.getByTestId('state')).toHaveTextContent('emerald|dark|dark');
    expect(document.documentElement).toHaveClass('dark');
    expect(window.localStorage.getItem('knx:ui:brand')).toBe('emerald');
    expect(window.localStorage.getItem('knx:ui:mode')).toBe('dark');
    act(() => screen.getByText('toggle').click());
    expect(screen.getByTestId('state')).toHaveTextContent('emerald|light|light');
  });

  it('ignora marcas desconocidas y restaura lo persistido', () => {
    window.localStorage.setItem('knx:ui:brand', 'slate-corporate');
    window.localStorage.setItem('knx:ui:mode', 'dark');
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('state')).toHaveTextContent('slate-corporate|dark|dark');
    act(() => screen.getByText('bad').click());
    expect(screen.getByTestId('state')).toHaveTextContent('slate-corporate');
  });

  it('useTheme falla fuera del provider', () => {
    expect(() => renderHook(() => useTheme())).toThrow(/ThemeProvider/);
  });
});
