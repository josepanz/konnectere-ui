import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { RowSelectionState } from '@tanstack/react-table';
import { createDataTableColumns, DataTable } from './data-table';

interface Person {
  id: string;
  name: string;
  age: number;
}

const helper = createDataTableColumns<Person>();
const columns = helper.columns([
  helper.accessor('name', { header: 'Nombre' }),
  helper.accessor('age', { header: 'Edad' }),
]);

const people: Person[] = [
  { id: '1', name: 'Carla', age: 31 },
  { id: '2', name: 'Alberto', age: 45 },
  { id: '3', name: 'Beatriz', age: 28 },
];

function bodyNames() {
  const rows = screen.getAllByRole('row').slice(1);
  return rows.map((row) => within(row).getAllByRole('cell')[0]?.textContent);
}

describe('DataTable', () => {
  it('renderiza filas y cabeceras', () => {
    render(<DataTable columns={columns} data={people} aria-label="Personas" />);
    expect(screen.getByRole('table', { name: 'Personas' })).toBeInTheDocument();
    expect(bodyNames()).toEqual(['Carla', 'Alberto', 'Beatriz']);
  });

  it('ordena al hacer click en la cabecera', async () => {
    render(<DataTable columns={columns} data={people} />);
    await userEvent.click(screen.getByRole('button', { name: /Nombre/ }));
    expect(bodyNames()).toEqual(['Alberto', 'Beatriz', 'Carla']);
    expect(screen.getByRole('columnheader', { name: /Nombre/ })).toHaveAttribute(
      'aria-sort',
      'ascending',
    );
    await userEvent.click(screen.getByRole('button', { name: /Nombre/ }));
    expect(bodyNames()).toEqual(['Carla', 'Beatriz', 'Alberto']);
  });

  it('filtra con la búsqueda global', async () => {
    render(<DataTable columns={columns} data={people} searchable />);
    await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar' }), 'bea');
    expect(bodyNames()).toEqual(['Beatriz']);
  });

  it('muestra estado vacío con acción', async () => {
    render(
      <DataTable
        columns={columns}
        data={[]}
        emptyTitle="Nada aquí"
        emptyAction={<button>Crear</button>}
      />,
    );
    expect(screen.getByText('Nada aquí')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Crear' })).toBeInTheDocument();
  });

  it('muestra loading con skeletons', () => {
    render(<DataTable columns={columns} data={[]} loading />);
    expect(screen.getAllByTestId('loading-row').length).toBeGreaterThan(0);
    expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true');
  });

  it('muestra error y permite reintentar', async () => {
    const onRetry = vi.fn();
    render(<DataTable columns={columns} data={[]} error="Falló la carga" onRetry={onRetry} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Falló la carga');
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(onRetry).toHaveBeenCalled();
  });

  it('pagina en cliente', async () => {
    const many = Array.from({ length: 25 }, (_, i) => ({
      id: String(i),
      name: `P${String(i).padStart(2, '0')}`,
      age: i,
    }));
    render(<DataTable columns={columns} data={many} initialPageSize={10} />);
    expect(screen.getAllByRole('row')).toHaveLength(11);
    expect(screen.getByText('Página 1 de 3')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(screen.getByText('Página 2 de 3')).toBeInTheDocument();
    expect(bodyNames()[0]).toBe('P10');
    await userEvent.click(screen.getByRole('button', { name: 'Anterior' }));
    expect(screen.getByText('Página 1 de 3')).toBeInTheDocument();
  });

  it('cambia el tamaño de página', async () => {
    const many = Array.from({ length: 25 }, (_, i) => ({ id: String(i), name: `P${i}`, age: i }));
    render(<DataTable columns={columns} data={many} />);
    await userEvent.click(screen.getByRole('combobox', { name: 'Filas por página' }));
    await userEvent.click(await screen.findByRole('option', { name: '20' }));
    await waitFor(() => expect(screen.getAllByRole('row')).toHaveLength(21));
  });

  it('paginación de servidor con estado controlado', async () => {
    const onPaginationChange = vi.fn();
    render(
      <DataTable
        columns={columns}
        data={people}
        manualPagination
        manualSorting
        rowCount={95}
        pagination={{ pageIndex: 0, pageSize: 10 }}
        onPaginationChange={onPaginationChange}
      />,
    );
    expect(screen.getByText('Página 1 de 10')).toBeInTheDocument();
    expect(screen.getByText('95 resultados')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(onPaginationChange).toHaveBeenCalled();
  });

  it('orden y búsqueda controlados', async () => {
    const onSortingChange = vi.fn();
    const onSearchChange = vi.fn();
    render(
      <DataTable
        columns={columns}
        data={people}
        manualSorting
        manualFiltering
        searchable
        searchValue=""
        onSearchChange={onSearchChange}
        sorting={[]}
        onSortingChange={onSortingChange}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: /Edad/ }));
    expect(onSortingChange).toHaveBeenCalled();
    await userEvent.type(screen.getByRole('searchbox'), 'x');
    expect(onSearchChange).toHaveBeenCalledWith('x');
  });

  it('selección de filas', async () => {
    function Harness() {
      const [selection, setSelection] = useState<RowSelectionState>({});
      return (
        <DataTable
          columns={columns}
          data={people}
          getRowId={(row) => row.id}
          enableRowSelection
          rowSelection={selection}
          onRowSelectionChange={(updater) =>
            setSelection((old) => (typeof updater === 'function' ? updater(old) : updater))
          }
        />
      );
    }
    render(<Harness />);
    await userEvent.click(screen.getAllByRole('checkbox', { name: 'Seleccionar fila' })[0]!);
    expect(screen.getByText(/1 seleccionada/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Seleccionar todas las filas' }));
    expect(screen.getByText(/3 seleccionadas/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Seleccionar todas las filas' }));
    expect(screen.getByText(/0 seleccionadas/)).toBeInTheDocument();
  });

  it('selección no controlada', async () => {
    render(<DataTable columns={columns} data={people} enableRowSelection />);
    await userEvent.click(screen.getAllByRole('checkbox', { name: 'Seleccionar fila' })[1]!);
    expect(screen.getByText(/1 seleccionada/)).toBeInTheDocument();
  });

  it('oculta columnas desde el menú', async () => {
    render(
      <DataTable
        columns={columns}
        data={people}
        columnVisibility
        toolbar={<span>extra</span>}
        disablePagination
      />,
    );
    expect(screen.getByText('extra')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Columnas/ }));
    await userEvent.click(await screen.findByRole('menuitemcheckbox', { name: 'Edad' }));
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('columnheader', { name: /Edad/ })).not.toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /Nombre/ })).toBeInTheDocument();
  });

  it('disablePagination muestra todas las filas aunque superen pageSize', () => {
    const many: Person[] = Array.from({ length: 25 }, (_, index) => ({
      id: String(index),
      name: `P${index}`,
      age: 20 + index,
    }));
    render(<DataTable columns={columns} data={many} disablePagination initialPageSize={10} />);
    expect(screen.getAllByRole('row').slice(1)).toHaveLength(25);
  });
});
