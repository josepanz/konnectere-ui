#!/usr/bin/env node
// Genera los CSS publicados: styles.css (Tailwind compilado), theme.css (tokens) y brands/<id>.css.
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');
mkdirSync(resolve(dist, 'brands'), { recursive: true });

const cli = resolve(root, 'node_modules/@tailwindcss/cli/dist/index.mjs');
execFileSync(
  process.execPath,
  [
    cli,
    '-i',
    resolve(root, 'src/styles/styles.css'),
    '-o',
    resolve(dist, 'styles.css'),
    '--minify',
  ],
  { stdio: 'inherit', cwd: root },
);

copyFileSync(resolve(root, 'src/styles/theme.css'), resolve(dist, 'theme.css'));

const { brandToCss } = await import(pathToFileURL(resolve(dist, 'theme/css.js')).href);
const { brands } = await import(pathToFileURL(resolve(dist, 'theme/brands.js')).href);
for (const brand of brands) {
  const css = brandToCss(brand);
  writeFileSync(
    resolve(dist, 'brands', `${brand.id}.css`),
    `/* Marca "${brand.name}". Usar con <html data-knx-brand="${brand.id}">. */\n${css}`,
  );
}
console.log(`CSS generado: styles.css, theme.css y ${brands.length} marcas.`);
