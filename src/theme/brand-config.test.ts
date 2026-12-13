import { afterEach, describe, expect, it } from 'vitest';
import { applyBrand } from './apply-brand';
import { brandFromConfig, BrandConfigError, isSafeCssColor, isSafeUrl } from './brand-config';

const valid = {
  id: 'acme-corp',
  name: 'Acme',
  title: 'Acme Portal',
  logoUrl: 'https://cdn.acme.test/logo.svg',
  logoDarkUrl: '/assets/logo-dark.svg',
  faviconUrl: 'data:image/png;base64,AAAA',
  fontCssUrl: 'https://fonts.acme.test/inter.css',
  light: { primary: 'oklch(0.55 0.2 260)', background: '#fff' },
  dark: { primary: 'rgb(10 20 30 / 80%)', ring: 'hsl(210, 40%, 50%)' },
  base: { radius: '0.5rem', 'font-sans': '"Inter", system-ui, sans-serif' },
};

describe('brandFromConfig', () => {
  it('acepta una config válida y mapea logoUrl a logo', () => {
    const brand = brandFromConfig(valid);
    expect(brand.id).toBe('acme-corp');
    expect(brand.logo).toBe('https://cdn.acme.test/logo.svg');
    expect(brand.logoDarkUrl).toBe('/assets/logo-dark.svg');
    expect(brand.light?.primary).toBe('oklch(0.55 0.2 260)');
    expect(brand.base?.['font-sans']).toContain('Inter');
  });

  it('acepta lo mínimo ({ id, name })', () => {
    expect(brandFromConfig({ id: 'a', name: 'A' })).toEqual({ id: 'a', name: 'A' });
  });

  it('rechaza entradas que no son objeto', () => {
    for (const input of [null, undefined, 'x', 3, [], true]) {
      expect(() => brandFromConfig(input)).toThrow(BrandConfigError);
    }
  });

  it('exige id kebab-case y name', () => {
    expect(() => brandFromConfig({ id: 'Bad Id', name: 'x' })).toThrow(/kebab-case/);
    expect(() => brandFromConfig({ id: 'a"]{}', name: 'x' })).toThrow(BrandConfigError);
    expect(() => brandFromConfig({ id: 'ok' })).toThrow(/"name" es obligatorio/);
    expect(() => brandFromConfig({ name: 'x' })).toThrow(/"id" es obligatorio/);
  });

  it('rechaza claves y tokens desconocidos', () => {
    expect(() => brandFromConfig({ ...valid, extra: 1 })).toThrow(/"extra"/);
    expect(() => brandFromConfig({ ...valid, light: { nope: '#fff' } })).toThrow(/light\.nope/);
    expect(brandFromConfig({ ...valid, $schema: 'x' }).id).toBe('acme-corp');
  });

  it.each([
    'red; } body { background: url(https://evil.test) ',
    'red;',
    'red}',
    '</style><script>alert(1)</script>',
    'url(https://evil.test/x.png)',
    'expression(alert(1))',
    'red /* c */',
    '\\72 ed',
    'red',
    'var(--x)',
    '',
  ])('rechaza el color inyectado o no permitido %j', (evil) => {
    expect(() => brandFromConfig({ id: 'x', name: 'x', light: { primary: evil } })).toThrow(
      BrandConfigError,
    );
    expect(() => brandFromConfig({ id: 'x', name: 'x', dark: { ring: evil } })).toThrow(
      BrandConfigError,
    );
  });

  it.each(['10px; color: red', 'a } b', '<b>', 'url(x)', '@import "x"', '\\41'])(
    'rechaza el token base inyectado %j',
    (evil) => {
      expect(() => brandFromConfig({ id: 'x', name: 'x', base: { radius: evil } })).toThrow(
        BrandConfigError,
      );
    },
  );

  it.each([
    'javascript:alert(1)',
    'http://insecure.test/a.png',
    '//evil.test/a.png',
    'data:text/html;base64,AAAA',
    'data:image',
    'ftp://x/y',
    'relative/path.png',
    'https://',
    '/ok\\..\\evil',
    'https://a.test/ x',
  ])('rechaza la URL %j', (evil) => {
    for (const key of ['logoUrl', 'logoDarkUrl', 'faviconUrl', 'fontCssUrl']) {
      expect(() => brandFromConfig({ id: 'x', name: 'x', [key]: evil })).toThrow(BrandConfigError);
    }
  });

  it('fontCssUrl no admite data:image', () => {
    expect(() =>
      brandFromConfig({ id: 'x', name: 'x', fontCssUrl: 'data:image/png;base64,AAAA' }),
    ).toThrow(/fontCssUrl/);
  });

  it('junta todos los problemas', () => {
    try {
      brandFromConfig({ id: 'BAD', name: '', logoUrl: 'http://x', light: { primary: 'red;' } });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(BrandConfigError);
      expect((error as BrandConfigError).issues.length).toBeGreaterThanOrEqual(4);
    }
  });
});

