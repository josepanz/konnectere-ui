import type { Meta, StoryObj } from '@storybook/react-vite';
import { Mail } from 'lucide-react';
import { Button } from './button';
import { IconButton } from './icon-button';

const meta = {
  title: 'Primitivos/Button',
  component: Button,
  args: { children: 'Guardar' },
  argTypes: {
    variant: {
      control: 'select',
      options: ['default', 'destructive', 'outline', 'secondary', 'ghost', 'link'],
    },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
  },
} satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Destructive: Story = { args: { variant: 'destructive', children: 'Eliminar' } };
export const Outline: Story = { args: { variant: 'outline' } };
export const Loading: Story = { args: { loading: true, children: 'Enviando' } };
export const WithIcon: Story = {
  render: (args) => (
    <Button {...args}>
      <Mail className="size-4" aria-hidden /> Enviar correo
    </Button>
  ),
};
export const Icon: Story = {
  render: () => (
    <IconButton aria-label="Correo" variant="outline">
      <Mail className="size-4" aria-hidden />
    </IconButton>
  ),
};
