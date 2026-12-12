import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './button';
import { ConfirmDialog } from './alert-dialog';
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
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from './popover';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from './sheet';
import { Toaster, toast } from './toast';
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip';

const meta: Meta = { title: 'Primitivos/Overlays' };
export default meta;
type Story = StoryObj;

export const DialogBasic: Story = {
  render: () => (
    <Dialog>
      <DialogTrigger asChild>
        <Button>Abrir diálogo</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar perfil</DialogTitle>
          <DialogDescription>Actualizá tus datos.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button>Guardar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
};
export const Confirm: Story = {
  render: () => (
    <ConfirmDialog
      trigger={<Button variant="destructive">Eliminar</Button>}
      title="¿Eliminar el registro?"
      description="Esta acción no se puede deshacer."
      tone="destructive"
      confirmLabel="Eliminar"
      onConfirm={() => new Promise((resolve) => setTimeout(resolve, 600))}
    />
  ),
};
export const SheetSide: Story = {
  render: () => (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline">Abrir panel</Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Filtros</SheetTitle>
          <SheetDescription>Refiná los resultados.</SheetDescription>
        </SheetHeader>
      </SheetContent>
    </Sheet>
  ),
};
export const PopoverBasic: Story = {
  render: () => (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline">Más info</Button>
      </PopoverTrigger>
      <PopoverContent>Contenido flotante.</PopoverContent>
    </Popover>
  ),
};
export const TooltipBasic: Story = {
  render: () => (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="outline">Pasá el mouse</Button>
      </TooltipTrigger>
      <TooltipContent>Texto de ayuda</TooltipContent>
    </Tooltip>
  ),
};
export const Menu: Story = {
  render: () => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline">Acciones</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuLabel>Registro</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem>Editar</DropdownMenuItem>
        <DropdownMenuItem variant="destructive">Eliminar</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
};
export const Toast: Story = {
  render: () => (
    <>
      <Toaster />
      <Button onClick={() => toast.success('Cambios guardados')}>Mostrar toast</Button>
    </>
  ),
};
