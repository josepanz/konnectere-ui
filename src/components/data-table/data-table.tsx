import { useMemo, useState, type ReactNode } from 'react';
import {
  columnFilteringFeature,
  columnVisibilityFeature,
  createColumnHelper,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_datetime,
  sortFn_text,
  tableFeatures,
  useTable,
  type ColumnDef,
  type ColumnFiltersState,
  type PaginationState,
  type RowData,
  type RowSelectionState,
  type SortingState,
  type Updater,
  type ColumnVisibilityState,
} from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ArrowUpDown, Columns3, Search } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Button } from '../ui/button';
import { Checkbox } from '../ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import { EmptyState } from '../ui/empty-state';
import { ErrorState } from '../ui/error-state';
import { Input } from '../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Skeleton } from '../ui/skeleton';

/** Features de TanStack Table registradas por `DataTable`. */
export const dataTableFeatures = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    text: sortFn_text,
    basic: sortFn_basic,
    datetime: sortFn_datetime,
  },
  columnFilteringFeature,
  globalFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
  filterFns: { includesString: filterFn_includesString },
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
  rowSelectionFeature,
  columnVisibilityFeature,
});

export type DataTableFeatures = typeof dataTableFeatures;
export type DataTableColumn<TData extends RowData> = ColumnDef<DataTableFeatures, TData>;

/** Helper para declarar columnas tipadas: `createDataTableColumns<User>().accessor('name', {...})`. */
export function createDataTableColumns<TData extends RowData>() {
  return createColumnHelper<DataTableFeatures, TData>();
}

export interface DataTableProps<TData extends RowData> {
  columns: DataTableColumn<TData>[];
  data: TData[];
  /** Id estable por fila (recomendado con selección o paginación de servidor). */
  getRowId?: (row: TData, index: number) => string;
  loading?: boolean;
  /** Si se define, se muestra el estado de error en lugar de las filas. */
  error?: ReactNode;
  onRetry?: () => void;
  emptyTitle?: ReactNode;
  emptyDescription?: ReactNode;
  emptyAction?: ReactNode;

  /** Muestra el campo de búsqueda global en la toolbar. */
  searchable?: boolean;
  searchPlaceholder?: string;
  /** Valor de búsqueda controlado. */
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  /** Contenido extra a la derecha de la toolbar (acciones). */
  toolbar?: ReactNode;
  /** Menú para mostrar/ocultar columnas. */
  columnVisibility?: boolean;

  sorting?: SortingState;
  onSortingChange?: (updater: Updater<SortingState>) => void;
  /** Orden en servidor: la tabla no reordena. */
  manualSorting?: boolean;
  manualFiltering?: boolean;

  /** Desactiva la paginación. */
  disablePagination?: boolean;
  pagination?: PaginationState;
  onPaginationChange?: (updater: Updater<PaginationState>) => void;
  /** Paginación en servidor: `data` es la página actual; requiere `rowCount`. */
  manualPagination?: boolean;
  rowCount?: number;
  pageSizeOptions?: number[];
  initialPageSize?: number;

  enableRowSelection?: boolean;
  rowSelection?: RowSelectionState;
  onRowSelectionChange?: (updater: Updater<RowSelectionState>) => void;

  className?: string;
  /** Etiqueta accesible de la tabla. */
  'aria-label'?: string;
}

const DEFAULT_PAGE_SIZES = [10, 20, 50];

function resolve<T>(updater: Updater<T>, current: T): T {
  return typeof updater === 'function' ? (updater as (old: T) => T)(current) : updater;
}

