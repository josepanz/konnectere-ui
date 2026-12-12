import type { Meta, StoryObj } from '@storybook/react-vite';
import { Inbox } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from './alert';
import { Avatar, AvatarFallback } from './avatar';
import { Badge } from './badge';
import { Button } from './button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from './card';
import { EmptyState } from './empty-state';
import { ErrorState } from './error-state';
import { Separator } from './separator';
import { Skeleton } from './skeleton';
import { Spinner } from './spinner';

const meta = { title: 'Primitivos/Visualización', component: Card } satisfies Meta<typeof Card>;
export default meta;
type Story = StoryObj<typeof meta>;

export const CardBasic: Story = {
  render: () => (
    <Card className="max-w-sm">
      <CardHeader>
        <CardTitle>Resumen</CardTitle>
        <CardDescription>Actividad de la semana</CardDescription>
      </CardHeader>
      <CardContent>Contenido de la tarjeta.</CardContent>
      <CardFooter>
        <Button size="sm">Ver detalle</Button>
      </CardFooter>
    </Card>
  ),
};
export const Badges: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      {(
        ['default', 'secondary', 'outline', 'destructive', 'success', 'warning', 'info'] as const
      ).map((variant) => (
        <Badge key={variant} variant={variant}>
          {variant}
        </Badge>
      ))}
    </div>
  ),
};
export const Avatars: Story = {
  render: () => (
    <Avatar>
      <AvatarFallback>AP</AvatarFallback>
    </Avatar>
  ),
};
export const Alerts: Story = {
  render: () => (
    <div className="grid max-w-lg gap-3">
      {(['default', 'info', 'success', 'warning', 'destructive'] as const).map((variant) => (
        <Alert key={variant} variant={variant}>
          <AlertTitle>Aviso {variant}</AlertTitle>
          <AlertDescription>Descripción del mensaje.</AlertDescription>
        </Alert>
      ))}
    </div>
  ),
};
export const Loading: Story = {
  render: () => (
    <div className="grid max-w-xs gap-3">
      <Spinner />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-2/3" />
      <Separator />
    </div>
  ),
};
export const Empty: Story = {
  render: () => (
    <EmptyState
      icon={<Inbox className="size-6" aria-hidden />}
      title="Sin mensajes"
      description="Cuando recibas uno aparecerá aquí."
      action={<Button>Redactar</Button>}
    />
  ),
};
export const Error: Story = { render: () => <ErrorState onRetry={() => undefined} /> };
