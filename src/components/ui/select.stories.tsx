import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Combobox } from './combobox';
import { DatePicker } from './date-picker';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './select';

const meta: Meta = { title: 'Primitivos/Selección' };
export default meta;
type Story = StoryObj;

export const SelectBasic: Story = {
  render: () => (
    <Select>
      <SelectTrigger className="w-56" aria-label="Rol">
        <SelectValue placeholder="Elegir rol" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="admin">Administrador</SelectItem>
        <SelectItem value="editor">Editor</SelectItem>
        <SelectItem value="viewer">Lector</SelectItem>
      </SelectContent>
    </Select>
  ),
};

const countries = [
  { value: 'py', label: 'Paraguay' },
  { value: 'ar', label: 'Argentina' },
  { value: 'br', label: 'Brasil' },
  { value: 'uy', label: 'Uruguay' },
];

export const ComboboxSearch: Story = {
  render: () => {
    const [value, setValue] = useState<string | undefined>();
    return (
      <div className="w-64">
        <Combobox options={countries} value={value} onValueChange={setValue} placeholder="País" />
      </div>
    );
  },
};

export const DatePickerBasic: Story = {
  render: () => {
    const [date, setDate] = useState<Date | undefined>();
    return (
      <div className="w-64">
        <DatePicker value={date} onChange={setDate} />
      </div>
    );
  },
};
