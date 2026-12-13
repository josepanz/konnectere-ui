import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Alert, AlertDescription, AlertTitle } from './alert';
import { Avatar, AvatarFallback, getInitials } from './avatar';
import { Badge } from './badge';
import {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from './breadcrumb';
import { Button } from './button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from './card';
import { Checkbox } from './checkbox';
import { EmptyState } from './empty-state';
import { ErrorState } from './error-state';
import { IconButton } from './icon-button';
import { Input } from './input';
import { Label } from './label';
import { Pagination, getPageItems } from './pagination';
import { RadioGroup, RadioGroupItem } from './radio-group';
import { Separator } from './separator';
import { Skeleton } from './skeleton';
import { Spinner } from './spinner';
import { Switch } from './switch';
import { Textarea } from './textarea';

describe('Button', () => {
  it('dispara onClick y usa type=button por defecto', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Guardar</Button>);
    const button = screen.getByRole('button', { name: 'Guardar' });
    expect(button).toHaveAttribute('type', 'button');
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });
  it('loading deshabilita y muestra spinner', () => {
    render(<Button loading>Enviar</Button>);
    expect(screen.getByRole('button')).toBeDisabled();
    expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('status', { name: 'Cargando' })).toBeInTheDocument();
  });
  it('aplica variantes y tamaños con tokens', () => {
    render(
      <Button variant="destructive" size="lg">
        Borrar
      </Button>,
    );
    expect(screen.getByRole('button')).toHaveClass('bg-destructive', 'h-11');
  });
  it('asChild compone con otro elemento', () => {
    render(
      <Button asChild>
        <a href="/x">Ir</a>
      </Button>,
    );
    expect(screen.getByRole('link', { name: 'Ir' })).toHaveAttribute('href', '/x');
  });
  it('asChild respeta disabled: aria-disabled, sin foco y sin onClick', async () => {
    const onClick = vi.fn();
    render(
      <Button asChild disabled onClick={onClick}>
        <a href="/x">Ir</a>
      </Button>,
    );
    const link = screen.getByRole('link', { name: 'Ir' });
    expect(link).toHaveAttribute('aria-disabled', 'true');
    expect(link).toHaveAttribute('tabindex', '-1');
    fireEvent.click(link);
    expect(onClick).not.toHaveBeenCalled();
  });
  it('asChild respeta loading: aria-busy, spinner y sin onClick', () => {
    const onClick = vi.fn();
    render(
      <Button asChild loading onClick={onClick}>
        <a href="/x">Ir</a>
      </Button>,
    );
    const link = screen.getByRole('link', { name: /Ir/ });
    expect(link).toHaveAttribute('aria-busy', 'true');
    expect(link).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('status', { name: 'Cargando' })).toBeInTheDocument();
    fireEvent.click(link);
    expect(onClick).not.toHaveBeenCalled();
  });
  it('asChild habilitado conserva onClick', () => {
    const onClick = vi.fn();
    render(
      <Button asChild onClick={onClick}>
        <a href="/x">Ir</a>
      </Button>,
    );
    fireEvent.click(screen.getByRole('link', { name: 'Ir' }));
    expect(onClick).toHaveBeenCalledOnce();
  });
  it('reenvía ref como prop', () => {
    const ref = createRef<HTMLButtonElement>();
    render(<Button ref={ref}>R</Button>);
    expect(ref.current).toBeInstanceOf(HTMLButtonElement);
  });
});

describe('IconButton', () => {
  it('exige y expone nombre accesible', () => {
    render(<IconButton aria-label="Cerrar">x</IconButton>);
    expect(screen.getByRole('button', { name: 'Cerrar' })).toBeInTheDocument();
  });
});

describe('campos', () => {
  it('Input y Textarea marcan invalid', () => {
    render(
      <>
        <Input aria-label="a" invalid />
        <Textarea aria-label="b" invalid />
      </>,
    );
    expect(screen.getByLabelText('a')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('b')).toHaveAttribute('aria-invalid', 'true');
  });
  it('Label asocia con el control', async () => {
    render(
      <>
        <Label htmlFor="n">Nombre</Label>
        <Input id="n" />
      </>,
    );
    await userEvent.type(screen.getByLabelText('Nombre'), 'Ana');
    expect(screen.getByLabelText('Nombre')).toHaveValue('Ana');
  });
  it('Checkbox alterna', async () => {
    const onChange = vi.fn();
    render(<Checkbox aria-label="ok" onCheckedChange={onChange} />);
    await userEvent.click(screen.getByRole('checkbox'));
    expect(onChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole('checkbox')).toBeChecked();
  });
  it('Checkbox indeterminado', () => {
    render(<Checkbox aria-label="i" checked="indeterminate" />);
    expect(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'mixed');
  });
  it('Switch alterna', async () => {
    render(<Switch aria-label="s" />);
    await userEvent.click(screen.getByRole('switch'));
    expect(screen.getByRole('switch')).toBeChecked();
  });
  it('RadioGroup selecciona', async () => {
    const onValueChange = vi.fn();
    render(
      <RadioGroup onValueChange={onValueChange} aria-label="g">
        <RadioGroupItem value="a" aria-label="A" />
        <RadioGroupItem value="b" aria-label="B" />
      </RadioGroup>,
    );
    await userEvent.click(screen.getByRole('radio', { name: 'B' }));
    expect(onValueChange).toHaveBeenCalledWith('b');
  });
});

