import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './accordion';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from './breadcrumb';
import { Pagination } from './pagination';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './tabs';

const meta = { title: 'Primitivos/Navegación', component: Tabs } satisfies Meta<typeof Tabs>;
export default meta;
type Story = StoryObj<typeof meta>;

export const TabsBasic: Story = {
  render: () => (
    <Tabs defaultValue="a" className="max-w-md">
      <TabsList>
        <TabsTrigger value="a">General</TabsTrigger>
        <TabsTrigger value="b">Seguridad</TabsTrigger>
      </TabsList>
      <TabsContent value="a">Ajustes generales.</TabsContent>
      <TabsContent value="b">Ajustes de seguridad.</TabsContent>
    </Tabs>
  ),
};
export const AccordionBasic: Story = {
  render: () => (
    <Accordion type="single" collapsible className="max-w-md">
      <AccordionItem value="1">
        <AccordionTrigger>¿Qué es konnectere?</AccordionTrigger>
        <AccordionContent>Una plataforma de micro frontends.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="2">
        <AccordionTrigger>¿Cómo cambio la marca?</AccordionTrigger>
        <AccordionContent>Con el ThemeProvider.</AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
};
export const BreadcrumbBasic: Story = {
  render: () => (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink href="#">Inicio</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>Contactos</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  ),
};
export const PaginationBasic: Story = {
  render: () => {
    const [page, setPage] = useState(5);
    return <Pagination page={page} pageCount={20} onPageChange={setPage} />;
  },
};
