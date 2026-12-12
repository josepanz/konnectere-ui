import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Icon } from './icon';
import { getIcon, hasIcon, listIcons, registerIcons, resetIcons } from './registry';

afterEach(() => resetIcons());

describe('registro de iconos', () => {
  it('trae un set por defecto en kebab-case', () => {
    expect(hasIcon('users')).toBe(true);
    expect(listIcons()).toContain('log-out');
    expect(listIcons().every((key) => /^[a-z0-9-]+$/.test(key))).toBe(true);
  });
  it('normaliza claves al registrar y resolver', () => {
    registerIcons({ MyCustomIcon: () => <svg data-testid="custom" /> });
    expect(hasIcon('my-custom-icon')).toBe(true);
    expect(getIcon('MyCustomIcon')).toBeDefined();
  });
  it('Icon usa fallback si la clave no existe y es decorativo por defecto', () => {
    const { container } = render(<Icon name="no-existe" />);
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
  it('Icon con label expone role img', () => {
    render(<Icon name="users" label="Usuarios" />);
    expect(screen.getByRole('img', { name: 'Usuarios' })).toBeInTheDocument();
  });
  it('Icon renderiza iconos registrados', () => {
    registerIcons({ extra: () => <svg data-testid="extra" /> });
    render(<Icon name="extra" />);
    expect(screen.getByTestId('extra')).toBeInTheDocument();
  });
});