describe('presentación', () => {
  it('Badge aplica variante', () => {
    render(<Badge variant="success">ok</Badge>);
    expect(screen.getByText('ok')).toHaveClass('bg-success');
  });
  it('Avatar muestra fallback con iniciales', () => {
    render(
      <Avatar>
        <AvatarFallback>{getInitials('Ana María López')}</AvatarFallback>
      </Avatar>,
    );
    expect(screen.getByText('AM')).toBeInTheDocument();
    expect(getInitials('  ')).toBe('');
  });
  it('Card compone secciones', () => {
    render(
      <Card>
        <CardHeader>
          <CardTitle>T</CardTitle>
          <CardDescription>D</CardDescription>
        </CardHeader>
        <CardContent>C</CardContent>
        <CardFooter>F</CardFooter>
      </Card>,
    );
    expect(screen.getByRole('heading', { level: 3, name: 'T' })).toBeInTheDocument();
    expect(screen.getByText('F')).toBeInTheDocument();
  });
  it('CardTitle admite `as` para elegir el nivel de encabezado', () => {
    render(<CardTitle as="h1">Título</CardTitle>);
    expect(screen.getByRole('heading', { level: 1, name: 'Título' })).toBeInTheDocument();
  });
  it('Separator orienta y Skeleton/Spinner renderizan', () => {
    const { container } = render(
      <>
        <Separator orientation="vertical" />
        <Skeleton data-testid="sk" />
        <Spinner size="lg" label="Espere" />
      </>,
    );
    expect(container.querySelector('[data-slot="separator"]')).toHaveClass('w-px');
    expect(screen.getByTestId('sk')).toHaveClass('animate-pulse');
    expect(screen.getByRole('status', { name: 'Espere' })).toBeInTheDocument();
  });
  it('Alert tiene role alert', () => {
    render(
      <Alert variant="warning">
        <AlertTitle>Ojo</AlertTitle>
        <AlertDescription>Detalle</AlertDescription>
      </Alert>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('OjoDetalle');
  });
  it('EmptyState y ErrorState', async () => {
    const onRetry = vi.fn();
    render(
      <>
        <EmptyState icon={<i />} title="Vacío" description="Nada" action={<button>Crear</button>} />
        <ErrorState onRetry={onRetry} />
      </>,
    );
    expect(screen.getByText('Vacío')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Crear' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(onRetry).toHaveBeenCalled();
  });
  it('Breadcrumb marca la página actual', () => {
    render(
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/">Inicio</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbEllipsis />
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <span>Hijo</span>
            </BreadcrumbLink>
            <BreadcrumbPage>Actual</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>,
    );
    expect(screen.getByRole('navigation', { name: 'Migas de pan' })).toBeInTheDocument();
    expect(screen.getByText('Actual')).toHaveAttribute('aria-current', 'page');
  });
});

describe('Pagination', () => {
  it('calcula items con elipsis', () => {
    expect(getPageItems(1, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(getPageItems(1, 20)).toEqual([1, 2, 'ellipsis', 20]);
    expect(getPageItems(10, 20)).toEqual([1, 'ellipsis', 9, 10, 11, 'ellipsis', 20]);
    expect(getPageItems(20, 20)).toEqual([1, 'ellipsis', 19, 20]);
  });
  it('navega y deshabilita extremos', async () => {
    const onPageChange = vi.fn();
    render(<Pagination page={1} pageCount={3} onPageChange={onPageChange} />);
    expect(screen.getByRole('button', { name: 'Página anterior' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Página 1' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Página 3' }));
    await userEvent.click(screen.getByRole('button', { name: 'Página siguiente' }));
    expect(onPageChange).toHaveBeenNthCalledWith(1, 3);
    expect(onPageChange).toHaveBeenNthCalledWith(2, 2);
  });
  it('muestra elipsis en rangos largos', () => {
    render(<Pagination page={10} pageCount={20} onPageChange={() => undefined} />);
    expect(screen.getAllByText('…')).toHaveLength(2);
  });
});