/** Tabla de datos sobre TanStack Table 9: orden, búsqueda, paginación, selección y columnas visibles. */
export function DataTable<TData extends RowData>({
  columns,
  data,
  getRowId,
  loading = false,
  error,
  onRetry,
  emptyTitle = 'Sin resultados',
  emptyDescription,
  emptyAction,
  searchable = false,
  searchPlaceholder = 'Buscar…',
  searchValue,
  onSearchChange,
  toolbar,
  columnVisibility: showColumnMenu = false,
  sorting: sortingProp,
  onSortingChange,
  manualSorting = false,
  manualFiltering = false,
  disablePagination = false,
  pagination: paginationProp,
  onPaginationChange,
  manualPagination = false,
  rowCount,
  pageSizeOptions = DEFAULT_PAGE_SIZES,
  initialPageSize = pageSizeOptions[0] ?? 10,
  enableRowSelection = false,
  rowSelection: selectionProp,
  onRowSelectionChange,
  className,
  'aria-label': ariaLabel,
}: DataTableProps<TData>) {
  const [sortingState, setSortingState] = useState<SortingState>([]);
  const [searchState, setSearchState] = useState('');
  const [paginationState, setPaginationState] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: initialPageSize,
  });
  const [selectionState, setSelectionState] = useState<RowSelectionState>({});
  const [visibility, setVisibility] = useState<ColumnVisibilityState>({});
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);

  const sorting = sortingProp ?? sortingState;
  const globalFilter = searchValue ?? searchState;
  // Sin paginación, la tabla muestra todas las filas: el tamaño de página efectivo es ilimitado.
  const pagination = disablePagination
    ? { pageIndex: 0, pageSize: Number.MAX_SAFE_INTEGER }
    : (paginationProp ?? paginationState);
  const rowSelection = selectionProp ?? selectionState;

  const allColumns = useMemo<DataTableColumn<TData>[]>(() => {
    if (!enableRowSelection) return columns;
    const selectColumn: DataTableColumn<TData> = {
      id: '_select',
      enableSorting: false,
      enableHiding: false,
      header: ({ table }) => (
        <Checkbox
          aria-label="Seleccionar todas las filas"
          checked={
            table.getIsAllPageRowsSelected()
              ? true
              : table.getIsSomePageRowsSelected()
                ? 'indeterminate'
                : false
          }
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(value === true)}
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          aria-label="Seleccionar fila"
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(value === true)}
        />
      ),
    };
    return [selectColumn, ...columns];
  }, [columns, enableRowSelection]);

  const table = useTable({
    features: dataTableFeatures,
    columns: allColumns,
    data,
    ...(getRowId ? { getRowId } : {}),
    manualSorting,
    manualFiltering,
    manualPagination,
    ...(rowCount !== undefined ? { rowCount } : {}),
    enableRowSelection,
    state: {
      sorting,
      globalFilter,
      pagination,
      rowSelection,
      columnVisibility: visibility,
      columnFilters,
    },
    onSortingChange: (updater) => {
      if (onSortingChange) onSortingChange(updater);
      else setSortingState(resolve(updater, sorting));
    },
    onGlobalFilterChange: (updater) => {
      const next = resolve(updater, globalFilter) as string;
      if (onSearchChange) onSearchChange(next);
      else setSearchState(next);
    },
    onPaginationChange: (updater) => {
      if (onPaginationChange) onPaginationChange(updater);
      else setPaginationState(resolve(updater, pagination));
    },
    onRowSelectionChange: (updater) => {
      if (onRowSelectionChange) onRowSelectionChange(updater);
      else setSelectionState(resolve(updater, rowSelection));
    },
    onColumnVisibilityChange: (updater) => setVisibility((old) => resolve(updater, old)),
    onColumnFiltersChange: (updater) => setColumnFilters((old) => resolve(updater, old)),
    globalFilterFn: 'includesString',
  });

  const rows = table.getRowModel().rows;
  const visibleColumnCount = table.getVisibleLeafColumns().length;
  const pageCount = Math.max(table.getPageCount(), 1);
  const selectedCount = Object.values(rowSelection).filter(Boolean).length;
  const hideable = table.getAllColumns().filter((column) => column.getCanHide());

  return (
    <div data-slot="data-table" className={cn('flex flex-col gap-3', className)}>
      {searchable || showColumnMenu || toolbar ? (
        <div className="flex flex-wrap items-center gap-2">
          {searchable ? (
            <div className="relative w-full max-w-xs">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <Input
                type="search"
                aria-label="Buscar"
                placeholder={searchPlaceholder}
                value={globalFilter}
                onChange={(event) => table.setGlobalFilter(event.target.value)}
                className="pl-8"
              />
            </div>
          ) : null}
          <div className="ml-auto flex items-center gap-2">
            {toolbar}
            {showColumnMenu ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Columns3 className="size-4" aria-hidden />
                    Columnas
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>Columnas visibles</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {hideable.map((column) => (
                    <DropdownMenuCheckboxItem
                      key={column.id}
                      checked={column.getIsVisible()}
                      onCheckedChange={(value) => column.toggleVisibility(value === true)}
                      onSelect={(event) => event.preventDefault()}
                    >
                      {typeof column.columnDef.header === 'string'
                        ? column.columnDef.header
                        : column.id}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-md border">
        <table
          className="w-full caption-bottom text-sm"
          aria-label={ariaLabel}
          aria-busy={loading || undefined}
        >
          <thead className="border-b bg-muted/50">
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const sorted = header.column.getIsSorted();
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-sort={
                        sorted === 'asc'
                          ? 'ascending'
                          : sorted === 'desc'
                            ? 'descending'
                            : undefined
                      }
                      className="h-10 px-3 text-left align-middle font-medium whitespace-nowrap text-muted-foreground"
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 rounded-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          <table.FlexRender header={header} />
                          {sorted === 'asc' ? (
                            <ArrowUp className="size-3.5" aria-hidden />
                          ) : sorted === 'desc' ? (
                            <ArrowDown className="size-3.5" aria-hidden />
                          ) : (
                            <ArrowUpDown className="size-3.5 opacity-50" aria-hidden />
                          )}
                        </button>
                      ) : (
                        <table.FlexRender header={header} />
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {error ? (
              <tr>
                <td colSpan={visibleColumnCount}>
                  <ErrorState
                    description={typeof error === 'string' ? error : undefined}
                    onRetry={onRetry}
                  />
                </td>
              </tr>
            ) : loading ? (
              Array.from({ length: Math.min(pagination.pageSize, 5) }, (_, index) => (
                <tr key={index} className="border-b last:border-0" data-testid="loading-row">
                  {Array.from({ length: visibleColumnCount }, (__, cell) => (
                    <td key={cell} className="p-3">
                      <Skeleton className="h-4 w-full" />
                    </td>
                  ))}
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={visibleColumnCount}>
                  <EmptyState
                    title={emptyTitle}
                    description={emptyDescription}
                    action={emptyAction}
                  />
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr
                  key={row.id}
                  data-state={row.getIsSelected() ? 'selected' : undefined}
                  className="border-b transition-colors last:border-0 hover:bg-muted/40 data-[state=selected]:bg-accent"
                >
                  {row
                    .getAllCells()
                    .filter((cell) => cell.column.getIsVisible())
                    .map((cell) => (
                      <td key={cell.id} className="p-3 align-middle">
                        <table.FlexRender cell={cell} />
                      </td>
                    ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {disablePagination ? null : (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
          <div aria-live="polite">
            {enableRowSelection
              ? `${selectedCount} seleccionada${selectedCount === 1 ? '' : 's'} · `
              : ''}
            {rowCount ?? table.getRowCount()} resultado
            {(rowCount ?? table.getRowCount()) === 1 ? '' : 's'}
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span>Filas</span>
              <Select
                value={String(pagination.pageSize)}
                onValueChange={(value) => table.setPageSize(Number(value))}
              >
                <SelectTrigger className="h-8 w-20" aria-label="Filas por página">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {pageSizeOptions.map((size) => (
                    <SelectItem key={size} value={String(size)}>
                      {size}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <span>
              Página {pagination.pageIndex + 1} de {pageCount}
            </span>
            <div className="flex gap-1">
              <Button
                variant="outline"
                size="sm"
                disabled={!table.getCanPreviousPage()}
                onClick={() => table.previousPage()}
              >
                Anterior
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!table.getCanNextPage()}
                onClick={() => table.nextPage()}
              >
                Siguiente
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
