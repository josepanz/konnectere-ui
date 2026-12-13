import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { Icon } from '../../icons/icon';
import { cn } from '../../lib/cn';
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip';
import { useAppShell } from './app-shell';
import { SIDEBAR_MAX_DEPTH, navDepth, prepareNavItems, type SidebarNavItem } from './nav';
import { useUiT } from '../../i18n/ui-t';

export interface SidebarLinkRenderProps<T extends SidebarNavItem> {
  item: T;
  active: boolean;
  className: string;
  children: ReactNode;
  /** Debe invocarse al navegar: notifica `onNavigate` y cierra el panel móvil. */
  onClick: () => void;
}

export interface SidebarProps<T extends SidebarNavItem = SidebarNavItem> extends Omit<
  ComponentProps<'nav'>,
  'children'
> {
  items: readonly T[];
  /** Permisos: devolver `false` oculta el item. Por defecto todos visibles. */
  canSee?: (item: T) => boolean;
  /** Ruta activa: sin dependencia del router. Por defecto ninguno activo. */
  isActive?: (path: string) => boolean;
  /** Render del enlace (para `<Link>` del router). Por defecto `<a href>`. */
  renderLink?: (props: SidebarLinkRenderProps<T>) => ReactNode;
  /** Llamado al navegar con el item elegido. */
  onNavigate?: (item: T) => void;
  /** Cabecera (logo de marca). */
  header?: ReactNode;
  /** Pie (ej. versión o usuario). */
  footer?: ReactNode;
  /** Fuerza el modo colapsado; por defecto usa el de `AppShell`. */
  collapsed?: boolean;
}

const linkBase =
  'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-ring';
const activeClasses = 'bg-sidebar-accent text-sidebar-accent-foreground';

function NavLinkContent({
  item,
  depth,
  showLabel,
}: {
  item: SidebarNavItem;
  depth: number;
  showLabel: boolean;
}) {
  let icon: ReactNode = null;
  if (item.icon) icon = <Icon name={item.icon} size={18} />;
  else if (depth === 0) icon = <span className="size-[18px]" />;
  return (
    <>
      {icon}
      <span className={showLabel ? 'truncate' : 'sr-only'}>{item.label}</span>
    </>
  );
}

function useNavDepthWarning(depth: number): void {
  useEffect(() => {
    if (depth > SIDEBAR_MAX_DEPTH) {
      console.warn(
        `[konnectere-ui] Sidebar renderiza ${SIDEBAR_MAX_DEPTH} niveles; el árbol tiene ${depth} y los niveles más profundos no se muestran.`,
      );
    }
  }, [depth]);
}

function useVisibleItems<T extends SidebarNavItem>(
  items: SidebarProps<T>['items'],
  canSee: SidebarProps<T>['canSee'],
) {
  const visible = prepareNavItems(items, canSee);
  useNavDepthWarning(navDepth(visible));
  return visible;
}

/** Navegación lateral que renderiza `NavItem[]` (anidados, con orden, íconos por clave y permisos). */
export function Sidebar<T extends SidebarNavItem = SidebarNavItem>({
  items,
  canSee,
  isActive = () => false,
  renderLink,
  onNavigate,
  header,
  footer,
  collapsed: collapsedProp,
  className,
  ...props
}: SidebarProps<T>) {
  const t = useUiT();
  const shell = useAppShell();
  const collapsed = collapsedProp ?? shell.collapsed;
  const visible = useVisibleItems(items, canSee);

  const hasActiveDescendant = (item: T): boolean =>
    isActive(item.path) || (item.children ?? []).some((child) => hasActiveDescendant(child as T));

  const link = (item: T, depth: number): ReactNode => {
    const active = isActive(item.path);
    const showLabel = !collapsed || depth > 0;
    const content = <NavLinkContent item={item} depth={depth} showLabel={showLabel} />;
    const classes = cn(linkBase, active && activeClasses, depth > 0 && 'py-1.5 font-normal');
    const handleClick = () => {
      onNavigate?.(item);
      if (shell.isMobile) shell.setMobileOpen(false);
    };
    const node = renderLink ? (
      renderLink({ item, active, className: classes, children: content, onClick: handleClick })
    ) : (
      <a
        href={item.path}
        className={classes}
        aria-current={active ? 'page' : undefined}
        onClick={handleClick}
      >
        {content}
      </a>
    );
    if (collapsed && depth === 0) {
      return (
        <Tooltip>
          <TooltipTrigger asChild>{node}</TooltipTrigger>
          <TooltipContent side="right">{item.label}</TooltipContent>
        </Tooltip>
      );
    }
    return node;
  };

  return (
    <nav
      data-slot="sidebar"
      aria-label={t('appShell.navigation')}
      className={cn('flex h-full flex-col', className)}
      {...props}
    >
      {header ? (
        <div className="flex h-[var(--knx-layout-header-height)] shrink-0 items-center border-b border-sidebar-border px-3">
          {header}
        </div>
      ) : null}
      <ul className="flex-1 space-y-1 overflow-y-auto p-2">
        {visible.map((item) => (
          <SidebarEntry
            key={item.id}
            item={item}
            collapsed={collapsed}
            initiallyOpen={hasActiveDescendant(item)}
            renderLeaf={(entry, depth) => link(entry, depth)}
            renderChildren={(entry) =>
              (entry.children ?? []).map((child) => <li key={child.id}>{link(child as T, 1)}</li>)
            }
            active={isActive(item.path)}
          />
        ))}
      </ul>
      {footer ? <div className="shrink-0 border-t border-sidebar-border p-2">{footer}</div> : null}
    </nav>
  );
}

interface SidebarEntryProps<T extends SidebarNavItem> {
  item: T;
  collapsed: boolean;
  initiallyOpen: boolean;
  active: boolean;
  renderLeaf: (item: T, depth: number) => ReactNode;
  renderChildren: (item: T) => ReactNode;
}

function SidebarEntry<T extends SidebarNavItem>({
  item,
  collapsed,
  initiallyOpen,
  active,
  renderLeaf,
  renderChildren,
}: SidebarEntryProps<T>) {
  const [open, setOpen] = useState(initiallyOpen);
  const hasChildren = (item.children?.length ?? 0) > 0;
  if (!hasChildren || collapsed) return <li>{renderLeaf(item, 0)}</li>;
  const groupId = `sidebar-group-${item.id}`;
  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={groupId}
        onClick={() => setOpen((value) => !value)}
        className={cn(linkBase, 'w-full', active && activeClasses)}
      >
        {item.icon ? <Icon name={item.icon} size={18} /> : <span className="size-[18px]" />}
        <span className="flex-1 truncate text-left">{item.label}</span>
        <ChevronDown
          className={cn('size-4 transition-transform', open && 'rotate-180')}
          aria-hidden
        />
      </button>
      {open ? (
        <ul id={groupId} className="mt-1 ml-4 space-y-1 border-l border-sidebar-border pl-2">
          {renderChildren(item)}
        </ul>
      ) : null}
    </li>
  );
}
