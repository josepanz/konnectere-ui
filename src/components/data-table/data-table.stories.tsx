import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { createDataTableColumns, DataTable } from './data-table';

interface Contact {
  id: string;
  name: string;
  email: string;
  status: 'activo' | 'inactivo';
}

const helper = createDataTableColumns<Contact>();
const columns = helper.columns([
  helper.accessor('name', { header: 'Nombre' }),
  helper.accessor('email', { header: 'Correo' }),
  helper.accessor('status', {
    header: 'Estado',
    cell: (info) => (
      <Badge variant={info.getValue() === 'activo' ? 'success' : 'secondary'}>
        {info.getValue()}
      </Badge>
    ),
  }),
]);

const rows: Contact[] = Array.from({ length: 47 }, (_, index) => ({
  id: String(index + 1),
  name: `Contacto ${index + 1}`,
  email: `contacto${index + 1}@example.com`,
  status: index % 3 === 0 ? 'inactivo' : 'activo',
}));

const meta = {
  title: 'Datos/DataTable',
  component: DataTable<Contact>,
  args: { columns, data: rows, getRowId: (row: Contact) => row.id, 'aria-label': 'Contactos' },
} satisfies Meta<typeof DataTable<Contact>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Full: Story = {
  args: {
    searchable: true,
    columnVisibility: true,
    enableRowSelection: true,
    toolbar: <Button size="sm">Nuevo</Button>,
  },
};
export const Loading: Story = { args: { loading: true } };
export const Empty: Story = {
  args: { data: [], emptyTitle: 'Sin contactos', emptyDescription: 'Creá el primero.' },
};
export const WithError: Story = {
  args: { error: 'No se pudo cargar la lista', onRetry: () => undefined },
};
