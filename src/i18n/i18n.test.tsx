import { act, render, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  I18nProvider,
  LOCALE_STORAGE_KEY,
  LocaleSwitcher,
  defineMessages,
  matchLocale,
  resolveLocale,
  useI18n,
  useT,
  type I18nProviderProps,
} from './index';
import { uiMessages } from './ui-messages';
import { DataTable } from '../components/data-table';
import { DatePicker } from '../components/ui/date-picker';
import { ErrorState } from '../components/ui/error-state';
import { Pagination } from '../components/ui/pagination';
import { Spinner } from '../components/ui/spinner';
import { NotificationsBell } from '../components/layout';

defineMessages('demo', {
  es: {
    greet: 'Hola {name}',
    'items.one': '{count} elemento',
    'items.other': '{count} elementos',
    'only.es': 'Solo en español',
    rename: 'Contactos',
  },
  en: {
    greet: 'Hello {name}',
    'items.one': '{count} item',
    'items.other': '{count} items',
    rename: 'Contacts',
  },
});

function wrapper(props: Omit<I18nProviderProps, 'children'> = {}) {
  return ({ children }: { children: ReactNode }) => (
    <I18nProvider disablePersistence {...props}>
      {children}
    </I18nProvider>
  );
}

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.removeAttribute('lang');
});
afterEach(() => vi.restoreAllMocks());

