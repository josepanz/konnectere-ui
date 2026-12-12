import type { Meta, StoryObj } from '@storybook/react-vite';
import { Checkbox } from './checkbox';
import { Input } from './input';
import { Label } from './label';
import { RadioGroup, RadioGroupItem } from './radio-group';
import { Switch } from './switch';
import { Textarea } from './textarea';

const meta = {
  title: 'Primitivos/Campos',
  component: Input,
  args: { placeholder: 'Escribí aquí' },
} satisfies Meta<typeof Input>;
export default meta;
type Story = StoryObj<typeof meta>;

export const TextInput: Story = {
  render: (args) => (
    <div className="grid max-w-sm gap-2">
      <Label htmlFor="nombre">Nombre</Label>
      <Input id="nombre" {...args} />
    </div>
  ),
};
export const Invalid: Story = { args: { invalid: true, defaultValue: 'valor inválido' } };
export const TextareaField: Story = {
  render: () => <Textarea className="max-w-sm" placeholder="Comentarios" />,
};
export const CheckboxField: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      <Checkbox id="acepto" />
      <Label htmlFor="acepto">Acepto los términos</Label>
    </div>
  ),
};
export const SwitchField: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      <Switch id="notif" />
      <Label htmlFor="notif">Notificaciones</Label>
    </div>
  ),
};
export const RadioField: Story = {
  render: () => (
    <RadioGroup defaultValue="a" aria-label="Plan">
      <div className="flex items-center gap-2">
        <RadioGroupItem value="a" id="ra" />
        <Label htmlFor="ra">Básico</Label>
      </div>
      <div className="flex items-center gap-2">
        <RadioGroupItem value="b" id="rb" />
        <Label htmlFor="rb">Pro</Label>
      </div>
    </RadioGroup>
  ),
};
