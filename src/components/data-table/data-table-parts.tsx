import type { ReactNode } from 'react';
import type { ReactTable, RowData } from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ArrowUpDown, Columns3, Search } from 'lucide-react';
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
import type { DataTableColumn, DataTableFeatures } from './data-table';
import { useUiT } from '../../i18n/ui-t';

/** Instancia de tabla que usan los subcomponentes internos de `DataTable`. */
export type DataTableInstance<TData extends RowData> = ReactTable<DataTableFeatures, TData>;
type HeaderOf<TData extends RowData> = ReturnType<
  DataTableInstance<TData>['getHeaderGroups']
>[number]['headers'][number];

type SelectAllState = boolean | 'indeterminate';

function selectAllState(table: DataTableInstance<RowData>): SelectAllState {
  if (table.getIsAllPageRowsSelected()) return true;
  return table.getIsSomePageRowsSelected() ? 'indeterminate' : false;
}

/** Columna de checkboxes que se antepone cuando la selección de filas está activa. */
export function createSelectColumn<TData extends RowData>(): DataTableColumn<TData> {
  return {
    id: '_select',
    enableSorting: false,
    enableHiding: false,
    header: ({ table }) => <SelectAllCheckbox table={table as DataTableInstance<RowData>} />,
    cell: ({ row }) => <SelectRowCheckbox row={row} />,
  };
}

function SelectAllCheckbox({ table }: { table: DataTableInstance<RowData> }) {
  const t = useUiT();
  return (
    <Checkbox
      aria-label={t('dataTable.selectAll')}
      checked={selectAllState(table)}
      onCheckedChange={(value) => table.toggleAllPageRowsSelected(value === true)}
    />
  );
}

function SelectRowCheckbox({
  row,
}: {
  row: { getIsSelected: () => boolean; toggleSelected: (value: boolean) => void };
}) {
  const t = useUiT();
  return (
    <Checkbox
      aria-label={t('dataTable.selectRow')}
      checked={row.getIsSelected()}
      onCheckedChange={(value) => row.toggleSelected(value === true)}
    />
  );
}

interface ColumnMenuProps<TData extends RowData> {
  table: DataTableInstance<TData>;
}