describe('validadores', () => {
  it('isSafeCssColor', () => {
    expect(isSafeCssColor('#abc')).toBe(true);
    expect(isSafeCssColor('#aabbccdd')).toBe(true);
    expect(isSafeCssColor('oklch(0.5 0.1 200)')).toBe(true);
    expect(isSafeCssColor('hsla(10, 20%, 30%, 0.5)')).toBe(true);
    expect(isSafeCssColor('#abcde')).toBe(false);
    expect(isSafeCssColor('rgb(1 2 3) url(x)')).toBe(false);
    expect(isSafeCssColor('rgb(calc(1)')).toBe(false);
  });
  it('isSafeUrl', () => {
    expect(isSafeUrl('https://a.test/x.png', { allowDataImage: false })).toBe(true);
    expect(isSafeUrl('/x.png', { allowDataImage: false })).toBe(true);
    expect(isSafeUrl('data:image/svg+xml,%3Csvg/%3E', { allowDataImage: true })).toBe(true);
    expect(isSafeUrl('data:image/png;base64,AA', { allowDataImage: false })).toBe(false);
  });
});

describe('applyBrand', () => {
  afterEach(() => {
    document.head.innerHTML = '';
    document.documentElement.removeAttribute('data-knx-brand');
    document.title = '';
  });

  it('inyecta estilo, atributo, título, favicon y fuente', () => {
    applyBrand(brandFromConfig(valid));
    const style = document.head.querySelector('style[data-knx-brand-style]');
    expect(style?.textContent).toContain('--knx-color-primary: oklch(0.55 0.2 260);');
    expect(style?.textContent).toContain(':root[data-knx-brand="acme-corp"]');
    expect(document.documentElement.getAttribute('data-knx-brand')).toBe('acme-corp');
    expect(document.title).toBe('Acme Portal');
    expect(document.head.querySelector('link[rel~="icon"]')?.getAttribute('href')).toBe(
      'data:image/png;base64,AAAA',
    );
    const font = document.head.querySelector('link[rel="stylesheet"]');
    expect(font?.getAttribute('href')).toBe('https://fonts.acme.test/inter.css');
  });

  it('es reemplazable: no duplica elementos y reutiliza el favicon existente', () => {
    document.head.innerHTML = '<link rel="icon" href="/old.ico">';
    applyBrand(brandFromConfig(valid));
    applyBrand(brandFromConfig({ ...valid, id: 'otra', title: 'Otra', light: {} }));
    expect(document.head.querySelectorAll('style[data-knx-brand-style]')).toHaveLength(1);
    expect(document.head.querySelectorAll('link[rel~="icon"]')).toHaveLength(1);
    expect(document.head.querySelectorAll('link[rel="stylesheet"]')).toHaveLength(1);
    expect(document.documentElement.getAttribute('data-knx-brand')).toBe('otra');
    expect(document.title).toBe('Otra');
  });

  it('quita la fuente si la nueva marca no la define y respeta el título previo', () => {
    document.title = 'Original';
    applyBrand(brandFromConfig(valid));
    applyBrand({ id: 'plain', name: 'Plain' });
    expect(document.head.querySelector('link[rel="stylesheet"]')).toBeNull();
    expect(document.title).toBe('Acme Portal');
  });

  it('acepta un documento distinto', () => {
    const other = document.implementation.createHTMLDocument('x');
    applyBrand({ id: 'plain', name: 'Plain', title: 'T' }, other);
    expect(other.documentElement.getAttribute('data-knx-brand')).toBe('plain');
    expect(other.title).toBe('T');
    expect(document.documentElement.getAttribute('data-knx-brand')).toBeNull();
  });

  it('rechaza marcas armadas a mano con URLs o tokens inseguros', () => {
    expect(() => applyBrand({ id: 'x', name: 'x', faviconUrl: 'javascript:alert(1)' })).toThrow(
      /URL no permitida/,
    );
    expect(() => applyBrand({ id: 'x', name: 'x', fontCssUrl: 'http://x/y.css' })).toThrow(
      /URL no permitida/,
    );
    expect(() => applyBrand({ id: 'x', name: 'x', light: { primary: 'red; }' } })).toThrow(
      /inválido/,
    );
  });
});
