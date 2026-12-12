import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { useMediaQuery } from '../../hooks/use-media-query';
import { cn } from '../../lib/cn';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '../ui/sheet';

export interface AppShellContextValue {
  /** Sidebar colapsada (sólo escritorio). */
  collapsed: boolean;
  setCollapsed: (value: boolean) => void;
  toggleCollapsed: () => void;
  /** Sidebar abierta como panel (sólo móvil). */
  mobileOpen: boolean;
  setMobileOpen: (value: boolean) => void;
  /** `true` por debajo del breakpoint `md`. */
  isMobile: boolean;
}

const AppShellContext = createContext<AppShellContextValue | null>(null);

/** Estado del shell. Fuera de `AppShell` devuelve un estado inerte (sidebar expandida). */
export function useAppShell(): AppShellContextValue {
  return (
    useContext(AppShellContext) ?? {
      collapsed: false,
      setCollapsed: () => undefined,
      toggleCollapsed: () => undefined,
      mobileOpen: false,
      setMobileOpen: () => undefined,
      isMobile: false,
    }
  );
}

export interface AppShellProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** Normalmente `<Sidebar />`. */
  sidebar: ReactNode;
  /** Normalmente `<Topbar />`. */
  header?: ReactNode;
  children: ReactNode;
  /** Estado inicial de colapso (no controlado). */
  defaultCollapsed?: boolean;
  /** Colapso controlado. */
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Título accesible del panel móvil. */
  mobileMenuLabel?: string;
}

/** Layout de aplicación: sidebar colapsable (panel en móvil) + header + contenido. */
export function AppShell({
  sidebar,
  header,
  children,
  defaultCollapsed = false,
  collapsed: collapsedProp,
  onCollapsedChange,
  mobileMenuLabel = 'Menú de navegación',
  className,
  ...props
}: AppShellProps) {
  const [inner, setInner] = useState(defaultCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const collapsed = collapsedProp ?? inner;

  const setCollapsed = useCallback(
    (value: boolean) => {
      if (collapsedProp === undefined) setInner(value);
      onCollapsedChange?.(value);
    },
    [collapsedProp, onCollapsedChange],
  );

  const value = useMemo<AppShellContextValue>(
    () => ({
      collapsed,
      setCollapsed,
      toggleCollapsed: () => setCollapsed(!collapsed),
      mobileOpen,
      setMobileOpen,
      isMobile: !isDesktop,
    }),
    [collapsed, setCollapsed, mobileOpen, isDesktop],
  );

  return (
    <AppShellContext.Provider value={value}>
      <div
        data-slot="app-shell"
        data-collapsed={collapsed || undefined}
        className={cn('flex min-h-screen bg-background text-foreground', className)}
        {...props}
      >
        {isDesktop ? (
          <aside
            data-slot="app-shell-sidebar"
            style={{
              width: collapsed
                ? 'var(--knx-layout-sidebar-collapsed-width)'
                : 'var(--knx-layout-sidebar-width)',
            }}
            className="sticky top-0 hidden h-screen shrink-0 border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] md:block"
          >
            {sidebar}
          </aside>
        ) : (
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetContent
              side="left"
              className="w-72 max-w-[85vw] gap-0 bg-sidebar p-0 text-sidebar-foreground"
            >
              <SheetTitle className="sr-only">{mobileMenuLabel}</SheetTitle>
              <SheetDescription className="sr-only">Navegación principal</SheetDescription>
              <AppShellContext.Provider value={{ ...value, collapsed: false }}>
                {sidebar}
              </AppShellContext.Provider>
            </SheetContent>
          </Sheet>
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          {header}
          <main data-slot="app-shell-content" className="flex-1 p-4 md:p-6">
            <div
              className="mx-auto w-full"
              style={{ maxWidth: 'var(--knx-layout-content-max-width)' }}
            >
              {children}
            </div>
          </main>
        </div>
      </div>
    </AppShellContext.Provider>
  );
}