function ColumnMenu<TData extends RowData>({ table }: ColumnMenuProps<TData>) {
  const t = useUiT();
  const hideable = table.getAllColumns().filter((column) => column.getCanHide());
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm">
          <Columns3 className="size-4" aria-hidden />
          {t('dataTable.columns')}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>{t('dataTable.columnsVisible')}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {hideable.map((column) => (
          <DropdownMenuCheckboxItem
            key={column.id}
            checked={column.getIsVisible()}
            onCheckedChange={(value) => column.toggleVisibility(value === true)}
            onSelect={(event) => event.preventDefault()}
          >
            {typeof column.columnDef.header === 'string' ? column.columnDef.header : column.id}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export interface DataTableToolbarProps<TData extends RowData> {
  table: DataTableInstance<TData>;
  searchable: boolean;
  searchPlaceholder: string | undefined;
  globalFilter: string;
  showColumnMenu: boolean;
  toolbar: ReactNode;
}

export function DataTableToolbar<TData extends RowData>({
  table,
  searchable,
  searchPlaceholder,
  globalFilter,
  showColumnMenu,
  toolbar,
}: DataTableToolbarProps<TData>) {
  const t = useUiT();
  if (!searchable && !showColumnMenu && !toolbar) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {searchable ? (
        <div className="relative w-full max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            aria-label={t('dataTable.search')}
            placeholder={searchPlaceholder ?? t('common.search')}
            value={globalFilter}
            onChange={(event) => table.setGlobalFilter(event.target.value)}
            className="pl-8"
          />
        </div>
      ) : null}
      <div className="ml-auto flex items-center gap-2">
        {toolbar}
        {showColumnMenu ? <ColumnMenu table={table} /> : null}
      </div>
    </div>
  );
}

const ARIA_SORT = { asc: 'ascending', desc: 'descending' } as const;

function SortIcon({ sorted }: { sorted: false | 'asc' | 'desc' }) {
  if (sorted === 'asc') return <ArrowUp className="size-3.5" aria-hidden />;
  if (sorted === 'desc') return <ArrowDown className="size-3.5" aria-hidden />;
  return <ArrowUpDown className="size-3.5 opacity-50" aria-hidden />;
}

interface HeaderCellProps<TData extends RowData> {
  table: DataTableInstance<TData>;
  header: HeaderOf<TData>;
}

function HeaderCellContent<TData extends RowData>({ table, header }: HeaderCellProps<TData>) {
  if (header.isPlaceholder) return null;
  if (!header.column.getCanSort()) return <table.FlexRender header={header} />;
  return (
    <button
      type="button"
      className="inline-flex items-center gap-1 rounded-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      onClick={header.column.getToggleSortingHandler()}
    >
      <table.FlexRender header={header} />
      <SortIcon sorted={header.column.getIsSorted()} />
    </button>
  );
}

function HeaderCell<TData extends RowData>({ table, header }: HeaderCellProps<TData>) {
  const sorted = header.column.getIsSorted();
  return (
    <th
      scope="col"
      aria-sort={sorted === false ? undefined : ARIA_SORT[sorted]}
      className="h-10 px-3 text-left align-middle font-medium whitespace-nowrap text-muted-foreground"
    >
      <HeaderCellContent table={table} header={header} />
    </th>
  );
}

export function DataTableHead<TData extends RowData>({
  table,
}: {
  table: DataTableInstance<TData>;
}) {
  return (
    <thead className="border-b bg-muted/50">
      {table.getHeaderGroups().map((group) => (
        <tr key={group.id}>
          {group.headers.map((header) => (
            <HeaderCell key={header.id} table={table} header={header} />
          ))}
        </tr>
      ))}
    </thead>
  );
}

export interface DataTableBodyProps<TData extends RowData> {
  table: DataTableInstance<TData>;
  loading: boolean;
  error: ReactNode;
  onRetry: (() => void) | undefined;
  skeletonRows: number;
  emptyTitle: ReactNode | undefined;
  emptyDescription: ReactNode;
  emptyAction: ReactNode;
}

function MessageRow({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan}>{children}</td>
    </tr>
  );
}

function LoadingRows({ rows, columns }: { rows: number; columns: number }) {
  return Array.from({ length: rows }, (_, index) => (
    <tr key={index} className="border-b last:border-0" data-testid="loading-row">
      {Array.from({ length: columns }, (__, cell) => (
        <td key={cell} className="p-3">
          <Skeleton className="h-4 w-full" />
        </td>
      ))}
    </tr>
  ));
}

export function DataTableBody<TData extends RowData>({
  table,
  loading,
  error,
  onRetry,
  skeletonRows,
  emptyTitle,
  emptyDescription,
  emptyAction,
}: DataTableBodyProps<TData>) {
  const t = useUiT();
  const rows = table.getRowModel().rows;
  const columnCount = table.getVisibleLeafColumns().length;
  if (error) {
    return (
      <MessageRow colSpan={columnCount}>
        <ErrorState description={typeof error === 'string' ? error : undefined} onRetry={onRetry} />
      </MessageRow>
    );
  }
  if (loading) return <LoadingRows rows={skeletonRows} columns={columnCount} />;
  if (rows.length === 0) {
    return (
      <MessageRow colSpan={columnCount}>
        <EmptyState
          title={emptyTitle ?? t('common.noResults')}
          description={emptyDescription}
          action={emptyAction}
        />
      </MessageRow>
    );
  }
  return rows.map((row) => (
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
  ));
}

export interface DataTablePaginationProps<TData extends RowData> {
  table: DataTableInstance<TData>;
  pageIndex: number;
  pageSize: number;
  pageSizeOptions: number[];
  rowCount: number | undefined;
  selectedCount: number | null;
}

function ResultSummary({ total, selectedCount }: { total: number; selectedCount: number | null }) {
  const t = useUiT();
  const selected =
    selectedCount === null ? '' : `${t('dataTable.selected', { count: selectedCount })} · `;
  return (
    <div aria-live="polite">
      {selected}
      {t('dataTable.results', { count: total })}
    </div>
  );
}

export function DataTablePagination<TData extends RowData>({
  table,
  pageIndex,
  pageSize,
  pageSizeOptions,
  rowCount,
  selectedCount,
}: DataTablePaginationProps<TData>) {
  const t = useUiT();
  const pageCount = Math.max(table.getPageCount(), 1);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
      <ResultSummary total={rowCount ?? table.getRowCount()} selectedCount={selectedCount} />
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <span>{t('dataTable.rows')}</span>
          <Select
            value={String(pageSize)}
            onValueChange={(value) => table.setPageSize(Number(value))}
          >
            <SelectTrigger className="h-8 w-20" aria-label={t('dataTable.rowsPerPage')}>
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
        <span>{t('dataTable.pageOf', { page: pageIndex + 1, count: pageCount })}</span>
        <div className="flex gap-1">
          <Button
            variant="outline"
            size="sm"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
          >
            {t('dataTable.previous')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
          >
            {t('dataTable.next')}
          </Button>
        </div>
      </div>
    </div>
  );
}
