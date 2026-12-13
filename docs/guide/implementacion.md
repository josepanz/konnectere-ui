# Implementación: usar `@konnectere/ui` desde cero

Guía paso a paso para instalar el paquete en una aplicación nueva (shell o MFE), configurar estilos y tema, y armar un caso completo con `AppShell`, un formulario y una tabla. Los comandos usan **pnpm**. Las referencias de cada componente están en [referencia.md](./referencia.md).

## 0. Requisitos

| Requisito                                                                                                               | Fuente                                                        |
| ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Node.js `>=24` (campo `engines` del paquete). El repo fija la versión en `.nvmrc`.                                      | `package.json` (`engines`), `.nvmrc` del repo `konnectere-ui` |
| Paquete **sólo ESM** (`"type": "module"`, export `import`). Bundler o runtime ESM (Vite, Next, etc.). No hay `require`. | `package.json` (`type`, `exports`)                            |
| Acceso de lectura a GitHub Packages con un token (`read:packages`).                                                     | `README.md` del repo, sección Instalación                     |
| Peers: `react ^19.2.0`, `react-dom ^19.2.0`, `react-hook-form ^7.60.0`, `@tanstack/react-table ^9.3.0`.                 | `package.json` (`peerDependencies`)                           |
| Tailwind 4 **sólo** si querés compilar tus propias utilidades (ver §3).                                                 | `src/styles/theme.css`                                        |

## 1. Configurar el registro privado (`.npmrc`)

El paquete publicado se llama `@josepanz/konnectere-ui` y está en GitHub Packages. El código lo importa como `@konnectere/ui` mediante un **alias** de npm (ADR 0006 del repo de plataforma, citado en el README del repo `konnectere-ui`).

En el `.npmrc` **del proyecto** agregá el mapeo del scope:

```ini
@josepanz:registry=https://registry.example.com
```

El token **no** va en el `.npmrc` del proyecto. Según el README del repo, pnpm 12 ignora tokens con `${VAR}` en el `.npmrc` de proyecto. Guardalo en el `.npmrc` de usuario con la clave `//registry.example.com/:_authToken` (token con permiso `read:packages`). El valor no se documenta aquí ni se escribe en el repo.

En CI, el `.npmrc` del repo `konnectere-ui` referencia la variable de entorno `NODE_AUTH_TOKEN` (`${NODE_AUTH_TOKEN}`). Esa variable es la que tiene que existir en el entorno del job.

## 2. Instalar el paquete con el alias

Comando (pnpm):

```bash
pnpm add "@konnectere/ui@npm:@josepanz/konnectere-ui@^1.1.0" react@^19.2.0 react-dom@^19.2.0 react-hook-form@^7.60.0 @tanstack/react-table@^9.3.0
```

Entrada equivalente en `package.json`:

```json
{
  "dependencies": {
    "@konnectere/ui": "npm:@josepanz/konnectere-ui@^1.1.0",
    "@tanstack/react-table": "^9.3.0",
    "react": "^19.2.0",
    "react-dom": "^19.2.0",
    "react-hook-form": "^7.60.0"
  }
}
```

El patrón de alias es el mismo que usan los repos del ecosistema para sus herramientas de desarrollo. Por ejemplo, en `devDependencies` de `konnectere-ui`:

```json
"devDependencies": {
  "@konnectere/eslint-config": "npm:@josepanz/konnectere-eslint-config@^1.5.0",
  "@konnectere/tsconfig": "npm:@josepanz/konnectere-tsconfig@^1.5.0"
}
```

La versión `^1.1.0` es la primera con i18n y marca desde configuración. Los consumidores deben apuntar siempre a versiones estables (`latest`), nunca a `beta` o `next`, y alinear el rango al publicar cambios.

Verificá la instalación:

```bash
pnpm ls @konnectere/ui
```

Las dependencias propias del paquete (`radix-ui`, `lucide-react`, `sonner`, `cmdk`, `react-day-picker`, `class-variance-authority`, `clsx`, `tailwind-merge`) se instalan solas (`package.json` `dependencies`). No hace falta agregarlas.

## 3. Importar los estilos

Elegí **una** de las dos opciones. No combines ambas en la misma app.

### Opción A: sin Tailwind propio (CSS compilado)

Importá el CSS ya compilado (tokens, base, utilidades de los componentes y preflight) en el punto de entrada, antes de tus propios estilos:

