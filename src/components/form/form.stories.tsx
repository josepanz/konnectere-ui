import type { Meta, StoryObj } from '@storybook/react-vite';
import { useForm } from 'react-hook-form';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from './form';

const meta: Meta = { title: 'Formularios/Form' };
export default meta;
type Story = StoryObj;

interface Values {
  email: string;
}

function Demo() {
  const form = useForm<Values>({ defaultValues: { email: '' } });
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(() => undefined)} className="grid max-w-sm gap-4">
        <FormField
          control={form.control}
          name="email"
          rules={{
            required: 'El correo es obligatorio',
            pattern: { value: /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/, message: 'Correo inválido' },
          }}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Correo</FormLabel>
              <FormControl>
                <Input placeholder="ana@example.com" {...field} />
              </FormControl>
              <FormDescription>Lo usaremos para avisarte.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit">Enviar</Button>
      </form>
    </Form>
  );
}

export const WithValidation: Story = { render: () => <Demo /> };
