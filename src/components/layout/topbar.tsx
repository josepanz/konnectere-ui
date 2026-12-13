import type { ComponentProps, ReactNode } from 'react';
import { Bell, Menu } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Avatar, AvatarFallback, AvatarImage, getInitials } from '../ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import { IconButton } from '../ui/icon-button';
import { useAppShell } from './app-shell';
import { useUiT } from '../../i18n/ui-t';

export interface TopbarProps extends Omit<ComponentProps<'header'>, 'children'> {
  /** Logo de marca (ej. `<BrandLogo />`). */
  logo?: ReactNode;
  /** Búsqueda global. */
  search?: ReactNode;
  /** Notificaciones (ej. `<NotificationsBell />`). */
  notifications?: ReactNode;
  /** Menú de usuario (ej. `<UserMenu />`). */
  userMenu?: ReactNode;
  /** Toggle de tema (ej. `<ThemeToggle />`). */
  themeToggle?: ReactNode;
  /** Selector de marca (ej. `<BrandSelector />`). */
  brandSelector?: ReactNode;
  /** Slot libre extra, antes de los controles de la derecha. */
  actions?: ReactNode;
  /** Muestra el botón que abre el menú lateral. Por defecto true. */
  showMenuButton?: boolean;
}

/** Barra superior con slots. Dentro de `AppShell` el botón de menú colapsa la sidebar (o abre el panel en móvil). */
export function Topbar({
  logo,
  search,
  notifications,
  userMenu,
  themeToggle,
  brandSelector,
  actions,
  showMenuButton = true,
  className,
  ...props
}: TopbarProps) {
  const t = useUiT();
  const shell = useAppShell();
  return (
    <header
      data-slot="topbar"
      className={cn(
        'sticky top-0 z-30 flex h-[var(--knx-layout-header-height)] shrink-0 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur',
        className,
      )}
      {...props}
    >
      {showMenuButton ? (
        <IconButton
          aria-label={shell.isMobile ? t('topbar.openMenu') : t('topbar.toggleSidebar')}
          onClick={() => (shell.isMobile ? shell.setMobileOpen(true) : shell.toggleCollapsed())}
        >
          <Menu className="size-4" aria-hidden />
        </IconButton>
      ) : null}
      {logo ? <div className="flex items-center">{logo}</div> : null}
      <div className="flex min-w-0 flex-1 items-center">{search}</div>
      <div className="flex items-center gap-1">
        {actions}
        {brandSelector}
        {themeToggle}
        {notifications}
        {userMenu}
      </div>
    </header>
  );
}

export interface NotificationsBellProps {
  /** Cantidad sin leer; 0 oculta la insignia. */
  count?: number;
  onClick?: () => void;
}

export function NotificationsBell({ count = 0, onClick }: NotificationsBellProps) {
  const t = useUiT();
  return (
    <span className="relative inline-flex">
      <IconButton
        aria-label={
          count > 0 ? t('topbar.notificationsUnread', { count }) : t('topbar.notifications')
        }
        onClick={onClick}
      >
        <Bell className="size-4" aria-hidden />
      </IconButton>
      {count > 0 ? (
        <span
          aria-hidden
          className="pointer-events-none absolute -top-0.5 -right-0.5 flex min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] leading-4 font-medium text-destructive-foreground"
        >
          {count > 99 ? '99+' : count}
        </span>
      ) : null}
    </span>
  );
}

export interface UserMenuUser {
  name: string;
  email?: string;
  avatarUrl?: string;
}

export interface UserMenuItem {
  id: string;
  label: string;
  onSelect: () => void;
}

export interface UserMenuProps {
  user: UserMenuUser;
  /** Entradas extra (perfil, ajustes…). */
  items?: UserMenuItem[];
  onLogout?: () => void;
  logoutLabel?: string;
}

export function UserMenu({ user, items = [], onLogout, logoutLabel }: UserMenuProps) {
  const t = useUiT();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={t('topbar.userMenu', { name: user.name })}
          className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Avatar className="size-8">
            {user.avatarUrl ? <AvatarImage src={user.avatarUrl} alt="" /> : null}
            <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
          </Avatar>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        <DropdownMenuLabel>
          <div className="truncate">{user.name}</div>
          {user.email ? (
            <div className="truncate text-xs font-normal text-muted-foreground">{user.email}</div>
          ) : null}
        </DropdownMenuLabel>
        {items.length > 0 ? <DropdownMenuSeparator /> : null}
        {items.map((item) => (
          <DropdownMenuItem key={item.id} onSelect={item.onSelect}>
            {item.label}
          </DropdownMenuItem>
        ))}
        {onLogout ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={onLogout}>
              {logoutLabel ?? t('topbar.logout')}
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
