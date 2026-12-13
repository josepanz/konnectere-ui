/** Forma mínima de un item de navegación. `NavItem` de `@konnectere/contracts` es asignable a ésta. */
export interface SidebarNavItem {
  id: string;
  label: string;
  path: string;
  /** Clave del registro de iconos. */
  icon?: string;
  order?: number;
  children?: SidebarNavItem[];
}

type WithChildren<T extends SidebarNavItem> = T & { children?: T[] };

/**
 * Filtra por `canSee` (recursivo) y ordena por `order` ascendente; los items sin `order` van al final
 * respetando su orden original. Un grupo cuyos hijos quedan todos ocultos se oculta también.
 */
export function prepareNavItems<T extends SidebarNavItem>(
  items: readonly T[],
  canSee: (item: T) => boolean = () => true,
): T[] {
  const visit = (list: readonly WithChildren<T>[]): T[] =>
    list
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => canSee(item))
      .map(({ item, index }) => {
        if (!item.children || item.children.length === 0) return { item, index, hidden: false };
        const children = visit(item.children as WithChildren<T>[]);
        return { item: { ...item, children } as T, index, hidden: children.length === 0 };
      })
      .filter(({ hidden }) => !hidden)
      .sort(
        (a, b) =>
          (a.item.order ?? Number.POSITIVE_INFINITY) - (b.item.order ?? Number.POSITIVE_INFINITY) ||
          a.index - b.index,
      )
      .map(({ item }) => item);
  return visit(items as readonly WithChildren<T>[]);
}

/** Niveles que `Sidebar` sabe renderizar (grupo + hijos). */
export const SIDEBAR_MAX_DEPTH = 2;

/** Profundidad de un árbol de navegación: 0 vacío, 1 sin hijos, 2 con hijos, etc. */
export function navDepth(items: readonly SidebarNavItem[]): number {
  let max = 0;
  for (const item of items) {
    max = Math.max(max, 1 + navDepth(item.children ?? []));
  }
  return max;
}
