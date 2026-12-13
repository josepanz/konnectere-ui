import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './accordion';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  ConfirmDialog,
} from './alert-dialog';
import { Combobox } from './combobox';
import { DatePicker } from './date-picker';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './dialog';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from './dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from './popover';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from './select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from './sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './tabs';
import { Toaster, toast } from './toast';
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip';

describe('Dialog', () => {
  it('abre, muestra contenido accesible y cierra', async () => {
    render(
      <Dialog>
        <DialogTrigger>Abrir</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Título</DialogTitle>
            <DialogDescription>Descripción</DialogDescription>
          </DialogHeader>
          <DialogFooter>pie</DialogFooter>
        </DialogContent>
      </Dialog>,
    );
    await userEvent.click(screen.getByText('Abrir'));
    expect(await screen.findByRole('dialog', { name: 'Título' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
  it('hideClose oculta el botón de cierre', async () => {
    render(
      <Dialog defaultOpen>
        <DialogContent hideClose>
          <DialogTitle>T</DialogTitle>
          <DialogDescription>d</DialogDescription>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.queryByRole('button', { name: 'Cerrar' })).not.toBeInTheDocument();
  });
});

describe('AlertDialog / ConfirmDialog', () => {
  it('AlertDialog compone acciones', async () => {
    const onAction = vi.fn();
    render(
      <AlertDialog>
        <AlertDialogTrigger>Borrar</AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Seguro?</AlertDialogTitle>
            <AlertDialogDescription>No se puede deshacer</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>No</AlertDialogCancel>
            <AlertDialogAction onClick={onAction}>Sí</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>,
    );
    await userEvent.click(screen.getByText('Borrar'));
    await userEvent.click(await screen.findByRole('button', { name: 'Sí' }));
    expect(onAction).toHaveBeenCalled();
  });
  it('ConfirmDialog espera onConfirm asíncrono y cierra', async () => {
    const onConfirm = vi.fn(() => Promise.resolve());
    render(
      <ConfirmDialog
        trigger={<button>Eliminar</button>}
        title="Eliminar registro"
        description="Irreversible"
        tone="destructive"
        confirmLabel="Eliminar ya"
        onConfirm={onConfirm}
      />,
    );
    await userEvent.click(screen.getByText('Eliminar'));
    await userEvent.click(await screen.findByRole('button', { name: 'Eliminar ya' }));
    expect(onConfirm).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
  });
  it('ConfirmDialog con onConfirm que rechaza queda abierto, desbloquea y no genera unhandled rejection', async () => {
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    const error = new Error('falla');
    const onConfirm = vi.fn(() => Promise.reject(error));
    const onError = vi.fn();
    render(
      <ConfirmDialog
        trigger={<button>Eliminar</button>}
        title="Eliminar registro"
        confirmLabel="Eliminar ya"
        onConfirm={onConfirm}
        onError={onError}
      />,
    );
    await userEvent.click(screen.getByText('Eliminar'));
    await userEvent.click(await screen.findByRole('button', { name: 'Eliminar ya' }));
    await waitFor(() => expect(onError).toHaveBeenCalledWith(error));
    await new Promise((resolve) => setTimeout(resolve, 20));
    process.off('unhandledRejection', unhandled);
    expect(unhandled).not.toHaveBeenCalled();
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Eliminar ya' })).toBeEnabled();
  });
  it('ConfirmDialog controlado y cancelar', async () => {
    const onOpenChange = vi.fn();
    render(
      <ConfirmDialog open onOpenChange={onOpenChange} title="T" onConfirm={() => undefined} />,
    );
    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

describe('Sheet', () => {
  it('abre en el lado indicado', async () => {
    render(
      <Sheet>
        <SheetTrigger>Panel</SheetTrigger>
        <SheetContent side="left">
          <SheetHeader>
            <SheetTitle>Filtros</SheetTitle>
            <SheetDescription>desc</SheetDescription>
          </SheetHeader>
          <SheetFooter>pie</SheetFooter>
        </SheetContent>
      </Sheet>,
    );
    await userEvent.click(screen.getByText('Panel'));
    expect(await screen.findByRole('dialog', { name: 'Filtros' })).toHaveClass('left-0');
  });
});

describe('Popover y Tooltip', () => {
  it('Popover muestra contenido al abrir', async () => {
    render(
      <Popover>
        <PopoverTrigger>Info</PopoverTrigger>
        <PopoverContent>Contenido pop</PopoverContent>
      </Popover>,
    );
    await userEvent.click(screen.getByText('Info'));
    expect(await screen.findByText('Contenido pop')).toBeInTheDocument();
  });
  it('Tooltip aparece al enfocar', async () => {
    render(
      <Tooltip>
        <TooltipTrigger>Ayuda</TooltipTrigger>
        <TooltipContent>Texto ayuda</TooltipContent>
      </Tooltip>,
    );
    await userEvent.tab();
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Texto ayuda');
  });
});

describe('DropdownMenu', () => {
  it('ejecuta items, checkbox y radio', async () => {
    const onSelect = vi.fn();
    const onCheck = vi.fn();
    const onRadio = vi.fn();
    render(
      <DropdownMenu>
        <DropdownMenuTrigger>Menú</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuLabel>Etiqueta</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem onSelect={onSelect}>
              Editar <DropdownMenuShortcut>⌘E</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive">Borrar</DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuCheckboxItem checked onCheckedChange={onCheck}>
            Activo
          </DropdownMenuCheckboxItem>
          <DropdownMenuRadioGroup value="a" onValueChange={onRadio}>
            <DropdownMenuRadioItem value="a">A</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="b">B</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>Más</DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem>Sub</DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    await userEvent.click(screen.getByText('Menú'));
    await userEvent.click(await screen.findByRole('menuitem', { name: /Editar/ }));
    expect(onSelect).toHaveBeenCalled();
    await userEvent.click(screen.getByText('Menú'));
    await userEvent.click(await screen.findByRole('menuitemcheckbox', { name: 'Activo' }));
    expect(onCheck).toHaveBeenCalledWith(false);
    await userEvent.click(screen.getByText('Menú'));
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'B' }));
    expect(onRadio).toHaveBeenCalledWith('b');
  });
});

describe('Select', () => {
  it('elige una opción', async () => {
    const onValueChange = vi.fn();
    render(
      <Select onValueChange={onValueChange}>
        <SelectTrigger aria-label="Rol">
          <SelectValue placeholder="Elegir" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>Roles</SelectLabel>
            <SelectItem value="admin">Admin</SelectItem>
            <SelectSeparator />
            <SelectItem value="user">Usuario</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>,
    );
    await userEvent.click(screen.getByRole('combobox', { name: 'Rol' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Usuario' }));
    expect(onValueChange).toHaveBeenCalledWith('user');
  });
});

describe('Tabs y Accordion', () => {
  it('Tabs cambia de panel', async () => {
    render(
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">Uno</TabsTrigger>
          <TabsTrigger value="b">Dos</TabsTrigger>
        </TabsList>
        <TabsContent value="a">Panel A</TabsContent>
        <TabsContent value="b">Panel B</TabsContent>
      </Tabs>,
    );
    await userEvent.click(screen.getByRole('tab', { name: 'Dos' }));
    expect(screen.getByText('Panel B')).toBeVisible();
  });
  it('Accordion expande', async () => {
    render(
      <Accordion type="single" collapsible>
        <AccordionItem value="x">
          <AccordionTrigger>Pregunta</AccordionTrigger>
          <AccordionContent>Respuesta</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Pregunta' }));
    expect(screen.getByText('Respuesta')).toBeVisible();
  });
});

describe('Combobox', () => {
  const options = [
    { value: 'py', label: 'Paraguay' },
    { value: 'ar', label: 'Argentina' },
    { value: 'br', label: 'Brasil', disabled: true },
  ];
  function Harness() {
    const [value, setValue] = useState<string | undefined>();
    return <Combobox options={options} value={value} onValueChange={setValue} />;
  }
  it('filtra por búsqueda y selecciona', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByRole('combobox'));
    await userEvent.type(await screen.findByPlaceholderText('Buscar…'), 'ntin');
    expect(screen.queryByText('Paraguay')).not.toBeInTheDocument();
    await userEvent.click(screen.getByText('Argentina'));
    expect(screen.getByRole('combobox')).toHaveTextContent('Argentina');
  });
  it('muestra vacío sin coincidencias', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByRole('combobox'));
    await userEvent.type(await screen.findByPlaceholderText('Buscar…'), 'zzz');
    expect(screen.getByText('Sin resultados')).toBeInTheDocument();
  });
  it('limpia al reelegir la opción activa', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByRole('combobox'));
    await userEvent.click(await screen.findByText('Paraguay'));
    await userEvent.click(screen.getByRole('combobox'));
    await userEvent.click(within(await screen.findByRole('listbox')).getByText('Paraguay'));
    expect(screen.getByRole('combobox')).toHaveTextContent('Seleccionar…');
  });
});

describe('DatePicker', () => {
  it('selecciona una fecha', async () => {
    const onChange = vi.fn();
    render(<DatePicker value={new Date(2026, 0, 15)} onChange={onChange} />);
    expect(screen.getByRole('button')).toHaveTextContent('2026');
    await userEvent.click(screen.getByRole('button'));
    await userEvent.click(await screen.findByRole('button', { name: /20 de enero/i }));
    expect(onChange).toHaveBeenCalled();
    expect((onChange.mock.calls[0]?.[0] as Date).getDate()).toBe(20);
  });
  it('muestra placeholder sin valor', () => {
    render(<DatePicker placeholder="Elegí día" />);
    expect(screen.getByRole('button')).toHaveTextContent('Elegí día');
  });
});

describe('Toaster', () => {
  it('muestra un toast', async () => {
    render(<Toaster />);
    toast('Guardado');
    expect(await screen.findByText('Guardado')).toBeInTheDocument();
  });
});
