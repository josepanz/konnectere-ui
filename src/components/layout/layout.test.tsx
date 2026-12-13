import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithTheme } from '../../test/render';
import { AppShell, useAppShell } from './app-shell';
import { BrandLogo } from './brand-logo';
import { CommandPalette } from './command-palette';
import { prepareNavItems, type SidebarNavItem } from './nav';
import { PageHeader } from './page-header';
import { Sidebar } from './sidebar';
import { BrandSelector, ThemeToggle } from './theme-controls';
import { NotificationsBell, Topbar, UserMenu } from './topbar';

interface Item extends SidebarNavItem {
  permission?: string;
  children?: Item[];
}

const items: Item[] = [
  {
    id: 'settings',
    label: 'Ajustes',
    path: '/settings',
    icon: 'settings',
    order: 30,
    permission: 'admin',
  },
  { id: 'home', label: 'Inicio', path: '/', icon: 'home', order: 10 },
  {
    id: 'crm',
    label: 'CRM',
    path: '/crm',
    icon: 'users',
    order: 20,
    children: [
      { id: 'contacts', label: 'Contactos', path: '/crm/contacts', order: 2 },
      { id: 'deals', label: 'Negocios', path: '/crm/deals', order: 1, permission: 'deals' },
    ],
  },
  { id: 'unordered', label: 'Sin orden', path: '/u' },
];

describe('prepareNavItems', () => {
  it('ordena por order y deja los sin order al final', () => {
    expect(prepareNavItems(items).map((i) => i.id)).toEqual([
      'home',
      'crm',
      'settings',
      'unordered',
    ]);
  });
  it('ordena hijos y filtra por permisos recursivamente', () => {
    const out = prepareNavItems(items, (i) => i.permission === undefined);
    expect(out.map((i) => i.id)).toEqual(['home', 'crm', 'unordered']);
    expect(out[1]?.children?.map((c) => c.id)).toEqual(['contacts']);
  });
  it('oculta grupos sin hijos visibles', () => {
    const out = prepareNavItems(items, (i) => i.id !== 'contacts' && i.id !== 'deals');
    expect(out.map((i) => i.id)).not.toContain('crm');
  });
});

describe('Sidebar', () => {
  it('renderiza items filtrados, activos y grupos expandibles', async () => {
    const onNavigate = vi.fn();
    renderWithTheme(
      <Sidebar
        items={items}
        canSee={(i) => i.permission !== 'admin'}
        isActive={(p) => p === '/crm/contacts'}
        onNavigate={onNavigate}
      />,
    );
    expect(screen.queryByText('Ajustes')).not.toBeInTheDocument();
    const group = screen.getByRole('button', { name: /CRM/ });
    expect(group).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: 'Contactos' })).toHaveAttribute('aria-current', 'page');
    await userEvent.click(screen.getByRole('link', { name: 'Inicio' }));
    expect(onNavigate).toHaveBeenCalledWith(expect.objectContaining({ id: 'home' }));
    await userEvent.click(group);
    expect(screen.queryByRole('link', { name: 'Contactos' })).not.toBeInTheDocument();
  });

  it('permite renderLink, header y footer', () => {
    renderWithTheme(
      <Sidebar
        items={items.slice(1, 2)}
        header={<span>HDR</span>}
        footer={<span>FTR</span>}
        renderLink={({ item, className, children }) => (
          <a data-custom href={`#${item.path}`} className={className}>
            {children}
          </a>
        )}
      />,
    );
    expect(screen.getByText('HDR')).toBeInTheDocument();
    expect(screen.getByText('FTR')).toBeInTheDocument();
    expect(document.querySelector('a[data-custom]')).toHaveAttribute('href', '#/');
  });

  it('advierte cuando el árbol supera los 2 niveles soportados', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const deep: SidebarNavItem[] = [
      {
        id: 'a',
        label: 'A',
        path: '/a',
        children: [
          {
            id: 'b',
            label: 'B',
            path: '/a/b',
            children: [{ id: 'c', label: 'C', path: '/a/b/c' }],
          },
        ],
      },
    ];
    renderWithTheme(<Sidebar items={deep} />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('3'));
    warn.mockClear();
    renderWithTheme(<Sidebar items={items} />);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('colapsado muestra sólo íconos accesibles', () => {
    renderWithTheme(<Sidebar items={items} collapsed />);
    expect(screen.getByRole('link', { name: 'Inicio' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /CRM/ })).not.toBeInTheDocument();
  });
});

function ShellProbe() {
  const { collapsed, toggleCollapsed } = useAppShell();
  return <button onClick={toggleCollapsed}>{collapsed ? 'colapsada' : 'expandida'}</button>;
}

