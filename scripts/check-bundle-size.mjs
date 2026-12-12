#!/usr/bin/env node
// Presupuesto de tamaño (gzip, KB) por entry. Falla si algún entry lo excede.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');
const budget = JSON.parse(readFileSync(resolve(root, 'bundle-budget.json'), 'utf8'));

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* walk(path);
    else yield path;
  }
}
const gzipKb = (buffer) => gzipSync(buffer).length / 1024;

const sizes = {
  'styles.css': gzipKb(readFileSync(resolve(dist, 'styles.css'))),
  'theme.css': gzipKb(readFileSync(resolve(dist, 'theme.css'))),
  // Suma de todos los módulos ESM (sin sourcemaps ni d.ts): cota superior si se importa todo.
  'js (total)': [...walk(dist)]
    .filter((file) => file.endsWith('.js'))
    .reduce((sum, file) => sum + gzipKb(readFileSync(file)), 0),
};

let failed = false;
for (const [entry, kb] of Object.entries(sizes)) {
  const limit = budget[entry];
  const ok = limit === undefined || kb <= limit;
  if (!ok) failed = true;
  console.log(
    `${ok ? 'OK ' : 'FAIL'} ${entry}: ${kb.toFixed(1)} KB gzip (presupuesto ${limit ?? 'n/a'} KB)`,
  );
}
if (failed) process.exit(1);
