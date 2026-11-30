// Verifies translation completeness:
//  1. every locale has exactly the same keys as `en` (no missing, no extra)
//  2. interpolation placeholders ({{name}}) match the English string
//  3. every literal t('key') used in src/ exists in `en`
// Usage: node scripts/check-translations.mjs [--list-used]
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const localesDir = join(root, 'src', 'locales');

function flatten(obj, prefix = '', out = {}) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) flatten(v, key, out);
    else out[key] = String(v);
  }
  return out;
}

const placeholders = (s) => [...s.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1]).sort().join(',');

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, files);
    else if (/\.(jsx?|mjs)$/.test(name) && !name.endsWith('.test.js')) files.push(p);
  }
  return files;
}

const load = (code) => flatten(JSON.parse(readFileSync(join(localesDir, code, 'translation.json'), 'utf8')));
const en = load('en');
const enKeys = Object.keys(en);
let problems = 0;

// 3. keys used in code
const used = new Set();
const dynamic = new Set();
for (const file of walk(join(root, 'src'))) {
  const src = readFileSync(file, 'utf8');
  for (const m of src.matchAll(/\bt\(\s*'([^']+)'/g)) used.add(m[1]);
  for (const m of src.matchAll(/\bt\(\s*`([^`]+)`/g)) dynamic.add(m[1]);
}
if (process.argv.includes('--list-used')) {
  console.log([...used].sort().join('\n'));
  console.log('\n# dynamic\n' + [...dynamic].sort().join('\n'));
  process.exit(0);
}
for (const key of used) {
  if (!(key in en)) {
    console.error(`✗ en: key used in code but missing: ${key}`);
    problems++;
  }
}
// Dynamic keys: check the static prefix exists somewhere.
for (const tpl of dynamic) {
  const prefix = tpl.split('${')[0];
  if (prefix && !enKeys.some((k) => k.startsWith(prefix))) {
    console.error(`✗ en: no keys match dynamic prefix: ${tpl}`);
    problems++;
  }
}

// 1 + 2. locale parity
for (const code of readdirSync(localesDir)) {
  if (code === 'en') continue;
  let dict;
  try {
    dict = load(code);
  } catch (err) {
    console.error(`✗ ${code}: cannot read translation.json (${err.message})`);
    problems++;
    continue;
  }
  const missing = enKeys.filter((k) => !(k in dict));
  const extra = Object.keys(dict).filter((k) => !(k in en));
  const badVars = enKeys.filter((k) => k in dict && placeholders(en[k]) !== placeholders(dict[k]));
  const empty = Object.keys(dict).filter((k) => !dict[k].trim());
  for (const k of missing) console.error(`✗ ${code}: missing ${k}`);
  for (const k of extra) console.error(`✗ ${code}: extra ${k}`);
  for (const k of badVars) console.error(`✗ ${code}: placeholder mismatch in ${k} (en: ${placeholders(en[k])} / ${code}: ${placeholders(dict[k])})`);
  for (const k of empty) console.error(`✗ ${code}: empty ${k}`);
  problems += missing.length + extra.length + badVars.length + empty.length;
  if (!missing.length && !extra.length && !badVars.length && !empty.length) console.log(`✓ ${code}: ${Object.keys(dict).length} keys complete`);
}

console.log(`en: ${enKeys.length} keys`);
if (problems) {
  console.error(`\n${problems} problem(s) found`);
  process.exit(1);
}
console.log('All translations complete.');
