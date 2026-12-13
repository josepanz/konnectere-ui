import type { Brand } from './brand';
import { isSafeUrl } from './brand-config';
import { BRAND_ATTRIBUTE, brandToCss } from './css';

/** Atributo del `<style>` que `applyBrand` inyecta (se reemplaza en cada llamada). */
export const BRAND_STYLE_ATTRIBUTE = 'data-knx-brand-style';
const FONT_ATTRIBUTE = 'data-knx-brand-font';

function ensure<K extends 'style' | 'link'>(
  doc: Document,
  tag: K,
  selector: string,
  attribute: string,
): HTMLElementTagNameMap[K] {
  const existing = doc.head.querySelector<HTMLElementTagNameMap[K]>(selector);
  if (existing) return existing;
  const element = doc.createElement(tag);
  element.setAttribute(attribute, '');
  doc.head.appendChild(element);
  return element;
}

function assertUrl(name: string, url: string | undefined, allowDataImage: boolean): void {
  if (url !== undefined && !isSafeUrl(url, { allowDataImage })) {
    throw new Error(`Brand "${name}" inválida: URL no permitida (${url.slice(0, 40)})`);
  }
}

/**
 * Aplica una marca al documento sin esperar a React: inyecta su CSS en un único
 * `<style data-knx-brand-style>` (reemplazable), setea `data-knx-brand` en `<html>`, `document.title`
 * (si hay `title`), el favicon (`faviconUrl`) y carga `fontCssUrl` como `<link rel="stylesheet">`.
 * Idempotente: llamarla de nuevo reemplaza lo anterior. Revalida las URLs y los tokens.
 */
export function applyBrand(brand: Brand, doc: Document = document): void {
  assertUrl('faviconUrl', brand.faviconUrl, true);
  assertUrl('fontCssUrl', brand.fontCssUrl, false);
  const css = brandToCss(brand);

  const style = ensure(doc, 'style', `style[${BRAND_STYLE_ATTRIBUTE}]`, BRAND_STYLE_ATTRIBUTE);
  style.textContent = css;
  doc.documentElement.setAttribute(BRAND_ATTRIBUTE, brand.id);
  if (brand.title) doc.title = brand.title;

  if (brand.faviconUrl) {
    const icon =
      doc.head.querySelector<HTMLLinkElement>('link[rel~="icon"]') ??
      doc.head.appendChild(Object.assign(doc.createElement('link'), { rel: 'icon' }));
    icon.href = brand.faviconUrl;
  }

  const font = doc.head.querySelector<HTMLLinkElement>(`link[${FONT_ATTRIBUTE}]`);
  if (brand.fontCssUrl) {
    const link = font ?? ensure(doc, 'link', `link[${FONT_ATTRIBUTE}]`, FONT_ATTRIBUTE);
    link.rel = 'stylesheet';
    link.href = brand.fontCssUrl;
  } else {
    font?.remove();
  }
}
