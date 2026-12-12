import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Button } from '../ui/button';
import { AppShell } from './app-shell';
import { BrandLogo } from './brand-logo';
import { CommandPalette } from './command-palette';
import type { SidebarNavItem } from './nav';
import { PageHeader } from './page-header';
import { Sidebar } from './sidebar';
import { BrandSelector, ThemeToggle } from './theme-controls';
import { NotificationsBell, Topbar, UserMenu } from './topbar';

const navigation: SidebarNavItem[] = [
  { id: 'home', label: 'Inicio', path: '/', icon: 'home', order: 1 },
  {
    id: 'crm',
    label: 'CRM',
    path: '/crm',
    icon: 'users',
    order: 2,
    children: [
      { id: 'contacts', label: 'Contactos', path: '/crm/contacts' },
      { id: 'deals', label: 'Negocios', path: '/crm/deals' },
    ],
  },
  { id: 'reports', label: 'Reportes', path: '/reports', icon: 'bar-chart', order: 3 },
  { id: 'settings', label: 'Ajustes', path: '/settings', icon: 'settings', order: 4 },
];

const meta = {
  title: 'Layout/AppShell',
  component: AppShell,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof AppShell>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Complete: Story = {
  args: { sidebar: null, children: null },
  render: () => {
    const [path, setPath] = useState('/crm/contacts');
    const [open, setOpen] = useState(false);
    return (
      <AppShell
        sidebar={
          <Sidebar
            items={navigation}
            isActive={(item) => item === path}
            onNavigate={(item) => setPath(item.path)}
            header={<BrandLogo />}
          />
        }
        header={
          <Topbar
            search={
              <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
                Buscar (Ctrl+K)
              </Button>
            }
            brandSelector={<BrandSelector />}
            themeToggle={<ThemeToggle />}
            notifications={<NotificationsBell count={3} />}
            userMenu={
              <UserMenu
                user={{ name: 'Ana Pérez', email: 'ana@example.com' }}
                onLogout={() => undefined}
              />
            }
          />
        }
      >
        <PageHeader
          title="Contactos"
          description="Personas y empresas."
          breadcrumbs={[{ label: 'CRM', href: '#' }, { label: 'Contactos' }]}
          actions={<Button>Nuevo contacto</Button>}
        />
        <p className="text-sm text-muted-foreground">Ruta activa: {path}</p>
        <CommandPalette
          open={open}
          onOpenChange={setOpen}
          items={navigation.map((item) => ({
            id: item.id,
            label: item.label,
            group: 'Ir a',
            onSelect: () => setPath(item.path),
          }))}
        />
      </AppShell>
    );
  },
};
