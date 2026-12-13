import type { Meta, StoryObj } from '@storybook/react-vite';
import { LocaleSwitcher } from './locale-switcher';
import { useI18n } from './i18n-provider';

function Preview() {
  const { locale, formatDate, formatNumber, formatRelative } = useI18n();
  return (
    <ul className="mt-4 space-y-1 text-sm">
      <li>Idioma: {locale}</li>
      <li>Fecha: {formatDate(new Date())}</li>
      <li>Número: {formatNumber(1234567.89)}</li>
      <li>Relativo: {formatRelative(0, { now: 3 * 3600_000 })}</li>
    </ul>
  );
}

const meta = {
  title: 'i18n/LocaleSwitcher',
  component: LocaleSwitcher,
  render: (args) => (
    <div>
      <LocaleSwitcher {...args} />
      <Preview />
    </div>
  ),
} satisfies Meta<typeof LocaleSwitcher>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const EtiquetasPropias: Story = {
  args: { labels: { es: 'ES · Español', en: 'EN · English' } },
};