```ts
// src/main.tsx
import '@konnectere/ui/styles.css';
```

Fuente del subpath: `package.json` `exports` (`./styles.css` → `dist/styles.css`).

### Opción B: con Tailwind 4 propio

Importá los tokens y mapeá la fuente de clases del paquete en tu CSS de entrada. La ruta de `@source` es relativa al archivo CSS:

```css
/* src/app.css */
@import 'tailwindcss';
@import '@konnectere/ui/theme.css';
@source '../node_modules/@konnectere/ui/dist';
```

Ese es el patrón real del shell (`konnectere-shell/src/app.css`), salvo que el shell agrega más `@source` para otros paquetes. Si tu `node_modules` no está bajo la raíz del CSS, ajustá la ruta.

Con esta opción no se incluye `base.css` (fondo y tipografía de `body`). Si los necesitás, copiá esas reglas en tu CSS. Ver [Limitaciones](./referencia.md#limitaciones-conocidas), punto 13.

### Marcas sin JavaScript (opcional)

Si necesitás una marca antes de que cargue JS (por ejemplo, para evitar un parpadeo), importá el CSS de la marca incluida y poné el atributo en `<html>`:

```ts
import '@konnectere/ui/brands/emerald.css';
```

```html
<html data-knx-brand="emerald"></html>
```

Las marcas publicadas son `default`, `emerald` y `slate-corporate` (`dist/brands/`). Para una marca propia, generá su CSS con `brandToCss` (ver [referencia.md §2.4](./referencia.md#24-brandtocss-y-brand_attribute)).

## 4. `ThemeProvider` en la raíz

Montá `ThemeProvider` **una vez**, en la raíz de la aplicación (en el shell, o en el MFE que sea la raíz de su árbol). `Toaster` también va ahí, una sola vez. `TooltipProvider` es opcional con este paquete: cada `Tooltip` crea su propio provider con su `delayDuration` (ver [limitación 11](./referencia.md#limitaciones-conocidas)), así que el provider externo no cambia sus tiempos.

```tsx
import '@konnectere/ui/styles.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ThemeProvider, Toaster, TooltipProvider, brands, defaultBrand } from '@konnectere/ui';
import { App, ContactsPage } from './impl-app';

const container = document.getElementById('root');
if (!container) throw new Error('Falta el elemento #root');

createRoot(container).render(
  <StrictMode>
    <ThemeProvider brand={defaultBrand} brands={brands} mode="system">
      <TooltipProvider>
        <App>
          <ContactsPage />
        </App>
        <Toaster position="top-right" />
      </TooltipProvider>
    </ThemeProvider>
  </StrictMode>,
);
```

Notas del ejemplo:

- `brand` define la marca inicial; `brands` la lista del selector. Si omitís `brands` se usan las tres incluidas.
- `mode="system"` sigue `prefers-color-scheme`. El modo elegido por el usuario se guarda en `localStorage` bajo `knx:ui:mode` y tiene prioridad sobre `mode`.
- Para reiniciar la preferencia del usuario en pruebas, borrá las claves `knx:ui:brand` y `knx:ui:mode` (o usá `storageKey` propio y `disablePersistence`).

### Cómo fluye el tema

El diagrama de cascada de tokens y el orden de la marca, el modo y los componentes está en [referencia.md §2.1](./referencia.md#21-flujo-de-theming).

## 5. Caso de uso completo: `AppShell`, formulario y tabla

Este caso arma una página de CRM mínima:

- `App` (en `src/app.tsx`) es el layout: `AppShell` con `Sidebar` (con `BrandLogo` en la cabecera) y `Topbar` (selector de marca, tema y menú de usuario).
- `ContactsPage` muestra un `PageHeader`, un `Card` con un formulario de `react-hook-form` (`Form`, `FormField`, `FormItem`, `FormLabel`, `FormControl`, `FormMessage`) y un `DataTable` con búsqueda.
- Las notificaciones usan `toast`, que requiere el `Toaster` del punto 4.

Archivo `src/app.tsx`:

```tsx
import {
  AppShell,
  BrandLogo,
  BrandSelector,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  DataTable,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
  PageHeader,
  Sidebar,
  ThemeToggle,
  Topbar,
  UserMenu,
  createDataTableColumns,
  toast,
  type DataTableColumn,
  type SidebarNavItem,
} from '@konnectere/ui';
import { useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';

interface Contact {
  id: string;
  name: string;
  email: string;
}

interface ContactValues {
  name: string;
  email: string;
}

const navigation: SidebarNavItem[] = [
  { id: 'home', label: 'Inicio', path: '/', icon: 'home', order: 1 },
  {
    id: 'crm',
    label: 'CRM',
    path: '/crm',
    icon: 'users',
    order: 2,
    children: [{ id: 'contacts', label: 'Contactos', path: '/crm/contacts' }],
  },
];

const helper = createDataTableColumns<Contact>();
const columns: DataTableColumn<Contact>[] = helper.columns([
  helper.accessor('name', { header: 'Nombre' }),
  helper.accessor('email', { header: 'Correo' }),
]);

function ContactForm({ onCreate }: { onCreate: (values: ContactValues) => void }) {
  const form = useForm<ContactValues>({ defaultValues: { name: '', email: '' } });
  return (
    <Form {...form}>
      <form
        className="grid max-w-md gap-4"
        onSubmit={form.handleSubmit((values) => {
          onCreate(values);
          form.reset();
          toast.success('Contacto creado');
        })}
      >
        <FormField
          control={form.control}
          name="name"
          rules={{ required: 'El nombre es obligatorio' }}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nombre</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="email"
          rules={{ required: 'El correo es obligatorio' }}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Correo</FormLabel>
              <FormControl>
                <Input type="email" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" loading={form.formState.isSubmitting}>
          Guardar
        </Button>
      </form>
    </Form>
  );
}

export function App({ children }: { children: ReactNode }) {
  return (
    <AppShell
      sidebar={
        <Sidebar
          items={navigation}
          isActive={(path) => path === '/crm/contacts'}
          header={<BrandLogo />}
        />
      }
      header={
        <Topbar
          brandSelector={<BrandSelector />}
          themeToggle={<ThemeToggle />}
          userMenu={<UserMenu user={{ name: 'Ana Pérez' }} onLogout={() => undefined} />}
        />
      }
    >
      {children}
    </AppShell>
  );
}

export function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  return (
    <>
      <PageHeader
        title="Contactos"
        breadcrumbs={[{ label: 'CRM', href: '/crm' }, { label: 'Contactos' }]}
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Nuevo contacto</CardTitle>
          </CardHeader>
          <CardContent>
            <ContactForm
              onCreate={(values) =>
                setContacts((current) => [...current, { id: crypto.randomUUID(), ...values }])
              }
            />
          </CardContent>
        </Card>
        <DataTable
          columns={columns}
          data={contacts}
          getRowId={(row) => row.id}
          searchable
          aria-label="Contactos"
          emptyTitle="Sin contactos"
        />
      </div>
    </>
  );
}
```

Este archivo se apoya en el `main.tsx` del punto 4. El ejemplo guarda los contactos en memoria (`useState`) sólo para mostrar el flujo; en producción, el formulario llama a un BFF o a un servicio del MFE.

Un detalle de diseño: las columnas de la tabla se declaran **fuera** del componente (`columns` es constante del módulo). `DataTable` necesita columnas con identidad estable para no recalcular filas en cada render (ver [referencia.md §10](./referencia.md#10-datatable)).

## 6. Verificación

1. Compilar tipos (en tu proyecto): `pnpm exec tsc --noEmit`.
2. Arrancar la app y revisar en el navegador: la marca aparece en `<html data-knx-brand="…">`, la clase `light` o `dark` aparece en `<html>`, y los colores de los botones cambian con el selector de marca.
3. Si un componente no tiene estilos, revisá el punto 3: el error más común es un `@source` que no apunta al `dist` del paquete (Opción B) o un `styles.css` no importado (Opción A).

Los ejemplos de este documento se compilaron con tsc contra el código fuente del repo (ver la sección [Verificación](./referencia.md#verificación) de la referencia). Ese chequeo no cubre la instalación desde el registro ni el build de CSS.

## Siguientes pasos

- Traducir y cambiar de idioma, o cargar la marca desde configuración: [i18n-marca.md](./i18n-marca.md).
- Errores frecuentes y sus causas: [troubleshooting.md](./troubleshooting.md).
- API de cada componente y sus props: [referencia.md](./referencia.md).
