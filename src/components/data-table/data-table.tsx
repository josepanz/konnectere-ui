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
import { cn } from '../../lib/cn';
import {
  createSelectColumn,
  DataTableBody,
  DataTableHead,
  DataTablePagination,
  DataTableToolbar,
} from './data-table-parts';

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

/**
 * Estado controlado o interno: si el padre pasa `controlled`, manda; si además pasa `onChange` se le delega el cambio,
 * y si no, se guarda en estado local.
 */
function useControllable<T>(
  controlled: T | undefined,
  initial: T,
  onChange?: (updater: Updater<T>, current: T) => void,
) {
  const [state, setState] = useState<T>(initial);
  const value = controlled ?? state;
  const change = (updater: Updater<T>) => {
    if (onChange) onChange(updater, value);
    else setState(resolve(updater, value));
  };
  return [value, change] as const;
}

type StateProps<TData extends RowData> = Pick<
  DataTableProps<TData>,
  | 'sorting'
  | 'onSortingChange'
  | 'searchValue'
  | 'onSearchChange'
  | 'pagination'
  | 'onPaginationChange'
  | 'disablePagination'
  | 'rowSelection'
  | 'onRowSelectionChange'
>;

/** Estado de orden, búsqueda, paginación y selección (controlado o interno). */
function useDataTableState<TData extends RowData>(
  props: StateProps<TData>,
  initialPageSize: number,
) {
  const [sorting, setSorting] = useControllable<SortingState>(
    props.sorting,
    [],
    props.onSortingChange && ((updater) => props.onSortingChange?.(updater)),
  );
  const [globalFilter, setGlobalFilter] = useControllable<string>(
    props.searchValue,
    '',
    props.onSearchChange &&
      ((updater, current) => props.onSearchChange?.(resolve(updater, current))),
  );
  const [pagination, setPagination] = useControllable<PaginationState>(
    props.pagination,
    { pageIndex: 0, pageSize: initialPageSize },
    props.onPaginationChange && ((updater) => props.onPaginationChange?.(updater)),
  );
  const [rowSelection, setRowSelection] = useControllable<RowSelectionState>(
    props.rowSelection,
    {},
    props.onRowSelectionChange && ((updater) => props.onRowSelectionChange?.(updater)),
  );
  return {
    sorting,
    setSorting,
    globalFilter,
    setGlobalFilter,
    // Sin paginación, la tabla muestra todas las filas: el tamaño de página efectivo es ilimitado.
    pagination: props.disablePagination
      ? { pageIndex: 0, pageSize: Number.MAX_SAFE_INTEGER }
      : pagination,
    setPagination,
    rowSelection,
    setRowSelection,
  };
}

function useTableColumns<TData extends RowData>(
  columns: DataTableColumn<TData>[],
  enableRowSelection: boolean,
) {
  return useMemo<DataTableColumn<TData>[]>(
    () => (enableRowSelection ? [createSelectColumn<TData>(), ...columns] : columns),
    [columns, enableRowSelection],
  );
}

/** Tabla de datos sobre TanStack Table 9: orden, búsqueda, paginación, selección y columnas visibles. */
export function DataTable<TData extends RowData>(props: DataTableProps<TData>) {
  const pageSizeOptions = props.pageSizeOptions ?? DEFAULT_PAGE_SIZES;
  const enableRowSelection = props.enableRowSelection ?? false;
  const state = useDataTableState(props, props.initialPageSize ?? pageSizeOptions[0] ?? 10);
  const [visibility, setVisibility] = useState<ColumnVisibilityState>({});
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const allColumns = useTableColumns(props.columns, enableRowSelection);

  const table = useTable({
    features: dataTableFeatures,
    columns: allColumns,
    data: props.data,
    ...(props.getRowId ? { getRowId: props.getRowId } : {}),
    manualSorting: Boolean(props.manualSorting),
    manualFiltering: Boolean(props.manualFiltering),
    manualPagination: Boolean(props.manualPagination),
    ...(props.rowCount !== undefined ? { rowCount: props.rowCount } : {}),
    enableRowSelection,
    state: {
      sorting: state.sorting,
      globalFilter: state.globalFilter,
      pagination: state.pagination,
      rowSelection: state.rowSelection,
      columnVisibility: visibility,
      columnFilters,
    },
    onSortingChange: state.setSorting,
    onGlobalFilterChange: (updater) => state.setGlobalFilter(updater as Updater<string>),
    onPaginationChange: state.setPagination,
    onRowSelectionChange: state.setRowSelection,
    onColumnVisibilityChange: (updater) => setVisibility((old) => resolve(updater, old)),
    onColumnFiltersChange: (updater) => setColumnFilters((old) => resolve(updater, old)),
    globalFilterFn: 'includesString',
  });

  const selectedCount = Object.values(state.rowSelection).filter(Boolean).length;

  return (
    <div data-slot="data-table" className={cn('flex flex-col gap-3', props.className)}>
      <DataTableToolbar
        table={table}
        searchable={props.searchable ?? false}
        searchPlaceholder={props.searchPlaceholder ?? 'Buscar…'}
        globalFilter={state.globalFilter}
        showColumnMenu={props.columnVisibility ?? false}
        toolbar={props.toolbar}
      />
      <div className="overflow-x-auto rounded-md border">
        <table
          className="w-full caption-bottom text-sm"
          aria-label={props['aria-label']}
          aria-busy={props.loading || undefined}
        >
          <DataTableHead table={table} />
          <tbody>
            <DataTableBody
              table={table}
              loading={props.loading ?? false}
              error={props.error}
              onRetry={props.onRetry}
              skeletonRows={Math.min(state.pagination.pageSize, 5)}
              emptyTitle={props.emptyTitle ?? 'Sin resultados'}
              emptyDescription={props.emptyDescription}
              emptyAction={props.emptyAction}
            />
          </tbody>
        </table>
      </div>
      {props.disablePagination ? null : (
        <DataTablePagination
          table={table}
          pageIndex={state.pagination.pageIndex}
          pageSize={state.pagination.pageSize}
          pageSizeOptions={pageSizeOptions}
          rowCount={props.rowCount}
          selectedCount={enableRowSelection ? selectedCount : null}
        />
      )}
    </div>
  );
}