describe('useT', () => {
  it('funciona sin provider en es', () => {
    const { result } = renderHook(() => useT('demo'));
    expect(result.current('greet', { name: 'Ana' })).toBe('Hola Ana');
  });

  it('traduce a en e interpola', () => {
    const { result } = renderHook(() => useT('demo'), { wrapper: wrapper({ locale: 'en' }) });
    expect(result.current('greet', { name: 'Ann' })).toBe('Hello Ann');
  });

  it('plurales con count', () => {
    const { result } = renderHook(() => useT('demo'), { wrapper: wrapper({ locale: 'en' }) });
    expect(result.current('items', { count: 1 })).toBe('1 item');
    expect(result.current('items', { count: 5 })).toBe('5 items');
    const es = renderHook(() => useT('demo'), { wrapper: wrapper({ locale: 'es' }) });
    expect(es.result.current('items', { count: 1 })).toBe('1 elemento');
    expect(es.result.current('items', { count: 0 })).toBe('0 elementos');
  });

  it('cae al idioma de respaldo y luego a la clave, con warn una sola vez', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { result } = renderHook(() => useT('demo'), { wrapper: wrapper({ locale: 'en' }) });
    expect(result.current('only.es')).toBe('Solo en español');
    expect(warn).not.toHaveBeenCalled();
    expect(result.current('nope.key')).toBe('nope.key');
    expect(result.current('nope.key')).toBe('nope.key');
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('un param faltante deja el placeholder', () => {
    const { result } = renderHook(() => useT('demo'));
    expect(result.current('greet')).toBe('Hola {name}');
  });

  it('usa el idioma base (pt-BR → pt) y el fallbackLocale configurable', () => {
    defineMessages('demo-pt', { pt: { hi: 'Olá' }, es: { hi: 'Hola' }, en: { hi: 'Hi' } });
    const pt = renderHook(() => useT('demo-pt'), {
      wrapper: wrapper({ locale: 'pt-BR', supportedLocales: ['es', 'pt-BR'] }),
    });
    expect(pt.result.current('hi')).toBe('Olá');
    const fr = renderHook(() => useT('demo'), {
      wrapper: wrapper({ locale: 'fr', fallbackLocale: 'en', supportedLocales: ['fr', 'en'] }),
    });
    expect(fr.result.current('greet', { name: 'X' })).toBe('Hello X');
  });

  it('los overrides renombran textos sin recompilar y soportan plurales', () => {
    const overrides = { es: { demo: { rename: 'Clientes', 'items.other': '{count} cosas' } } };
    const { result } = renderHook(() => useT('demo'), {
      wrapper: wrapper({ locale: 'es', overrides }),
    });
    expect(result.current('rename')).toBe('Clientes');
    expect(result.current('items', { count: 3 })).toBe('3 cosas');
    expect(result.current('greet', { name: 'Z' })).toBe('Hola Z');
  });
});

describe('I18nProvider', () => {
  it('resuelve: guardado > config > navigator > es', () => {
    const supported = ['es', 'en', 'pt-BR'];
    expect(resolveLocale({ supported, stored: 'en', configured: 'pt-BR' })).toBe('en');
    expect(resolveLocale({ supported, stored: 'xx', configured: 'pt-BR' })).toBe('pt-BR');
    expect(resolveLocale({ supported, navigatorLanguages: ['fr-FR', 'en-US'] })).toBe('en');
    expect(resolveLocale({ supported, navigatorLanguages: ['fr'] })).toBe('es');
    expect(matchLocale('EN-us', supported)).toBe('en');
    expect(matchLocale(null, supported)).toBeUndefined();
  });

  it('lee la elección guardada, setea <html lang> y persiste con setLocale', () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, 'en');
    const onLocaleChange = vi.fn();
    const { result } = renderHook(() => useI18n(), {
      wrapper: ({ children }) => (
        <I18nProvider locale="es" onLocaleChange={onLocaleChange}>
          {children}
        </I18nProvider>
      ),
    });
    expect(result.current.locale).toBe('en');
    expect(document.documentElement.lang).toBe('en');
    act(() => result.current.setLocale('es'));
    expect(result.current.locale).toBe('es');
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('es');
    expect(document.documentElement.lang).toBe('es');
    expect(onLocaleChange).toHaveBeenCalledWith('es');
    act(() => result.current.setLocale('zz'));
    expect(result.current.locale).toBe('es');
    expect(onLocaleChange).toHaveBeenCalledTimes(1);
  });

  it('usa navigator.language si está soportado y no hay elección ni config', () => {
    vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(['en-GB']);
    const { result } = renderHook(() => useI18n(), {
      wrapper: ({ children }) => <I18nProvider>{children}</I18nProvider>,
    });
    expect(result.current.locale).toBe('en');
  });

  it('aplica cambios posteriores de la prop locale', () => {
    let configured = 'es';
    const { result, rerender } = renderHook(() => useI18n(), {
      wrapper: ({ children }) => (
        <I18nProvider disablePersistence locale={configured}>
          {children}
        </I18nProvider>
      ),
    });
    expect(result.current.locale).toBe('es');
    configured = 'en';
    rerender();
    expect(result.current.locale).toBe('en');
  });

  it('expone idiomas soportados incluyendo los de overrides', () => {
    const { result } = renderHook(() => useI18n(), {
      wrapper: wrapper({ overrides: { 'pt-BR': { demo: {} } } }),
    });
    expect(result.current.supportedLocales).toEqual(expect.arrayContaining(['es', 'en', 'pt-BR']));
  });
});

describe('formateadores', () => {
  it('formatean con Intl según el idioma', () => {
    const en = renderHook(() => useI18n(), { wrapper: wrapper({ locale: 'en' }) }).result.current;
    const es = renderHook(() => useI18n(), { wrapper: wrapper({ locale: 'es' }) }).result.current;
    expect(en.formatNumber(1234.5)).toBe('1,234.5');
    expect(es.formatNumber(1234.5)).toBe('1234,5');
    expect(en.formatDate('2026-03-05T12:00:00Z', { timeZone: 'UTC', dateStyle: 'medium' })).toBe(
      'Mar 5, 2026',
    );
    expect(es.formatDate('basura')).toBe('');
  });

  it('formatRelative elige la unidad', () => {
    const now = Date.UTC(2026, 0, 10, 12);
    const en = renderHook(() => useI18n(), { wrapper: wrapper({ locale: 'en' }) }).result.current;
    const es = renderHook(() => useI18n(), { wrapper: wrapper({ locale: 'es' }) }).result.current;
    expect(en.formatRelative(now - 3 * 3600_000, { now })).toBe('3 hours ago');
    expect(en.formatRelative(now + 2 * 86_400_000, { now })).toBe('in 2 days');
    expect(es.formatRelative(now - 60_000, { now })).toBe('hace 1 minuto');
    expect(en.formatRelative(now, { now })).toBe('now');
    expect(en.formatRelative('x')).toBe('');
  });
});