describe('AppShell + Topbar', () => {
  it('muestra sidebar, header y contenido; el botón colapsa', async () => {
    const onCollapsedChange = vi.fn();
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) =>
        ({
          matches: true,
          media: query,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        }) as unknown as MediaQueryList,
    );
    renderWithTheme(
      <AppShell
        onCollapsedChange={onCollapsedChange}
        sidebar={<Sidebar items={items} />}
        header={
          <Topbar
            logo={<BrandLogo />}
            search={<input aria-label="busca" />}
            actions={<ShellProbe />}
          />
        }
      >
        <p>contenido</p>
      </AppShell>,
    );
    expect(screen.getByText('contenido')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Navegación principal' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Alternar barra lateral' }));
    expect(onCollapsedChange).toHaveBeenCalledWith(true);
    vi.restoreAllMocks();
  });

  it('en móvil abre el panel lateral', async () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) =>
        ({
          matches: false,
          media: query,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        }) as unknown as MediaQueryList,
    );
    renderWithTheme(
      <AppShell sidebar={<Sidebar items={items} />} header={<Topbar />}>
        x
      </AppShell>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Abrir menú' }));
    const dialog = await screen.findByRole('dialog', { name: 'Menú de navegación' });
    expect(within(dialog).getByRole('link', { name: 'Inicio' })).toBeInTheDocument();
    vi.restoreAllMocks();
  });

  it('en móvil, navegar cierra el panel', async () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) =>
        ({
          matches: false,
          media: query,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        }) as unknown as MediaQueryList,
    );
    renderWithTheme(
      <AppShell sidebar={<Sidebar items={items} />} header={<Topbar />}>
        x
      </AppShell>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Abrir menú' }));
    await userEvent.click(await screen.findByRole('link', { name: 'Inicio' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    vi.restoreAllMocks();
  });

  it('useAppShell fuera del shell es inerte', () => {
    render(<ShellProbe />);
    expect(screen.getByText('expandida')).toBeInTheDocument();
  });
});

describe('Topbar slots y controles', () => {
  it('UserMenu, NotificationsBell, ThemeToggle y BrandSelector', async () => {
    const onLogout = vi.fn();
    const onSelect = vi.fn();
    renderWithTheme(
      <Topbar
        showMenuButton={false}
        themeToggle={<ThemeToggle />}
        brandSelector={<BrandSelector />}
        notifications={<NotificationsBell count={120} />}
        userMenu={
          <UserMenu
            user={{ name: 'Ana Pérez', email: 'ana@example.com' }}
            items={[{ id: 'p', label: 'Perfil', onSelect }]}
            onLogout={onLogout}
          />
        }
      />,
    );
    expect(
      screen.getByRole('button', { name: 'Notificaciones (120 sin leer)' }),
    ).toBeInTheDocument();
    expect(screen.getByText('99+')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Menú de Ana Pérez' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Perfil' }));
    expect(onSelect).toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Menú de Ana Pérez' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Cerrar sesión' }));
    expect(onLogout).toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Cambiar tema' }));
    await userEvent.click(await screen.findByRole('menuitemradio', { name: /Oscuro/ }));
    expect(document.documentElement).toHaveClass('dark');

    await userEvent.click(screen.getByRole('combobox', { name: 'Marca' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Esmeralda' }));
    expect(document.documentElement).toHaveAttribute('data-knx-brand', 'emerald');
  });

  it('BrandLogo muestra logo URL y nombre', () => {
    renderWithTheme(<BrandLogo />);
    expect(document.querySelector('img')).toHaveAttribute(
      'src',
      expect.stringContaining('data:image/svg+xml'),
    );
    expect(screen.getByText('Predeterminada')).toBeInTheDocument();
  });
});

describe('PageHeader', () => {
  it('renderiza título, breadcrumbs y acciones', () => {
    render(
      <PageHeader
        title="Contactos"
        description="Lista"
        breadcrumbs={[{ label: 'Inicio', href: '/' }, { label: 'Contactos' }]}
        actions={<button>Nuevo</button>}
      />,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Contactos' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Inicio' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('button', { name: 'Nuevo' })).toBeInTheDocument();
  });
});

describe('CommandPalette', () => {
  it('abre con Ctrl+K, filtra y ejecuta', async () => {
    const onSelect = vi.fn();
    function Harness() {
      const [open, setOpen] = useStateLocal(false);
      return (
        <CommandPalette
          open={open}
          onOpenChange={setOpen}
          items={[
            { id: '1', label: 'Ir a contactos', group: 'Navegación', onSelect },
            {
              id: '2',
              label: 'Crear negocio',
              group: 'Acciones',
              keywords: ['deal'],
              onSelect: () => undefined,
            },
          ]}
        />
      );
    }
    render(<Harness />);
    await userEvent.keyboard('{Control>}k{/Control}');
    const input = await screen.findByPlaceholderText(/Escribí un comando/);
    await userEvent.type(input, 'conta');
    expect(screen.queryByText('Crear negocio')).not.toBeInTheDocument();
    await userEvent.click(screen.getByText('Ir a contactos'));
    expect(onSelect).toHaveBeenCalled();
  });
});

import { useState as useStateLocal } from 'react';
