import { createBrand, type Brand } from './brand';
import {
  BASE_TOKENS,
  COLOR_TOKENS,
  type BaseTokenName,
  type BaseTokens,
  type ColorTokenName,
  type ColorTokens,
} from './tokens';

/** Error de validación de la config de marca; `issues` lista cada problema encontrado. */
export class BrandConfigError extends Error {
  readonly issues: readonly string[];

  constructor(issues: readonly string[]) {
    super(`Config de marca inválida: ${issues.join('; ')}`);
    this.name = 'BrandConfigError';
    this.issues = issues;
  }
}

const MAX_VALUE_LENGTH = 200;
const MAX_URL_LENGTH = 2048;
const HEX_COLOR = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const COLOR_FUNCTION = /^(?:oklch|oklab|rgb|rgba|hsl|hsla)\(([0-9a-z\s.,%/+-]*)\)$/i;
// eslint-disable-next-line no-control-regex -- detectar caracteres de control es el objetivo
const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;
const FORBIDDEN_IN_TOKEN = /[;{}<>\\]|url\(|@import|expression\(|\/\*|javascript:/i;
const ID_PATTERN = /^[a-z][a-z0-9-]*$/;

const TOP_LEVEL_KEYS = new Set([
  '$schema',
  'id',
  'name',
  'title',
  'logoUrl',
  'logoDarkUrl',
  'faviconUrl',
  'fontCssUrl',
  'light',
  'dark',
  'base',
]);

/** `true` si `value` es un color CSS permitido: `#hex`, `oklch()`, `rgb()`, `hsl()` (y variantes). */
export function isSafeCssColor(value: string): boolean {
  const text = value.trim();
  if (text.length === 0 || text.length > MAX_VALUE_LENGTH) return false;
  if (FORBIDDEN_IN_TOKEN.test(text) || CONTROL_CHARS.test(text)) return false;
  return HEX_COLOR.test(text) || COLOR_FUNCTION.test(text);
}

/** `true` si `value` es un valor de token no cromático seguro (radio, fuentes, sombras, medidas). */
export function isSafeBaseValue(value: string): boolean {
  const text = value.trim();
  return (
    text.length > 0 &&
    text.length <= MAX_VALUE_LENGTH &&
    !FORBIDDEN_IN_TOKEN.test(text) &&
    !CONTROL_CHARS.test(text)
  );
}

interface UrlOptions {
  /** Permite `data:image/...` (logos y favicon, no hojas de estilo). */
  allowDataImage: boolean;
}

/** `true` si la URL es `https:`, ruta relativa al origen (`/x`) o, si se permite, `data:image/`. */
export function isSafeUrl(value: string, { allowDataImage }: UrlOptions): boolean {
  if (value.length === 0 || value.length > MAX_URL_LENGTH) return false;
  if (CONTROL_CHARS.test(value) || /\s/.test(value.replace(/^data:image\/.*$/i, ''))) return false;
  if (/^https:\/\/[^/\s]/i.test(value)) return true;
  if (value.startsWith('/') && !value.startsWith('//') && !value.includes('\\')) return true;
  return allowDataImage && /^data:image\/[a-z0-9.+-]+[;,]/i.test(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Lector de campos de la config: acumula los problemas encontrados en `issues`. */
class ConfigReader {
  readonly issues: string[] = [];

  constructor(private readonly source: Record<string, unknown>) {}

  text(key: string, max: number, required = false): string | undefined {
    const value = this.source[key];
    if (value === undefined) {
      if (required) this.issues.push(`"${key}" es obligatorio`);
      return undefined;
    }
    if (typeof value !== 'string' || value.trim() === '' || value.length > max) {
      this.issues.push(`"${key}" debe ser un texto no vacío de hasta ${max} caracteres`);
      return undefined;
    }
    if (CONTROL_CHARS.test(value)) {
      this.issues.push(`"${key}" contiene caracteres de control`);
      return undefined;
    }
    return value;
  }

  url(key: string, options: UrlOptions): string | undefined {
    const value = this.source[key];
    if (value === undefined) return undefined;
    if (typeof value !== 'string' || !isSafeUrl(value, options)) {
      const allowed = options.allowDataImage
        ? 'https:, ruta "/" o data:image/'
        : 'https: o ruta "/"';
      this.issues.push(`"${key}" debe ser una URL ${allowed}`);
      return undefined;
    }
    return value;
  }

  tokens<Name extends string>(
    key: string,
    names: readonly Name[],
    isSafe: (value: string) => boolean,
  ): Partial<Record<Name, string>> | undefined {
    const value = this.source[key];
    if (value === undefined) return undefined;
    if (!isRecord(value)) {
      this.issues.push(`"${key}" debe ser un objeto de tokens`);
      return undefined;
    }
    const out: Partial<Record<Name, string>> = {};
    for (const [name, token] of Object.entries(value)) {
      if (!(names as readonly string[]).includes(name)) {
        this.issues.push(`"${key}.${name}" no es un token conocido`);
      } else if (typeof token !== 'string' || !isSafe(token)) {
        this.issues.push(`"${key}.${name}" tiene un valor no permitido`);
      } else {
        out[name as Name] = token.trim();
      }
    }
    return out;
  }
}

function readIdentity(reader: ConfigReader): { id?: string; name?: string; title?: string } {
  const id = reader.text('id', 60, true);
  if (id !== undefined && !ID_PATTERN.test(id)) {
    reader.issues.push('"id" debe ser kebab-case en minúsculas (a-z, 0-9, guiones)');
  }
  return { id, name: reader.text('name', 80, true), title: reader.text('title', 120) };
}

/**
 * Valida y construye una `Brand` desde JSON no confiable (config del operador). Estricto: `id` en
 * kebab-case, colores sólo `#hex`/`oklch()`/`rgb()`/`hsl()`, tokens sin `;` `{` `}` `<` `>` `\\`
 * `url(`, URLs sólo `https:`, `/relativa` o `data:image/`. Lanza `BrandConfigError` con todos los
 * problemas encontrados.
 */
export function brandFromConfig(input: unknown): Brand {
  if (!isRecord(input)) throw new BrandConfigError(['la marca debe ser un objeto JSON']);
  const reader = new ConfigReader(input);
  for (const key of Object.keys(input)) {
    if (!TOP_LEVEL_KEYS.has(key)) reader.issues.push(`la clave "${key}" no es válida`);
  }
  const { id, name, title } = readIdentity(reader);
  const image: UrlOptions = { allowDataImage: true };
  const logoUrl = reader.url('logoUrl', image);
  const logoDarkUrl = reader.url('logoDarkUrl', image);
  const faviconUrl = reader.url('faviconUrl', image);
  const fontCssUrl = reader.url('fontCssUrl', { allowDataImage: false });
  const light = reader.tokens<ColorTokenName>('light', COLOR_TOKENS, isSafeCssColor);
  const dark = reader.tokens<ColorTokenName>('dark', COLOR_TOKENS, isSafeCssColor);
  const base = reader.tokens<BaseTokenName>('base', BASE_TOKENS, isSafeBaseValue);

  if (reader.issues.length > 0 || id === undefined || name === undefined) {
    throw new BrandConfigError(reader.issues);
  }
  return createBrand({
    id,
    name,
    ...(title !== undefined && { title }),
    ...(logoUrl !== undefined && { logo: logoUrl }),
    ...(logoDarkUrl !== undefined && { logoDarkUrl }),
    ...(faviconUrl !== undefined && { faviconUrl }),
    ...(fontCssUrl !== undefined && { fontCssUrl }),
    ...(light !== undefined && { light: light as ColorTokens }),
    ...(dark !== undefined && { dark: dark as ColorTokens }),
    ...(base !== undefined && { base: base as BaseTokens }),
  });
}