describe('defineMessages y textos de ui', () => {
  it('rechaza namespace vacío y combina registros repetidos', () => {
    expect(() => defineMessages(' ', {})).toThrow(/namespace/);
    defineMessages('merge', { es: { a: '1' } });
    defineMessages('merge', { es: { b: '2' }, en: { a: 'x' } });
    const { result } = renderHook(() => useT('merge'));
    expect(result.current('a')).toBe('1');
    expect(result.current('b')).toBe('2');
  });

  it('es y en de ui tienen las mismas claves y los mismos placeholders', () => {
    const { es, en } = uiMessages.messages;
    const base = (key: string) => key.replace(/\.(one|other)$/, '');
    expect(Object.keys(en!).sort()).toEqual(Object.keys(es!).sort());
    for (const key of Object.keys(es!)) {
      const holders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
      expect(holders(en![key]!), base(key)).toEqual(holders(es![key]!));
    }
  });
});

describe('LocaleSwitcher', () => {
  it('lista idiomas con su nombre nativo y cambia el idioma', async () => {
    const user = userEvent.setup();
    function Probe() {
      const { locale } = useI18n();
      const t = useT('ui');
      return <p data-testid="probe">{`${locale}:${t('common.close')}`}</p>;
    }
    render(
      <I18nProvider locale="es" disablePersistence>
        <LocaleSwitcher />
        <Probe />
      </I18nProvider>,
    );
    expect(screen.getByTestId('probe')).toHaveTextContent('es:Cerrar');
    await user.click(screen.getByRole('combobox', { name: 'Idioma' }));
    expect(screen.getByRole('option', { name: 'English' })).toBeInTheDocument();
    await user.click(screen.getByRole('option', { name: 'English' }));
    expect(screen.getByTestId('probe')).toHaveTextContent('en:Close');
    expect(screen.getByRole('combobox', { name: 'Language' })).toBeInTheDocument();
  });

  it('acepta labels y aria-label propios', async () => {
    render(
      <I18nProvider locale="es" disablePersistence>
        <LocaleSwitcher labels={{ es: 'ES!', en: 'EN!' }} aria-label="Lang" />
      </I18nProvider>,
    );
    expect(screen.getByRole('combobox', { name: 'Lang' })).toHaveTextContent('ES!');
  });
});

describe('componentes de ui en inglés', () => {
  it('traducen textos, aria-labels y plurales internos', () => {
    render(
      <I18nProvider locale="en" disablePersistence>
        <Pagination page={2} pageCount={5} onPageChange={() => undefined} />
        <Spinner />
        <ErrorState onRetry={() => undefined} />
        <NotificationsBell count={3} />
        <DatePicker />
        <DataTable
          data={[{ id: 1 }, { id: 2 }]}
          columns={[{ accessorKey: 'id', header: 'ID' }]}
          searchable
          enableRowSelection
        />
      </I18nProvider>,
    );
    expect(screen.getByRole('navigation', { name: 'Pagination' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next page' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Page 3' })).toBeInTheDocument();
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Notifications (3 unread)' })).toBeInTheDocument();
    expect(screen.getByText('Select date')).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Search' })).toHaveAttribute(
      'placeholder',
      'Search…',
    );
    expect(screen.getByRole('checkbox', { name: 'Select all rows' })).toBeInTheDocument();
    expect(screen.getAllByRole('checkbox', { name: 'Select row' })).toHaveLength(2);
    expect(screen.getByText(/2 results/)).toBeInTheDocument();
    expect(screen.getByText('Page 1 of 1')).toBeInTheDocument();
  });
});
